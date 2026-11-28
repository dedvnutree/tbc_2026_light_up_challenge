/**
 * Demo replica of the comparison view on the LIGHT UP tax tool page, built for
 * the hackathon pitch: it shows where the cost calculator would sit as a fourth
 * tab next to "Kurzurteile". Layout and colours follow the public page; logos,
 * texts and code are not copied. The table is a dated snapshot, not live data.
 */
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import raw from "../../data/price-plans.json";
import { parseDataset } from "../pricing/model";
import { CostCalculator } from "../ui/CostCalculator";
import { ScoringComparison } from "../ui/ScoringComparison";
import { makeLabels, type Lang } from "../ui/i18n";
import { RING_ROWS, ROW_EN, SNAPSHOT, VALUE_EN } from "./snapshot";
import "./lightup-demo.css";

const dataset = parseDataset(raw);

type View = "table" | "direct" | "short" | "calculator";
type Theme = "dark" | "light";
const VIEWS: View[] = ["table", "direct", "short", "calculator"];

const TEXT = {
  de: {
    banner: "Demo-Nachbau für den LIGHT UP × TUM Blockchain Club Hackathon · nicht die echte Website · Tabellenwerte: Schnappschuss vom 28.11.2026",
    nav: ["Vergleiche", "Ratgeber", "So testen wir"],
    search: "Suchen",
    subnav: ["Krypto-Börsen", "Krypto-Wallets", "Krypto-Steuertools", "Trading-Plattformen"],
    h1: "Krypto-Steuertools im Vergleich 2026 – 13 Tools im Test",
    compare: "Vergleichsansicht",
    tabs: { table: "Übersichtstabelle", direct: "Direktvergleich", short: "Kurzurteile", calculator: "Kostenrechner" },
    newBadge: "Neu",
    desc: {
      table: "Alle 13 Tools nebeneinander – nach Merkmalen filtern und nach jedem Kriterium sortieren.",
      direct: "Zwei Tools direkt gegenüberstellen.",
      short: "Das Wichtigste zu jedem Tool in wenigen Sätzen.",
      calculator: "Neu: Gib deine Transaktionen ein und sieh, was du bei den getesteten Tools wirklich zahlst – mit Quelle für jeden Preis.",
    },
    top: ["Top 10", "Top 20", "Alle"],
    chips: ["API-Import", "CSV-Import", "Deutsche Sprache", "Weitere Filter"],
    sorts: ["Bewertung ↓", "Sicherheit", "Kosten (100 Transaktionen)", "Marktabdeckung"],
    rank: "Platz",
    partner: "Zum Anbieter*",
    direct: "Nur beim Anbieter",
    yes: "Ja",
    no: "Nein",
    placeholder: "Diese Ansicht ist im Demo-Nachbau nicht enthalten.",
    realPage: "Zur echten Vergleichsseite",
    light: "Heller Modus",
    dark: "Dunkler Modus",
    language: "Sprache",
    footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · Demo-Nachbau",
  },
  en: {
    banner: "Demo replica for the LIGHT UP × TUM Blockchain Club hackathon · not the real website · table values: snapshot from 28 Nov 2026",
    nav: ["Comparisons", "Guides", "How we test"],
    search: "Search",
    subnav: ["Crypto exchanges", "Crypto wallets", "Crypto tax tools", "Trading platforms"],
    h1: "Crypto tax tools compared 2026 – 13 tools tested",
    compare: "Comparison view",
    tabs: { table: "Overview table", direct: "Direct comparison", short: "Short judgments", calculator: "Cost calculator" },
    newBadge: "New",
    desc: {
      table: "All 13 tools side by side – filter by features and sort by any criterion.",
      direct: "Put two tools head to head.",
      short: "The key points on every tool in a few sentences.",
      calculator: "New: enter your transactions and see what you would really pay at the tested tools – with a source for every price.",
    },
    top: ["Top 10", "Top 20", "All"],
    chips: ["API import", "CSV import", "German language", "More filters"],
    sorts: ["Rating ↓", "Security", "Cost (100 transactions)", "Market coverage"],
    rank: "Rank",
    partner: "To provider*",
    direct: "At provider only",
    yes: "Yes",
    no: "No",
    placeholder: "This view is not part of the demo replica.",
    realPage: "Open the real comparison page",
    light: "Light mode",
    dark: "Dark mode",
    language: "Language",
    footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · demo replica",
  },
} as const;

function readPref<T extends string>(param: string, key: string, allowed: readonly T[], fallback: T): T {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(param);
    if (fromUrl && (allowed as readonly string[]).includes(fromUrl)) return fromUrl as T;
    const saved = window.localStorage.getItem(key);
    if (saved && (allowed as readonly string[]).includes(saved)) return saved as T;
  } catch {
    // storage can be blocked
  }
  return fallback;
}

