import { describe, expect, it } from "vitest";
import raw from "../../data/price-plans.json";
import { parseDataset, type Evidence } from "./model";
import { estimateTransactions } from "./estimate";
import { PROFILES } from "./profiles";
import { bandCounts, currentCostScore, proposedCostScore, proRata, stability } from "./scoring";

const ev: Evidence[] = [{ fact: "x", status: "observed", url: "https://example.com", checkedAt: "2026-11-28" }];
const perYear = (id: string, limit: number | null, price: number) => ({
  id, name: id, transactionLimit: limit, limitScope: "per_tax_year", overLimit: { kind: "upgrade_required" },
  features: { tax_report_download: true },
  offers: [{ id: `${id}-y`, billing: "per_tax_year", price: { amount: price, currency: "EUR" }, coverage: "single_tax_year", evidence: ev }],
  evidence: ev,
});

// Tool A is cheap but stops at 1,000; tool B costs 100 for any number and also sells a lifetime licence.
const dataset = parseDataset({
  schemaVersion: "1.0", market: "DE", checkedAt: "2026-11-28", checkedBy: "test",
  tools: [
    { id: "a", name: "A", pricingPageUrl: "https://example.com/a", vatIncluded: true, plans: [perYear("s", 1000, 50)] },
    {
      id: "b", name: "B", pricingPageUrl: "https://example.com/b", vatIncluded: true,
      plans: [{
        ...perYear("u", null, 100),
        offers: [
          { id: "u-y", billing: "per_tax_year", price: { amount: 100, currency: "EUR" }, coverage: "single_tax_year", evidence: ev },
          { id: "u-l", billing: "lifetime", price: { amount: 1000, currency: "EUR" }, coverage: "all_tax_years_forever", evidence: ev },
        ],
      }],
    },
  ],
});

describe("today's rule", () => {
  it("gives the cheapest full points, the most expensive none, others pro rata", () => {
    expect(proRata([50, 100, 75, null], 2.5)).toEqual([2.5, 0, 1.25, 0]);
    expect(proRata([80], 2.5)).toEqual([2.5]);
    expect(proRata([null, null], 2.5)).toEqual([0, 0]);
  });

  it("scores 4 levels plus the lifetime licence", () => {
    const [a, b] = currentCostScore(dataset);
    // 100 and 1,000: A cheapest (2.5 each), B 0; 10,000 and unlimited: only B possible (2.5 each) + lifetime 2
    expect(a.total).toBe(5);
    expect(b.total).toBe(2 + 2.5 + 2.5);
  });
});

describe("proposed rule", () => {
  it("samples a log-spaced band around the profile count", () => {
    expect(bandCounts(1000, [0.7, 1.4], 3)).toEqual([700, 990, 1400]);
  });

  it("weights profiles and uses the price ratio to the cheapest tool", () => {
    const profiles = [
      { id: "savings" as const, weight: 3, activity: { ...PROFILES[0].activity } }, // 22 tx: A 50/yr, B 100/yr
      { id: "heavy" as const, weight: 1, activity: { ...PROFILES[5].activity } }, // 8,100 tx: only B
    ];
    const [a, b] = proposedCostScore(dataset, profiles, { maxPoints: 12, years: 3, band: [1, 1], samples: 1, curve: "ratio" });
    // savings share = 9 points: A gets 9, B gets 9 x 150/300 = 4.5; heavy share = 3 points: only B
    expect(a.total).toBeCloseTo(9);
    expect(b.total).toBeCloseTo(4.5 + 3);
  });
});

describe("reader profiles", () => {
  it("weights add up to 100%", () => {
    expect(PROFILES.reduce((s, p) => s + p.weight, 0)).toBeCloseTo(1);
  });

  it("match the counts in their comments", () => {
    expect(PROFILES.map((p) => estimateTransactions(p.activity).total)).toEqual([22, 80, 772, 1240, 1825, 8100]);
  });
});

describe("on the real data", () => {
  const real = parseDataset(raw);

  it("keeps the proposal within 12 points and is steadier than today's rule", () => {
    const totals = proposedCostScore(real).map((s) => s.total);
    expect(Math.max(...totals)).toBeLessThanOrEqual(12);
    const s = stability(real);
    expect(s.proposed).toBeLessThan(s.current);
  });
});
