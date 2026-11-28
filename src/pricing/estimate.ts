/**
 * Transaction estimator: most beginners don't know how many "transactions"
 * a tax tool will count for them. They know what they do: trade a bit, run a
 * savings plan, stake a coin. This turns activities into an estimated count.
 *
 * The counting rules are assumptions, shown to the reader. Tools differ,
 * e.g. in how they count fees or transfers.
 */
import type { Feature } from "./model";

export const FREQUENCIES = ["daily", "weekly", "biweekly", "monthly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];
export const PER_YEAR: Record<Frequency, number> = { daily: 365, weekly: 52, biweekly: 26, monthly: 12 };

export interface Activity {
  /** Buys, sells and swaps on exchanges, per year */
  trades: number;
  /** Number of running savings plans */
  savingsPlans: number;
  savingsFrequency: Frequency;
  /** Coins that pay staking or interest rewards */
  rewardCoins: number;
  rewardFrequency: Frequency;
  /** Moves between your own wallets and exchanges, per year */
  transfers: number;
  /** On-chain swaps, liquidity and lending actions, per year */
  defiActions: number;
  /** NFT buys and sales, per year */
  nftTrades: number;
  /** Margin and futures trades, per year */
  derivativeTrades: number;
  /** Airdrops, mining payouts and other one-off income, per year */
  otherIncome: number;
}

/** How many entries one activity usually creates in a tax tool. */
export const COUNTING = {
  /** a withdrawal on one side and a deposit on the other */
  transfer: 2,
  /** the action itself and the network fee */
  defiAction: 2,
} as const;

export type ActivityLine = "trades" | "savingsPlans" | "rewards" | "transfers" | "defi" | "nft" | "derivatives" | "otherIncome";

export interface Estimate {
  total: number;
  lines: { key: ActivityLine; transactions: number }[];
  /** Features the activities need, e.g. DeFi support when there are DeFi actions. */
  impliedFeatures: Feature[];
}

const whole = (x: number) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

export function estimateTransactions(a: Activity): Estimate {
  const lines: Estimate["lines"] = [
    { key: "trades", transactions: whole(a.trades) },
    { key: "savingsPlans", transactions: whole(a.savingsPlans) * PER_YEAR[a.savingsFrequency] },
    { key: "rewards", transactions: whole(a.rewardCoins) * PER_YEAR[a.rewardFrequency] },
    { key: "transfers", transactions: whole(a.transfers) * COUNTING.transfer },
    { key: "defi", transactions: whole(a.defiActions) * COUNTING.defiAction },
    { key: "nft", transactions: whole(a.nftTrades) },
    { key: "derivatives", transactions: whole(a.derivativeTrades) },
    { key: "otherIncome", transactions: whole(a.otherIncome) },
  ];
  const impliedFeatures: Feature[] = [];
  if (whole(a.defiActions) > 0) impliedFeatures.push("defi");
  if (whole(a.nftTrades) > 0) impliedFeatures.push("nft");
  if (whole(a.derivativeTrades) > 0) impliedFeatures.push("margin_futures");
  return { total: lines.reduce((sum, l) => sum + l.transactions, 0), lines, impliedFeatures };
}

/** No activity at all; the calculator seeds "trades" with the reader's number. */
export const EMPTY_ACTIVITY: Activity = {
  trades: 0,
  savingsPlans: 0,
  savingsFrequency: "monthly",
  rewardCoins: 0,
  rewardFrequency: "daily",
  transfers: 0,
  defiActions: 0,
  nftTrades: 0,
  derivativeTrades: 0,
  otherIncome: 0,
};

/** Example values for a beginner: a few trades, one savings plan, one staked coin. */
export const EXAMPLE_ACTIVITY: Activity = {
  trades: 30,
  savingsPlans: 1,
  savingsFrequency: "monthly",
  rewardCoins: 1,
  rewardFrequency: "daily",
  transfers: 4,
  defiActions: 0,
  nftTrades: 0,
  derivativeTrades: 0,
  otherIncome: 0,
};
