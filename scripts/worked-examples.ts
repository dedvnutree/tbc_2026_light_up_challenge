/**
 * Validates data/price-plans.json and prints the worked examples the brief
 * asks for (50, 800, 5,000 transactions) plus multi-year scenarios.
 * Writes the same tables to docs/worked-examples.md.
 *
 * Run: npm run examples
 */
import { readFileSync, writeFileSync } from "node:fs";
import { parseDataset } from "../src/pricing/model";
import { quoteAll, type Scenario, type ToolQuote } from "../src/pricing/calculate";

const dataset = parseDataset(JSON.parse(readFileSync("data/price-plans.json", "utf8")));

const eur = (x: number) => x.toLocaleString("de-DE", { style: "currency", currency: "EUR" });

function describe(q: ToolQuote): string {
  if (q.status !== "ok") return q.reason === "missing_features" ? "nicht möglich (Funktion fehlt)" : "nicht möglich (zu viele Transaktionen)";
  // merge repeated purchases of the same offer: "3 × Medium" instead of "Medium + Medium + Medium"
  const merged = new Map<string, (typeof q.purchases)[number]>();
  for (const p of q.purchases) {
    const prev = merged.get(p.offerId);
    merged.set(p.offerId, prev ? { ...prev, quantity: prev.quantity + p.quantity } : { ...p });
  }
  return [...merged.values()]
    .map((p) => {
      const how =
        p.billing === "per_tax_year" ? "pro Steuerjahr" : p.billing === "lifetime" ? "Lifetime" : `Abo ${p.termMonths} Monate`;
      return `${p.quantity > 1 ? `${p.quantity} × ` : ""}${p.planName} (${how})`;
    })
    .join(" + ");
}

function flags(q: ToolQuote): string {
  const codes = new Set(q.warnings.map((w) => (w.code === "weak_evidence" ? `${w.code}:${w.status}` : w.code)));
  return [...codes].join(", ") || "–";
}

function table(title: string, s: Scenario): string {
  const rows = quoteAll(dataset, s).map(
    (q) => `| ${q.toolName} | ${q.totalEur === null ? "–" : eur(q.totalEur)} | ${describe(q)} | ${flags(q)} |`,
  );
  return [`### ${title}`, "", "| Tool | Kosten | Was du kaufst | Hinweise |", "|---|---|---|---|", ...rows, ""].join("\n");
}

const base = { timing: "all_at_once", taxYears: 1 } as const;
const sections = [
  table("50 Transaktionen, 1 Steuerjahr", { ...base, transactionsPerYear: 50 }),
  table("800 Transaktionen, 1 Steuerjahr", { ...base, transactionsPerYear: 800 }),
  table("5.000 Transaktionen, 1 Steuerjahr", { ...base, transactionsPerYear: 5000 }),
  table("800 Transaktionen pro Jahr, 3 Steuerjahre auf einmal nachholen", { transactionsPerYear: 800, taxYears: 3, timing: "all_at_once" }),
  table("800 Transaktionen pro Jahr, 3 Jahre lang jedes Jahr abgeben", { transactionsPerYear: 800, taxYears: 3, timing: "yearly" }),
  table("300 Transaktionen, 1 Steuerjahr (zwischen den Matrix-Punkten)", { ...base, transactionsPerYear: 300 }),
  table("3.000 Transaktionen, 1 Steuerjahr (zwischen den Matrix-Punkten)", { ...base, transactionsPerYear: 3000 }),
];

const md = [
  "# Worked examples",
  "",
  `Generated from \`data/price-plans.json\` (checked ${dataset.checkedAt}). USD converted at the ECB rate of ${dataset.fxRates
    .map((r) => `${r.date}: 1 ${r.from} = ${r.rate} EUR`)
    .join(", ")}. Regular prices, no promotions. Tools in dataset order, not ranked.`,
  "",
  "Hinweise: `vat_unknown` = Seite sagt nicht, ob MwSt enthalten ist · `converted_currency` = Preis in USD umgerechnet · `weak_evidence:estimated|conflict` = Preis oder Regel abgeleitet bzw. widersprüchlich · `over_limit_fee` = Aufpreis über dem Limit.",
  "",
  ...sections,
].join("\n");

writeFileSync("docs/worked-examples.md", md + "\n");
console.log(md);
