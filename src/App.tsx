import { useEffect, useState } from "react";
import raw from "../data/price-plans.json";
import { parseDataset } from "./pricing/model";
import { CostCalculator } from "./ui/CostCalculator";
import { ScoringComparison } from "./ui/ScoringComparison";
import { LANGS, makeLabels, type Lang } from "./ui/i18n";

const dataset = parseDataset(raw);
const STORAGE_KEY = "cc-lang";
const PAGE_TITLE: Record<Lang, string> = { de: "Steuertool-Kostenrechner", en: "Tax tool cost calculator" };

/** ?lang=en in the URL wins, then the last choice in this browser, then German. */
function initialLang(): Lang {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl === "de" || fromUrl === "en") return fromUrl;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "de" || saved === "en") return saved;
  } catch {
    // storage or URL access can be blocked; fall back to German
  }
  return "de";
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const L = makeLabels(lang);
  const { t } = L;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = PAGE_TITLE[lang];
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      const url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url);
    } catch {
      // not critical: the switch still works for this visit
    }
  }, [lang]);

  return (
    <main className="page">
      <header className="page-head">
        <div className="page-top">
          <p className="eyebrow">{t.eyebrow}</p>
          <div className="lang-switch" role="radiogroup" aria-label="Sprache / Language">
            {LANGS.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                lang={l}
                aria-checked={lang === l}
                className={lang === l ? "is-on" : ""}
                onClick={() => setLang(l)}
              >
                {l === "de" ? "Deutsch" : "English"}
              </button>
            ))}
          </div>
        </div>
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>
      <CostCalculator dataset={dataset} lang={lang} />
      <ScoringComparison dataset={dataset} L={L} />
      <footer className="page-foot">{t.footer}</footer>
    </main>
  );
}
