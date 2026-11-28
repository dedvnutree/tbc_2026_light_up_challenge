import { describe, expect, it } from "vitest";
import { cheapestSuitablePlan, quoteTool } from "./calculate";
import { parseDataset, type Evidence } from "./model";

// Synthetic tools that exercise every rule. Not real prices.
const ev = (fact: string, status: Evidence["status"] = "observed"): Evidence[] => [
  { fact, status, url: "https://example.com/pricing", checkedAt: "2026-11-28" },
];

const dataset = parseDataset({
  schemaVersion: "1.0",
  market: "DE",
  checkedAt: "2026-11-28",
  checkedBy: "test",
  fxRates: [{ from: "USD", to: "EUR", rate: 0.9, date: "2026-11-27", source: "https://example.com/fx" }],
  tools: [
    {
      // per tax year, tiers by transactions of that year
      id: "per-year",
      name: "PerYear",
      pricingPageUrl: "https://example.com/a",
      vatIncluded: true,
      plans: [
        {
          id: "free", name: "Free", transactionLimit: null, limitScope: "per_tax_year",
          overLimit: { kind: "upgrade_required" },
          features: { tax_report_download: false },
          offers: [{ id: "free", billing: "free", price: { amount: 0, currency: "EUR" }, coverage: "single_tax_year", evidence: ev("free") }],
          evidence: ev("free plan"),
        },
        {
          id: "s", name: "S", transactionLimit: 100, limitScope: "per_tax_year",
          overLimit: { kind: "upgrade_required" },
          features: { tax_report_download: true, defi: false },
          offers: [{ id: "s-year", billing: "per_tax_year", price: { amount: 50, currency: "EUR" }, coverage: "single_tax_year", evidence: ev("S 50") }],
          evidence: ev("S limit"),
        },
        {
          id: "m", name: "M", transactionLimit: 1000, limitScope: "per_tax_year",
          overLimit: { kind: "upgrade_required" },
          features: { tax_report_download: true, defi: true },
          offers: [{ id: "m-year", billing: "per_tax_year", price: { amount: 100, currency: "EUR" }, coverage: "single_tax_year", evidence: ev("M 100") }],
          evidence: ev("M limit"),
        },
      ],
    },
    {
      // account-wide limit, 1-year / 2-year / lifetime offers
      id: "account",
      name: "Account",
      pricingPageUrl: "https://example.com/b",
      vatIncluded: null,
      plans: [
        {
          id: "pro", name: "Pro", transactionLimit: 3500, limitScope: "account_total",
          overLimit: { kind: "upgrade_required" },
          features: { tax_report_download: true },
          offers: [
            { id: "pro-1y", billing: "subscription", termMonths: 12, price: { amount: 130, currency: "EUR" }, coverage: "all_tax_years_while_active", evidence: ev("pro 1y") },
            { id: "pro-2y", billing: "subscription", termMonths: 24, price: { amount: 210, currency: "EUR" }, coverage: "all_tax_years_while_active", evidence: ev("pro 2y") },
            { id: "pro-life", billing: "lifetime", price: { amount: 570, currency: "EUR" }, coverage: "all_tax_years_forever", evidence: ev("pro life", "from_docs") },
          ],
          evidence: ev("pro limit"),
        },
        {
          id: "unl", name: "Unlimited", transactionLimit: null, limitScope: "account_total",
          overLimit: { kind: "upgrade_required" },
          features: { tax_report_download: true },
          offers: [{ id: "unl-1y", billing: "subscription", termMonths: 12, price: { amount: 770, currency: "EUR" }, coverage: "all_tax_years_while_active", evidence: ev("unl") }],
          evidence: ev("unl limit"),
        },
      ],
    },
    {
      // USD prices and a fee per block of extra transactions
      id: "usd",
      name: "Usd",
      pricingPageUrl: "https://example.com/c",
      vatIncluded: false,
      plans: [
        {
          id: "top", name: "Top", transactionLimit: 20000, limitScope: "per_tax_year",
          overLimit: { kind: "pay_per_block", blockSize: 100, pricePerBlock: { amount: 1, currency: "USD" }, maxTransactions: 25000 },
          features: { tax_report_download: true, defi: null },
          offers: [{ id: "top-year", billing: "per_tax_year", price: { amount: 400, currency: "USD" }, coverage: "single_tax_year", evidence: ev("top", "conflict") }],
          evidence: ev("top limit"),
        },
      ],
      addOns: [],
    },
    {
      // feature only via add-on
      id: "addon",
      name: "AddOn",
      pricingPageUrl: "https://example.com/d",
      vatIncluded: true,
      plans: [
        {
          id: "basic", name: "Basic", transactionLimit: 500, limitScope: "per_tax_year",
          overLimit: { kind: "contact_sales" },
          features: { tax_report_download: true, api_sync: false },
          offers: [{ id: "basic-year", billing: "per_tax_year", price: { amount: 30, currency: "EUR" }, coverage: "single_tax_year", evidence: ev("basic") }],
          evidence: ev("basic limit"),
        },
      ],
      addOns: [{ id: "sync", name: "Auto Sync", price: { amount: 5, currency: "EUR" }, provides: ["api_sync"], evidence: ev("sync") }],
    },
  ],
});

