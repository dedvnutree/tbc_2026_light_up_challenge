/**
 * Data model for tax tool price plans.
 *
 * One dataset = one dated snapshot of the public price pages of several tools,
 * as a customer in Germany sees them. Every price carries its own evidence
 * (source URL, quote, date, status), so a reader can trace every number in the
 * calculator back to the page it came from.
 *
 * Structure:  Tool → Plan (transaction limit, features) → Offer (how you pay)
 * Example:    CoinTracking → Pro (3,500 tx in the account) → 1 year €129 | 2 years €209 | lifetime €569
 *
 * The zod schemas are the single source of truth: TypeScript types are
 * inferred from them and the JSON data file is validated against them.
 */
import { z } from "zod";

const isoDate = z.iso.date(); // "2026-11-28"
const slug = z.string().regex(/^[a-z0-9-]+$/);

export const Currency = z.enum(["EUR", "USD"]);
export type Currency = z.infer<typeof Currency>;

export const Money = z.object({
  amount: z.number().nonnegative(),
  currency: Currency,
});
export type Money = z.infer<typeof Money>;

/**
 * How sure we are about a fact. Mirrors the LIGHT UP editorial rule:
 * distinguish observations, estimates and missing evidence.
 */
export const EvidenceStatus = z.enum([
  "observed", // seen on the official price page on checkedAt
  "from_docs", // taken from the official help center / FAQ
  "tested", // checked hands-on in the LIGHT UP comparison (its overview table)
  "estimated", // inferred or assumed, explained in note
  "conflict", // two official sources disagree, see note
  "not_verified", // only secondary sources, or nothing found
]);
export type EvidenceStatus = z.infer<typeof EvidenceStatus>;

export const Evidence = z.object({
  fact: z.string(),
  status: EvidenceStatus,
  url: z.url().optional(),
  /** Short supporting quote from the source (keep it under ~15 words). */
  quote: z.string().max(200).optional(),
  checkedAt: isoDate,
  note: z.string().optional(),
});
export type Evidence = z.infer<typeof Evidence>;

/** How an offer is paid for. */
export const Billing = z.enum([
  "free",
  "per_tax_year", // one-time payment for the report of one tax year
  "subscription", // runs for termMonths, then renews or ends
  "lifetime", // one-time payment, never expires
]);
export type Billing = z.infer<typeof Billing>;

/** Which tax years one purchase lets you report. */
export const Coverage = z.enum([
  "single_tax_year",
  "all_tax_years_while_active",
  "all_tax_years_forever",
]);
export type Coverage = z.infer<typeof Coverage>;

/**
 * What the transaction limit counts. The difference matters a lot:
 * 800 transactions a year over 3 years is 800 per tax year,
 * but 2,400 in the account.
 */
export const LimitScope = z.enum(["per_tax_year", "account_total"]);
export type LimitScope = z.infer<typeof LimitScope>;

/** What happens when you have more transactions than the plan allows. */
export const OverLimit = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("upgrade_required") }),
  z.object({
    kind: z.literal("pay_per_block"),
    blockSize: z.number().int().positive(), // e.g. 100 transactions
    pricePerBlock: Money,
    /** Above this even extra blocks do not help; null = no cap. */
    maxTransactions: z.number().int().positive().nullable(),
  }),
  z.object({ kind: z.literal("contact_sales") }),
]);
export type OverLimit = z.infer<typeof OverLimit>;

/** Features that differ between plans or that a reader may require. */
export const Feature = z.enum([
  "tax_report_download", // you can download the final tax report
  "german_tax_report", // report follows German rules (Anlage SO, BMF letter)
  "defi",
  "nft",
  "margin_futures",
  "wiso_export",
  "previous_years",
  "tax_advisor",
  "portfolio_tracking",
  "api_sync",
]);
export type Feature = z.infer<typeof Feature>;

/** true = included, false = not included, null or missing = not verified. */
export const FeatureMap = z.partialRecord(Feature, z.boolean().nullable());
export type FeatureMap = z.infer<typeof FeatureMap>;

