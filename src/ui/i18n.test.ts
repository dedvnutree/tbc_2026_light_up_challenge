import { describe, expect, it } from "vitest";
import raw from "../../data/price-plans.json";
import dataEn from "../../data/price-plans.en.json";
import { parseDataset } from "../pricing/model";
import { makeLabels } from "./i18n";

describe("English translation of the price data", () => {
  it("covers every fact, note, open point and exclusion", () => {
    const d = parseDataset(raw);
    const strings: Record<string, string> = dataEn.strings;
    const missing: string[] = [];
    const need = (s?: string) => {
      if (s && !(s in strings)) missing.push(s);
    };
    for (const t of d.tools) {
      t.notVerified.forEach((s) => need(s));
      t.excluded.forEach((x) => {
        need(x.name);
        need(x.reason);
      });
      for (const p of t.plans) {
        need(p.note);
        for (const e of [...p.evidence, ...p.offers.flatMap((o) => o.evidence)]) {
          need(e.fact);
          need(e.note);
        }
      }
      for (const a of t.addOns) for (const e of a.evidence) {
        need(e.fact);
        need(e.note);
      }
    }
    expect(missing).toEqual([]);
  });

  it("formats money and dates per language", () => {
    expect(makeLabels("de").eur(1599)).toBe("1.599,00 €"); // Intl puts a no-break space before €
    expect(makeLabels("en").eur(1599)).toBe("€1,599.00");
    expect(makeLabels("de").date("2026-11-28")).toBe("28.11.2026");
    expect(makeLabels("en").date("2026-11-28")).toBe("28 Nov 2026");
    expect(makeLabels("en").tr("Kostenlos")).toBe("Free");
    expect(makeLabels("de").tr("Kostenlos")).toBe("Kostenlos");
  });
});