function savePref(param: string, key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    const url = new URL(window.location.href);
    url.searchParams.set(param, value);
    window.history.replaceState(null, "", url);
  } catch {
    // not critical
  }
}

/** German number formats from the snapshot, shown in English style in the English view. */
function fmtValue(v: string, lang: Lang): string {
  if (lang === "de") return v;
  const money = v.match(/^([\d.]+),(\d{2}) €$/);
  if (money) return `€${money[1].replace(/\./g, ",")}.${money[2]}`;
  if (/^\d+,\d+$/.test(v)) return v.replace(",", ".");
  return VALUE_EN[v] ?? v;
}

const initials = (name: string) => (name.match(/[A-Z]/g) ?? [name[0]]).slice(0, 2).join("");

function Icon({ view }: { view: View }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {view === "table" && <path {...common} d="M4 5h16v14H4z M4 10h16 M4 15h16" />}
      {view === "direct" && <path {...common} d="M4 9h12l-3-3 M20 15H8l3 3" />}
      {view === "short" && <path {...common} d="M5 9h14 M5 15h9" />}
      {view === "calculator" && (
        <>
          <rect {...common} x="5" y="3" width="14" height="18" rx="2.5" />
          <path {...common} d="M8.5 7.5h7 M8.5 12h.01 M12 12h.01 M15.5 12h.01 M8.5 16h.01 M12 16h.01 M15.5 16h.01" />
        </>
      )}
    </svg>
  );
}

