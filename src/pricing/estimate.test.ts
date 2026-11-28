import { describe, expect, it } from "vitest";
import { estimateTransactions, EXAMPLE_ACTIVITY, type Activity } from "./estimate";

const none: Activity = { ...EXAMPLE_ACTIVITY, trades: 0, savingsPlans: 0, rewardCoins: 0, transfers: 0 };

describe("transaction estimator", () => {
  it("adds up the example beginner: 30 trades + 12 savings + 365 staking + 4 transfers x 2", () => {
    const e = estimateTransactions(EXAMPLE_ACTIVITY);
    expect(e.total).toBe(30 + 12 + 365 + 8);
    expect(e.impliedFeatures).toEqual([]);
  });

  it("counts every reward payout", () => {
    expect(estimateTransactions({ ...none, rewardCoins: 3, rewardFrequency: "daily" }).total).toBe(1095);
    expect(estimateTransactions({ ...none, rewardCoins: 3, rewardFrequency: "weekly" }).total).toBe(156);
    expect(estimateTransactions({ ...none, savingsPlans: 2, savingsFrequency: "biweekly" }).total).toBe(52);
  });

  it("annualizes each activity using its own frequency", () => {
    const estimate = estimateTransactions({
      trades: 2,
      tradesFrequency: "daily",
      savingsPlans: 3,
      savingsFrequency: "yearly",
      rewardCoins: 2,
      rewardFrequency: "weekly",
      transfers: 4,
      transfersFrequency: "monthly",
      defiActions: 5,
      defiFrequency: "biweekly",
      nftTrades: 6,
      nftFrequency: "yearly",
      derivativeTrades: 7,
      derivativeFrequency: "weekly",
      otherIncome: 8,
      otherIncomeFrequency: "monthly",
    });

    expect(Object.fromEntries(estimate.lines.map(({ key, transactions }) => [key, transactions]))).toEqual({
      trades: 730,
      savingsPlans: 3,
      rewards: 104,
      transfers: 96,
      defi: 260,
      nft: 6,
      derivatives: 364,
      otherIncome: 96,
    });
    expect(estimate.total).toBe(1659);
  });

  it("counts transfers and DeFi actions twice and derives the features they need", () => {
    const e = estimateTransactions({ ...none, transfers: 10, defiActions: 5, nftTrades: 2, derivativeTrades: 7 });
    expect(e.total).toBe(20 + 10 + 2 + 7);
    expect(e.impliedFeatures).toEqual(["defi", "nft", "margin_futures"]);
  });

  it("ignores negative, fractional and empty inputs", () => {
    expect(estimateTransactions({ ...none, trades: -5, transfers: 2.7, otherIncome: Number.NaN }).total).toBe(4);
  });
});
