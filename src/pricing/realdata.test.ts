import { describe, expect, it } from "vitest";
import raw from "../../data/price-plans.json";
import { quoteTool, type Scenario } from "./calculate";
import { parseDataset } from "./model";

// Regression checks on the real price data (prices checked 2026-11-28).
const d = parseDataset(raw);
const quote = (id: string, s: Scenario) => quoteTool(d.tools.find((t) => t.id === id)!, s, d.fxRates);

describe("real data regressions", () => {
  it("Coinpanda: one purchase per tax year, so 3 years cost three reports", () => {
    expect(quote("coinpanda", { transactionsPerYear: 800, taxYears: 1, timing: "all_at_once" }).totalEur).toBe(135.99);
    expect(quote("coinpanda", { transactionsPerYear: 800, taxYears: 3, timing: "all_at_once" }).totalEur).toBe(407.96);
  });

  it("Blockpit: auto-sync needs Blockpit Plus (59 EUR), paid once per purchase", () => {
    expect(quote("blockpit", { transactionsPerYear: 50, taxYears: 1, timing: "all_at_once" }).totalEur).toBe(49);
    expect(quote("blockpit", { transactionsPerYear: 50, taxYears: 1, timing: "all_at_once", required: ["api_sync"] }).totalEur).toBe(108);
    expect(quote("blockpit", { transactionsPerYear: 50, taxYears: 3, timing: "all_at_once", required: ["api_sync"] }).totalEur).toBe(3 * 49 + 59);
  });

  it("CoinTracking above 100,000 transactions needs Unlimited", () => {
    expect(quote("cointracking", { transactionsPerYear: 100_000, taxYears: 1, timing: "all_at_once" }).totalEur).toBe(389);
    expect(quote("cointracking", { transactionsPerYear: 100_001, taxYears: 1, timing: "all_at_once" }).totalEur).toBe(769);
  });
});
