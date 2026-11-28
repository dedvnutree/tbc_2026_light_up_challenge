/**
 * Turns the calculator into chart data: cost per tool across a range of
 * transaction counts. Costs are step functions, so besides a log grid we
 * sample exactly at every limit and limit + 1, where the jumps happen.
 */
import { quoteTool, type Scenario } from "../pricing/calculate";
import type { PriceDataset } from "../pricing/model";

export const X_MIN = 10;
export const X_MAX = 100_000;
/** The chart stops here so the common range stays readable; the calculator still goes to X_MAX. */
export const CHART_X_MAX = 30_000;

/** The fixed price points of today's LIGHT UP matrix (plus "unlimited", which has no x). */
export const MATRIX_POINTS = [100, 1_000, 10_000];

export interface ChartSeries {
  toolId: string;
  name: string;
  /** cost in EUR per x; null = not possible at that x */
  ys: (number | null)[];
}

export interface ChartData {
  xs: number[];
  series: ChartSeries[];
}

export function buildChartData(dataset: PriceDataset, scenario: Omit<Scenario, "transactionsPerYear">): ChartData {
  const points = new Set<number>();
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    points.add(Math.round(X_MIN * Math.pow(CHART_X_MAX / X_MIN, i / steps)));
  }
  const k = scenario.taxYears;
  for (const tool of dataset.tools) {
    for (const plan of tool.plans) {
      const limits: number[] = [];
      if (plan.transactionLimit !== null) limits.push(plan.transactionLimit);
      if (plan.overLimit.kind === "pay_per_block" && plan.overLimit.maxTransactions !== null) {
        limits.push(plan.overLimit.maxTransactions);
      }
      for (const limit of limits) {
        // account-wide limits are reached earlier when several years sit in the account
        const divisors = plan.limitScope === "account_total" ? Array.from({ length: k }, (_, i) => i + 1) : [1];
        for (const d of divisors) {
          const edge = Math.floor((limit - (plan.limitScope === "account_total" ? (scenario.priorTransactions ?? 0) : 0)) / d);
          points.add(edge);
          points.add(edge + 1);
        }
      }
    }
  }
  const xs = [...points].filter((x) => x >= X_MIN && x <= CHART_X_MAX).sort((a, b) => a - b);

  const series = dataset.tools.map((tool) => ({
    toolId: tool.id,
    name: tool.name,
    ys: xs.map((x) => quoteTool(tool, { ...scenario, transactionsPerYear: x }, dataset.fxRates).totalEur),
  }));
  return { xs, series };
}