function Ring({ value, max, label }: { value: string; max: number; label: string }) {
  const v = Number(value.replace(".", "").replace(",", "."));
  const r = 20;
  const c = 2 * Math.PI * r;
  const frac = Number.isFinite(v) ? Math.max(0, Math.min(1, v / max)) : 0;
  return (
    <span className="lu-ring" role="img" aria-label={`${label}`}>
      <svg viewBox="0 0 50 50" width="46" height="46" aria-hidden="true">
        <circle cx="25" cy="25" r={r} className="lu-ring-track" />
        <circle
          cx="25"
          cy="25"
          r={r}
          className="lu-ring-bar"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          transform="rotate(-90 25 25)"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}

function YesNo({ yes, text }: { yes: boolean; text: string }) {
  return (
    <span className={`lu-yn ${yes ? "is-yes" : "is-no"}`} role="img" aria-label={text}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        {yes ? (
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m-2 15-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8z" />
        ) : (
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m5 13.6L15.6 17 12 13.4 8.4 17 7 15.6 10.6 12 7 8.4 8.4 7 12 10.6 15.6 7 17 8.4 13.4 12z" />
        )}
      </svg>
    </span>
  );
}

function OverviewTable({ lang, limit }: { lang: Lang; limit: number }) {
  const t = TEXT[lang];
  const tools = SNAPSHOT.tools.slice(0, limit);
  return (
    <div className="lu-table-wrap">
      <table className="lu-table">
        <thead>
          <tr>
            <th className="lu-sticky" aria-label="" />
            {tools.map((tool, i) => (
              <th key={tool.name} scope="col">
                <div className="lu-rank">
                  {t.rank.toUpperCase()} {i + 1}
                </div>
                <div className="lu-logo" aria-hidden="true">
                  {initials(tool.name)}
                </div>
                <div className="lu-tool">{tool.name}</div>
                {tool.partner ? <span className="lu-cta">{t.partner}</span> : <span className="lu-direct">{t.direct}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SNAPSHOT.rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row" className="lu-sticky">
                {lang === "en" ? (ROW_EN[label] ?? label) : label}
              </th>
              {values.slice(0, limit).map((v, i) => (
                <td key={i}>
                  {RING_ROWS[label] ? (
                    <Ring value={v} max={RING_ROWS[label]} label={fmtValue(v, lang)} />
                  ) : v === "Ja" || v === "Nein" ? (
                    <YesNo yes={v === "Ja"} text={v === "Ja" ? t.yes : t.no} />
                  ) : (
                    fmtValue(v, lang)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LightupDemo() {
  const [lang, setLang] = useState<Lang>(() => readPref("lang", "cc-lang", ["de", "en"] as const, "de"));
  const [theme, setTheme] = useState<Theme>(() => readPref("theme", "lu-theme", ["dark", "light"] as const, "dark"));
  const [view, setView] = useState<View>(() => readPref("view", "lu-view-unused", VIEWS, "table"));
  const [top, setTop] = useState(0);
  const t = TEXT[lang];
  const L = makeLabels(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "de" ? "Krypto-Steuertool-Vergleich · Demo" : "Crypto tax tool comparison · demo";
    savePref("lang", "cc-lang", lang);
  }, [lang]);
  useEffect(() => savePref("theme", "lu-theme", theme), [theme]);

  // sliding highlight under the active tab, like the original
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const el = tabsRef.current?.querySelector<HTMLButtonElement>(`[data-view="${view}"]`);
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (tabsRef.current) ro.observe(tabsRef.current);
    return () => ro.disconnect();
  }, [view, lang]);

  const content: Record<View, ReactNode> = {
    table: (
      <OverviewTable lang={lang} limit={top === 0 ? 10 : SNAPSHOT.tools.length} />
    ),
    direct: <Placeholder lang={lang} />,
    short: <Placeholder lang={lang} />,
    calculator: (
      <div className="lu-calc">
        <CostCalculator dataset={dataset} lang={lang} />
        <ScoringComparison dataset={dataset} L={L} />
      </div>
    ),
  };

  return (
    <div className="lu-page" data-theme={theme}>
      <div className="lu-banner" role="note">
        {t.banner}
      </div>
      <header className="lu-header">
        <div className="lu-header-inner">
          <div className="lu-brand" aria-label="LIGHT UP">
            <span className="lu-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 18h5v1.5a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5z" fill="currentColor" />
              </svg>
            </span>
            LIGHT UP
          </div>
          <nav className="lu-nav" aria-label="Navigation">
            {t.nav.map((item, i) => (
              <span key={item} className={i === 0 ? "is-active" : undefined}>
                {item}
                {i === 0 && " ⌄"}
              </span>
            ))}
          </nav>
          <div className="lu-tools">
            <span className="lu-search">⌕ {t.search}</span>
            <div className="lu-toggle" role="radiogroup" aria-label="Theme">
              <button type="button" role="radio" aria-checked={theme === "light"} aria-label={t.light} className={theme === "light" ? "is-on" : ""} onClick={() => setTheme("light")}>
                ☀
              </button>
              <button type="button" role="radio" aria-checked={theme === "dark"} aria-label={t.dark} className={theme === "dark" ? "is-on" : ""} onClick={() => setTheme("dark")}>
                ☾
              </button>
            </div>
            <div className="lu-toggle" role="radiogroup" aria-label={t.language}>
              {(["de", "en"] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={lang === l} lang={l} className={lang === l ? "is-on" : ""} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lu-subnav">
          {t.subnav.map((item, i) => (
            <span key={item} className={i === 2 ? "is-active" : undefined}>
              {item}
            </span>
          ))}
        </div>
      </header>

      <main className="lu-main">
        <h1 className="lu-h1">{t.h1}</h1>

        <section className="lu-compare" aria-labelledby="lu-compare-title">
          <h2 id="lu-compare-title" className="lu-h2">
            {t.compare}
          </h2>
          <div className="lu-tabs-row">
            <div className="lu-tabs" ref={tabsRef} role="tablist" aria-label={t.compare}>
              <span className="lu-tab-indicator" style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }} aria-hidden="true" />
              {VIEWS.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  data-view={v}
                  aria-selected={view === v}
                  className={`lu-tab${view === v ? " is-on" : ""}${v === "calculator" ? " is-new" : ""}`}
                  onClick={() => setView(v)}
                >
                  <Icon view={v} />
                  {t.tabs[v]}
                  {v === "calculator" && <span className="lu-new">{t.newBadge}</span>}
                </button>
              ))}
            </div>
          </div>
          <div className="lu-band">
            <p className="lu-desc">{t.desc[view]}</p>
            {view === "table" && (
              <div className="lu-filters">
                <div className="lu-pillgroup" role="radiogroup" aria-label="Top">
                  {t.top.map((label, i) => (
                    <button key={label} type="button" role="radio" aria-checked={top === i} className={top === i ? "is-on" : ""} onClick={() => setTop(i)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="lu-chips" aria-hidden="true">
                  {t.chips.map((c) => (
                    <span key={c} className="lu-chip">
                      {c}
                      {c === t.chips[3] && " ⌄"}
                    </span>
                  ))}
                </div>
                <div className="lu-chips" aria-hidden="true">
                  {t.sorts.map((c, i) => (
                    <span key={c} className={`lu-chip${i === 0 ? " is-on" : ""}`}>
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="lu-content" role="tabpanel">
            {content[view]}
          </div>
        </section>
      </main>
      <footer className="lu-footer">{t.footer}</footer>
    </div>
  );
}

function Placeholder({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  return (
    <div className="lu-placeholder">
      <p>{t.placeholder}</p>
      <a href={SNAPSHOT.source} target="_blank" rel="noopener noreferrer">
        {t.realPage}
      </a>
    </div>
  );
}