const tool = (id: string) => dataset.tools.find((t) => t.id === id)!;
const fx = dataset.fxRates;

describe("per tax year pricing", () => {
  it("picks the smallest tier that holds the transactions", () => {
    expect(cheapestSuitablePlan(tool("per-year"), 50, fx).totalEur).toBe(50);
    expect(cheapestSuitablePlan(tool("per-year"), 100, fx).totalEur).toBe(50); // exactly at the limit
    expect(cheapestSuitablePlan(tool("per-year"), 101, fx).totalEur).toBe(100);
  });

  it("never picks a free plan without a downloadable report", () => {
    const q = cheapestSuitablePlan(tool("per-year"), 10, fx);
    expect(q.purchases[0].planId).toBe("s");
  });

  it("charges once per tax year", () => {
    const q = quoteTool(tool("per-year"), { transactionsPerYear: 800, taxYears: 3, timing: "all_at_once" }, fx);
    expect(q.totalEur).toBe(300);
    expect(q.purchases[0].quantity).toBe(3);
  });

  it("filters by required features", () => {
    const q = cheapestSuitablePlan(tool("per-year"), 50, fx, ["defi"]);
    expect(q.purchases[0].planId).toBe("m");
    expect(q.totalEur).toBe(100);
  });

  it("reports too many transactions", () => {
    const q = cheapestSuitablePlan(tool("per-year"), 5000, fx);
    expect(q.status).toBe("not_possible");
    expect(q.reason).toBe("too_many_transactions");
  });
});

