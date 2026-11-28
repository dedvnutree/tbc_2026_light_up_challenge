/**
 * Cost calculator: what does a reader with a given number of transactions
 * actually pay at each tool?
 *
 * The calculator is neutral: it returns costs and the plans they come from,
 * with warnings and evidence. It does not rank or recommend tools.
 */
import type {
  AddOn,
  Billing,
  Currency,
  Evidence,
  EvidenceStatus,
  Feature,
  FxRate,
  Money,
  Offer,
  Plan,
  PriceDataset,
  Tool,
} from "./model";

export interface Scenario {
  /** Transactions per tax year (assumed the same every year). */
  transactionsPerYear: number;
  /** How many tax years need a report. 1 = only the last tax year. */
  taxYears: number;
  /**
   * Transactions from earlier years that sit in the account but need no report
   * (imported only for cost basis and holding periods). They never count towards
   * per-tax-year limits, but they do count towards account-wide limits.
   */
  priorTransactions?: number;
  /**
   * all_at_once: you report all tax years now, in one go.
   * yearly: you file once a year; subscriptions renew every year and an
   *         account-wide transaction count grows year by year.
   */
  timing: "all_at_once" | "yearly";
  /** Features you need. "tax_report_download" is always required. */
  required?: Feature[];
  /** Features we could not verify: count them as present (with a warning) or not. */
  unverifiedFeatures?: "allow" | "exclude";
}

export type Warning =
  | { code: "converted_currency"; currency: Currency; rate: number; date: string }
  | { code: "unverified_feature"; feature: Feature; planId: string }
  | { code: "weak_evidence"; status: EvidenceStatus; fact: string; planId: string }
  | { code: "vat_unknown" }
  | { code: "over_limit_fee"; planId: string; blocks: number; eur: number }
  | { code: "add_on"; addOnId: string; name: string; eur: number };

export interface Purchase {
  /** Filing season this purchase is made in, 1-based. Always 1 for all_at_once. */
  season: number;
  /** How many filing seasons it covers (e.g. 2 for a 2-year subscription). */
  seasonsCovered: number;
  planId: string;
  planName: string;
  offerId: string;
  billing: Billing;
  termMonths?: number;
  /** e.g. 3 when one report per tax year is bought for 3 tax years */
  quantity: number;
  /** Transactions the plan has to hold for this purchase. */
  transactionsNeeded: number;
  unitPriceEur: number;
  overLimitEurPerUnit: number;
  /** Add-ons, paid once per purchase (not per tax-year report). */
  addOnsEur: number;
  subtotalEur: number;
}

export interface ToolQuote {
  toolId: string;
  toolName: string;
  status: "ok" | "not_possible";
  /** null when not possible */
  totalEur: number | null;
  purchases: Purchase[];
  warnings: Warning[];
  /** Evidence behind every price and limit used. */
  evidence: Evidence[];
  reason?: "missing_features" | "too_many_transactions";
}

const round2 = (x: number) => Math.round(x * 100) / 100;
const STRONG: EvidenceStatus[] = ["observed", "from_docs", "tested"];

function toEur(money: Money, fx: FxRate[]): { eur: number; rate?: FxRate } {
  if (money.currency === "EUR") return { eur: money.amount };
  const rate = fx.find((r) => r.from === money.currency);
  if (!rate) throw new Error(`No fx rate for ${money.currency}`);
  return { eur: money.amount * rate.rate, rate };
}

interface Season {
  index: number; // 1-based
  taxYears: number; // tax years reported in this season
  accountTotal: number; // transactions in the account at this season
}

function buildSeasons(s: Scenario): Season[] {
  const t = s.transactionsPerYear;
  const prior = Math.max(0, Math.round(s.priorTransactions ?? 0));
  if (s.timing === "all_at_once") return [{ index: 1, taxYears: s.taxYears, accountTotal: prior + t * s.taxYears }];
  return Array.from({ length: s.taxYears }, (_, i) => ({ index: i + 1, taxYears: 1, accountTotal: prior + t * (i + 1) }));
}

interface FeatureResult {
  ok: boolean;
  addOns: AddOn[];
  unverified: Feature[];
}

function checkFeatures(tool: Tool, plan: Plan, required: Feature[], mode: "allow" | "exclude"): FeatureResult {
  const addOns: AddOn[] = [];
  const unverified: Feature[] = [];
  for (const f of required) {
    const v = plan.features[f];
    if (v === true) continue;
    if (v == null && mode === "allow") {
      unverified.push(f);
      continue;
    }
    const addOn = tool.addOns.find((a) => a.provides.includes(f) && (!a.forPlanIds || a.forPlanIds.includes(plan.id)));
    if (!addOn) return { ok: false, addOns: [], unverified: [] };
    if (!addOns.includes(addOn)) addOns.push(addOn);
  }
  return { ok: true, addOns, unverified };
}

/** Extra cost when `needed` exceeds the plan limit; null = plan cannot hold it. */
function overLimitCost(plan: Plan, needed: number, fx: FxRate[]): { eur: number; blocks: number } | null {
  if (plan.transactionLimit === null || needed <= plan.transactionLimit) return { eur: 0, blocks: 0 };
  const rule = plan.overLimit;
  if (rule.kind !== "pay_per_block") return null;
  if (rule.maxTransactions !== null && needed > rule.maxTransactions) return null;
  const blocks = Math.ceil((needed - plan.transactionLimit) / rule.blockSize);
  return { eur: blocks * toEur(rule.pricePerBlock, fx).eur, blocks };
}

