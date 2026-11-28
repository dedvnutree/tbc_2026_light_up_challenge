/**
 * Two ways to turn prices into rating points, side by side.
 *
 * Today (LIGHT UP matrix, cost structure): the price at 100, 1,000, 10,000 and
 * unlimited transactions, 2.5 points each (cheapest tool at that level: full
 * points, most expensive: 0, others pro rata, not possible: 0), plus 2 points
 * for a lifetime licence. That is 12 of the 14 cost points; the 2 points for a
 * free version stay as they are in both rules.
 *
 * Proposal: the cost over 3 years of filing for typical reader profiles,
 * weighted by how many readers each profile stands for. Per profile the
 * cheapest tool gets full points and the others points in proportion to the
 * price ratio. Each profile covers a band of transaction counts, so a single
 * transaction more or less cannot flip the rating. A lifetime licence shows up
 * in the 3-year cost instead of earning flat points.
 */
import { quoteTool, type Scenario } from "./calculate";
import { estimateTransactions } from "./estimate";
import type { PriceDataset } from "./model";
import { PROFILES, type Profile, type ProfileId } from "./profiles";

export const CURRENT_LEVELS = [100, 1_000, 10_000, "unlimited"] as const;
export type CurrentLevel = number | "unlimited";
/** "Unlimited" means a plan without an upper limit; tested with one million transactions. */
export const UNLIMITED_PROXY = 1_000_000;
export const CURRENT_LEVEL_POINTS = 2.5;
export const CURRENT_LIFETIME_POINTS = 2;

export interface CurrentScore {
  toolId: string;
  lifetime: number;
  levels: { level: CurrentLevel; priceEur: number | null; points: number }[];
  /** out of 12 */
  total: number;
}

/** Today's rule at one level: cheapest gets max, most expensive 0, others linear; not possible 0. */
export function proRata(prices: (number | null)[], max: number): number[] {
  const possible = prices.filter((p): p is number => p !== null);
  if (possible.length === 0) return prices.map(() => 0);
  const lo = Math.min(...possible);
  const hi = Math.max(...possible);
  return prices.map((p) => (p === null ? 0 : hi === lo ? max : (max * (hi - p)) / (hi - lo)));
}

export function currentCostScore(dataset: PriceDataset, levels: readonly CurrentLevel[] = CURRENT_LEVELS): CurrentScore[] {
  const prices = levels.map((level) =>
    dataset.tools.map(
      (tool) =>
        quoteTool(
          tool,
          { transactionsPerYear: level === "unlimited" ? UNLIMITED_PROXY : level, taxYears: 1, timing: "all_at_once" },
          dataset.fxRates,
        ).totalEur,
    ),
  );
  const points = prices.map((row) => proRata(row, CURRENT_LEVEL_POINTS));
  return dataset.tools.map((tool, ti) => {
    const hasLifetime = tool.plans.some(
      (p) => p.features.tax_report_download === true && p.offers.some((o) => o.billing === "lifetime"),
    );
    const lifetime = hasLifetime ? CURRENT_LIFETIME_POINTS : 0;
    const lv = levels.map((level, li) => ({ level, priceEur: prices[li][ti], points: points[li][ti] }));
    return { toolId: tool.id, lifetime, levels: lv, total: lifetime + lv.reduce((a, l) => a + l.points, 0) };
  });
}

export interface ProposalOptions {
  /** 12 = today's 10 price points plus the 2 lifetime points */
  maxPoints: number;
  /** Filing years in the cost, filed every year */
  years: number;
  /** Each profile covers center × band[0] to center × band[1] transactions */
  band: [number, number];
  /** Transaction counts sampled across the band */
  samples: number;
  /**
   * ratio: cheapest / cost (proposed; twice the price = half the points).
   * minmax: today's curve per count (cheapest full, most expensive 0).
   */
  curve: "ratio" | "minmax";
}

export const DEFAULT_PROPOSAL: ProposalOptions = { maxPoints: 12, years: 3, band: [0.7, 1.4], samples: 7, curve: "ratio" };

export interface ProposedScore {
  toolId: string;
  profiles: { profileId: ProfileId; transactions: number; costEur: number | null; points: number }[];
  /** out of maxPoints */
  total: number;
}

/** Log-spaced counts across the band around a profile's transaction count. */
export function bandCounts(center: number, band: [number, number], samples: number): number[] {
  const [lo, hi] = band;
  return Array.from({ length: samples }, (_, i) => {
    const t = samples === 1 ? 0.5 : i / (samples - 1);
    return Math.max(1, Math.round(center * lo * Math.pow(hi / lo, t)));
  });
}

/**
 * @param scale multiplies every profile's transaction count (used to test how
 *              stable the score is when readers have a few more transactions)
 */
export function proposedCostScore(
  dataset: PriceDataset,
  profiles: Profile[] = PROFILES,
  opts: ProposalOptions = DEFAULT_PROPOSAL,
  scale = 1,
): ProposedScore[] {
  const weightSum = profiles.reduce((a, p) => a + p.weight, 0);
  const out: ProposedScore[] = dataset.tools.map((t) => ({ toolId: t.id, profiles: [], total: 0 }));

  for (const profile of profiles) {
    const est = estimateTransactions(profile.activity);
    const center = Math.max(1, Math.round(est.total * scale));
    const required = Array.from(new Set([...est.impliedFeatures, ...(profile.required ?? [])]));
    const scenario = (n: number): Scenario => ({
      transactionsPerYear: n,
      taxYears: opts.years,
      timing: "yearly",
      required,
      unverifiedFeatures: "allow",
    });

    const counts = bandCounts(center, opts.band, opts.samples);
    const ratioSum = dataset.tools.map(() => 0);
    for (const n of counts) {
      const costs = dataset.tools.map((t) => quoteTool(t, scenario(n), dataset.fxRates).totalEur);
      const possible = costs.filter((c): c is number => c !== null);
      if (possible.length === 0) continue;
      const cheapest = Math.min(...possible);
      const share = opts.curve === "minmax" ? proRata(costs, 1) : costs.map((c) => (c === null ? 0 : c === 0 ? 1 : cheapest / c));
      share.forEach((v, i) => {
        ratioSum[i] += v;
      });
    }

    const share = (opts.maxPoints * profile.weight) / weightSum;
    dataset.tools.forEach((t, i) => {
      const points = share * (ratioSum[i] / counts.length);
      out[i].profiles.push({
        profileId: profile.id,
        transactions: center,
        costEur: quoteTool(t, scenario(center), dataset.fxRates).totalEur,
        points,
      });
      out[i].total += points;
    });
  }
  return out;
}

/** Largest change in any tool's total when readers have `factor` times as many transactions. */
export function stability(dataset: PriceDataset, factor = 1.01) {
  const now = currentCostScore(dataset);
  const nowShifted = currentCostScore(
    dataset,
    CURRENT_LEVELS.map((l) => (l === "unlimited" ? l : Math.round(l * factor))),
  );
  const prop = proposedCostScore(dataset);
  const propShifted = proposedCostScore(dataset, PROFILES, DEFAULT_PROPOSAL, factor);
  const maxDiff = (a: { total: number }[], b: { total: number }[]) => Math.max(...a.map((x, i) => Math.abs(x.total - b[i].total)));
  return { current: maxDiff(now, nowShifted), proposed: maxDiff(prop, propShifted) };
}