/** One way to pay for a plan. */
export const Offer = z
  .object({
    id: slug,
    billing: Billing,
    /** Subscriptions only: 12 = one year, 24 = two years. */
    termMonths: z.number().int().positive().optional(),
    price: Money,
    coverage: Coverage,
    evidence: z.array(Evidence).min(1),
    note: z.string().optional(),
  })
  .refine((o) => (o.billing === "subscription") === (o.termMonths !== undefined), {
    message: "termMonths is required for subscriptions and only for them",
  });
export type Offer = z.infer<typeof Offer>;

/** A plan = a transaction limit plus a feature set, with one or more offers. */
export const Plan = z.object({
  id: slug,
  name: z.string(),
  /** null = unlimited */
  transactionLimit: z.number().int().positive().nullable(),
  limitScope: LimitScope,
  overLimit: OverLimit,
  features: FeatureMap,
  offers: z.array(Offer).min(1),
  /** Evidence for limit, scope, over-limit rule and features. */
  evidence: z.array(Evidence).min(1),
  note: z.string().optional(),
});
export type Plan = z.infer<typeof Plan>;

export const AddOn = z.object({
  id: slug,
  name: z.string(),
  /** Price added once per purchase of the plan it is bought for. */
  price: Money,
  provides: z.array(Feature).min(1),
  /** Plans the add-on can be bought for; omitted = all plans. */
  forPlanIds: z.array(z.string()).optional(),
  evidence: z.array(Evidence).min(1),
});
export type AddOn = z.infer<typeof AddOn>;

export const Tool = z.object({
  id: slug,
  name: z.string(),
  pricingPageUrl: z.url(),
  /** null = the page does not say whether prices include German VAT */
  vatIncluded: z.boolean().nullable(),
  plans: z.array(Plan).min(1),
  addOns: z.array(AddOn).default([]),
  /** Things we looked for and could not verify; shown to the reader. */
  notVerified: z.array(z.string()).default([]),
  /** Offers we deliberately left out of the calculator, and why. */
  excluded: z.array(z.object({ name: z.string(), reason: z.string() })).default([]),
});
export type Tool = z.infer<typeof Tool>;

/** Exchange rate used to show non-EUR prices in EUR. */
export const FxRate = z.object({
  from: Currency,
  to: z.literal("EUR"),
  /** 1 unit of `from` = rate EUR */
  rate: z.number().positive(),
  date: isoDate,
  source: z.url(),
});
export type FxRate = z.infer<typeof FxRate>;

export const PriceDataset = z.object({
  schemaVersion: z.literal("1.0"),
  market: z.literal("DE"),
  checkedAt: isoDate,
  checkedBy: z.string(),
  fxRates: z.array(FxRate).default([]),
  tools: z.array(Tool).min(1),
});
export type PriceDataset = z.infer<typeof PriceDataset>;

/** Parse and validate a dataset; throws a readable error on bad data. */
export function parseDataset(json: unknown): PriceDataset {
  const result = PriceDataset.safeParse(json);
  if (!result.success) {
    throw new Error(`Invalid price dataset:\n${z.prettifyError(result.error)}`);
  }
  const data = result.data;
  const hasRate = (c: Currency) => c === "EUR" || data.fxRates.some((r) => r.from === c);
  for (const tool of data.tools) {
    const ids = new Set<string>();
    for (const plan of tool.plans) {
      if (ids.has(plan.id)) throw new Error(`Duplicate plan id ${plan.id} in ${tool.id}`);
      ids.add(plan.id);
      for (const offer of plan.offers) {
        if (!hasRate(offer.price.currency)) {
          throw new Error(`No fx rate for ${offer.price.currency} (${tool.id}/${plan.id}/${offer.id})`);
        }
      }
      if (plan.overLimit.kind === "pay_per_block" && !hasRate(plan.overLimit.pricePerBlock.currency)) {
        throw new Error(`No fx rate for over-limit price of ${tool.id}/${plan.id}`);
      }
    }
    for (const addOn of tool.addOns) {
      if (!hasRate(addOn.price.currency)) throw new Error(`No fx rate for add-on ${tool.id}/${addOn.id}`);
    }
  }
  return data;
}
