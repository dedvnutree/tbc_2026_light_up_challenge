/**
 * Typical reader profiles for the proposed cost score. Each profile is a
 * yearly activity (turned into transactions by the estimator) and a weight:
 * the share of LIGHT UP readers it stands for.
 *
 * The weights are assumptions. LIGHT UP takes weight changes to a community
 * poll; a reader survey could replace them with real shares.
 */
import type { Activity } from "./estimate";
import type { Feature } from "./model";

export type ProfileId = "savings" | "beginner-staker" | "staker" | "trader" | "defi" | "heavy";

export interface Profile {
  id: ProfileId;
  activity: Activity;
  weight: number;
  /** Features beyond the ones the activity implies. */
  required?: Feature[];
}

const none: Activity = {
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

export const PROFILES: Profile[] = [
  // 12 + 6 + 2 x 2 = 22 transactions a year
  { id: "savings", weight: 0.25, activity: { ...none, savingsPlans: 1, savingsFrequency: "monthly", trades: 6, transfers: 2 } },
  // 20 + 52 + 4 x 2 = 80
  { id: "beginner-staker", weight: 0.25, activity: { ...none, trades: 20, rewardCoins: 1, rewardFrequency: "weekly", transfers: 4 } },
  // 30 + 730 + 6 x 2 = 772
  { id: "staker", weight: 0.2, activity: { ...none, trades: 30, rewardCoins: 2, rewardFrequency: "daily", transfers: 6 } },
  // 1,200 + 20 x 2 = 1,240
  { id: "trader", weight: 0.15, activity: { ...none, trades: 1200, transfers: 20 } },
  // 200 + 600 x 2 + 365 + 30 x 2 = 1,825, needs DeFi support
  { id: "defi", weight: 0.1, activity: { ...none, trades: 200, defiActions: 600, rewardCoins: 1, rewardFrequency: "daily", transfers: 30 } },
  // 8,000 + 50 x 2 = 8,100
  { id: "heavy", weight: 0.05, activity: { ...none, trades: 8000, transfers: 50 } },
];