/** How many filing seasons an offer bought at season i covers. */
function span(offer: Offer, timing: Scenario["timing"], remaining: number): number {
  if (timing === "all_at_once") return 1;
  if (offer.billing === "lifetime") return remaining;
  if (offer.billing === "subscription") return Math.min(remaining, Math.max(1, Math.ceil(offer.termMonths! / 12)));
  return 1;
}

interface Option {
  cost: number;
  m: number;
  purchase: Purchase;
  plan: Plan;
  offer: Offer;
  features: FeatureResult;
  overLimit: { eur: number; blocks: number };
}

/** Cheapest way to cover the scenario with one tool. */
export function quoteTool(tool: Tool, scenario: Scenario, fx: FxRate[] = []): ToolQuote {
  if (!(scenario.transactionsPerYear >= 1) || !(scenario.taxYears >= 1)) {
    throw new Error("transactionsPerYear and taxYears must be at least 1");
  }
  const required = Array.from(new Set<Feature>(["tax_report_download", ...(scenario.required ?? [])]));
  const mode = scenario.unverifiedFeatures ?? "allow";
  const seasons = buildSeasons(scenario);
  const n = seasons.length;

  const eligible = tool.plans
    .map((plan) => ({ plan, features: checkFeatures(tool, plan, required, mode) }))
    .filter((p) => p.features.ok);

  const base = { toolId: tool.id, toolName: tool.name, purchases: [], warnings: [], evidence: [] };
  if (eligible.length === 0) return { ...base, status: "not_possible", totalEur: null, reason: "missing_features" };

  // best[i] = cheapest cost to cover seasons i..n-1
  const best: number[] = new Array(n + 1).fill(Infinity);
  const choice: (Option | null)[] = new Array(n + 1).fill(null);
  best[n] = 0;

  for (let i = n - 1; i >= 0; i--) {
    for (const { plan, features } of eligible) {
      for (const offer of plan.offers) {
        const m = span(offer, scenario.timing, n - i);
        const covered = seasons.slice(i, i + m);
        const quantity = offer.coverage === "single_tax_year" ? covered.reduce((a, s) => a + s.taxYears, 0) : 1;
        const needed =
          plan.limitScope === "per_tax_year" ? scenario.transactionsPerYear : covered[covered.length - 1].accountTotal;
        const over = overLimitCost(plan, needed, fx);
        if (!over) continue;
        const unit = toEur(offer.price, fx).eur;
        const addOnsEur = features.addOns.reduce((a, x) => a + toEur(x.price, fx).eur, 0);
        const cost = quantity * (unit + over.eur) + addOnsEur;
        const total = cost + best[i + m];
        if (total < best[i] - 1e-9) {
          best[i] = total;
          choice[i] = {
            cost,
            m,
            plan,
            offer,
            features,
            overLimit: over,
            purchase: {
              season: seasons[i].index,
              seasonsCovered: m,
              planId: plan.id,
              planName: plan.name,
              offerId: offer.id,
              billing: offer.billing,
              termMonths: offer.termMonths,
              quantity,
              transactionsNeeded: needed,
              unitPriceEur: round2(unit),
              overLimitEurPerUnit: round2(over.eur),
              addOnsEur: round2(addOnsEur),
              subtotalEur: round2(cost),
            },
          };
        }
      }
    }
  }

  if (!Number.isFinite(best[0])) return { ...base, status: "not_possible", totalEur: null, reason: "too_many_transactions" };

  const purchases: Purchase[] = [];
  const warnings: Warning[] = [];
  const evidence: Evidence[] = [];
  const seen = new Set<string>();
  const warn = (w: Warning) => {
    const key = JSON.stringify(w);
    if (!seen.has(key)) {
      seen.add(key);
      warnings.push(w);
    }
  };
  const addEvidence = (list: Evidence[], planId: string) => {
    for (const e of list) {
      if (!evidence.includes(e)) evidence.push(e);
      if (!STRONG.includes(e.status)) warn({ code: "weak_evidence", status: e.status, fact: e.fact, planId });
    }
  };

  for (let i = 0; i < n; ) {
    const c = choice[i]!;
    purchases.push(c.purchase);
    const rate = toEur(c.offer.price, fx).rate;
    if (rate) warn({ code: "converted_currency", currency: rate.from, rate: rate.rate, date: rate.date });
    for (const f of c.features.unverified) warn({ code: "unverified_feature", feature: f, planId: c.plan.id });
    for (const a of c.features.addOns) {
      warn({ code: "add_on", addOnId: a.id, name: a.name, eur: round2(toEur(a.price, fx).eur) });
      addEvidence(a.evidence, c.plan.id);
    }
    if (c.overLimit.blocks > 0) {
      warn({ code: "over_limit_fee", planId: c.plan.id, blocks: c.overLimit.blocks, eur: round2(c.overLimit.eur) });
    }
    addEvidence(c.plan.evidence, c.plan.id);
    addEvidence(c.offer.evidence, c.plan.id);
    i += c.m;
  }
  if (tool.vatIncluded === null) warn({ code: "vat_unknown" });

  return { ...base, status: "ok", totalEur: round2(best[0]), purchases, warnings, evidence };
}

/**
 * The function the brief asks for: cheapest suitable plan for one tax year
 * with a given number of transactions.
 */
export function cheapestSuitablePlan(
  tool: Tool,
  transactions: number,
  fx: FxRate[] = [],
  required: Feature[] = [],
): ToolQuote {
  return quoteTool(tool, { transactionsPerYear: transactions, taxYears: 1, timing: "all_at_once", required }, fx);
}

/** Quotes for every tool in the dataset, in dataset order (no ranking). */
export function quoteAll(dataset: PriceDataset, scenario: Scenario): ToolQuote[] {
  return dataset.tools.map((t) => quoteTool(t, scenario, dataset.fxRates));
}