describe("account-wide limits and subscriptions", () => {
  it("counts all years in the account", () => {
    // 1,000 a year: 3 years = 3,000 fits Pro; 4 years = 4,000 needs Unlimited
    expect(quoteTool(tool("account"), { transactionsPerYear: 1000, taxYears: 3, timing: "all_at_once" }).totalEur).toBe(130);
    expect(quoteTool(tool("account"), { transactionsPerYear: 1000, taxYears: 4, timing: "all_at_once" }).totalEur).toBe(770);
  });

  it("combines 2-year and 1-year subscriptions when filing yearly", () => {
    // 3 seasons: 2-year (210) + 1-year (130) = 340 < 3 x 130 = 390 < lifetime 570
    const q = quoteTool(tool("account"), { transactionsPerYear: 500, taxYears: 3, timing: "yearly" });
    expect(q.totalEur).toBe(340);
    expect(q.purchases.map((p) => p.offerId).sort()).toEqual(["pro-1y", "pro-2y"]);
    expect(q.purchases.reduce((a, p) => a + p.seasonsCovered, 0)).toBe(3);
  });

  it("uses lifetime when it is cheaper over many years", () => {
    // 5 seasons: 2y+2y+1y = 550 < lifetime 570; 6 seasons: 3 x 2y = 630 > lifetime 570
    expect(quoteTool(tool("account"), { transactionsPerYear: 500, taxYears: 5, timing: "yearly" }).totalEur).toBe(550);
    const q = quoteTool(tool("account"), { transactionsPerYear: 500, taxYears: 6, timing: "yearly" });
    expect(q.totalEur).toBe(570);
    expect(q.purchases).toHaveLength(1);
    expect(q.purchases[0].offerId).toBe("pro-life");
  });

  it("counts imported earlier years only towards account-wide limits", () => {
    // 800 this year + 4,000 imported history: 4,800 in the account > Pro 3,500 -> Unlimited
    const s = { transactionsPerYear: 800, taxYears: 1, timing: "all_at_once", priorTransactions: 4000 } as const;
    expect(quoteTool(tool("account"), s).totalEur).toBe(770);
    // per-tax-year tool ignores the history
    expect(quoteTool(tool("per-year"), s).totalEur).toBe(100);
  });

  it("warns that VAT is unknown", () => {
    const q = cheapestSuitablePlan(tool("account"), 10, fx);
    expect(q.warnings).toContainEqual({ code: "vat_unknown" });
  });
});

describe("currency, over-limit fees, add-ons, evidence", () => {
  it("converts USD and adds fees per block above the limit", () => {
    // 400 USD + 15 blocks x 1 USD = 415 USD x 0.9 = 373.50 EUR
    const q = cheapestSuitablePlan(tool("usd"), 21500, fx);
    expect(q.totalEur).toBe(373.5);
    expect(q.warnings).toContainEqual({ code: "converted_currency", currency: "USD", rate: 0.9, date: "2026-11-27" });
    expect(q.warnings).toContainEqual({ code: "over_limit_fee", planId: "top", blocks: 15, eur: 13.5 });
  });

  it("stops at the cap of extra blocks", () => {
    expect(cheapestSuitablePlan(tool("usd"), 25001, fx).status).toBe("not_possible");
  });

  it("flags weak evidence and unverified features", () => {
    const q = cheapestSuitablePlan(tool("usd"), 100, fx, ["defi"]);
    expect(q.warnings.some((w) => w.code === "weak_evidence" && w.status === "conflict")).toBe(true);
    expect(q.warnings).toContainEqual({ code: "unverified_feature", feature: "defi", planId: "top" });
    const strict = quoteTool(tool("usd"), { transactionsPerYear: 100, taxYears: 1, timing: "all_at_once", required: ["defi"], unverifiedFeatures: "exclude" }, fx);
    expect(strict.reason).toBe("missing_features");
  });

  it("adds the price of an add-on that provides a required feature", () => {
    const q = cheapestSuitablePlan(tool("addon"), 100, fx, ["api_sync"]);
    expect(q.totalEur).toBe(35);
  });
});

describe("validation", () => {
  it("rejects a subscription without a term", () => {
    expect(() =>
      parseDataset({
        schemaVersion: "1.0", market: "DE", checkedAt: "2026-11-28", checkedBy: "t",
        tools: [{
          id: "x", name: "X", pricingPageUrl: "https://example.com", vatIncluded: null,
          plans: [{
            id: "p", name: "P", transactionLimit: 1, limitScope: "per_tax_year", overLimit: { kind: "upgrade_required" }, features: {},
            offers: [{ id: "o", billing: "subscription", price: { amount: 1, currency: "EUR" }, coverage: "all_tax_years_while_active", evidence: ev("o") }],
            evidence: ev("p"),
          }],
        }],
      }),
    ).toThrow(/termMonths/);
  });
});
