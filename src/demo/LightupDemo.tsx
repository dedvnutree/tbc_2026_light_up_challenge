/**
 * Demo replica of the LIGHT UP tax tool comparison page, built for the
 * hackathon pitch: it shows where the cost calculator would sit as a fourth tab
 * next to "Kurzurteile". Layout and colours follow the public page. Logos are
 * loaded from lightupkryptos.de at runtime (not copied into this repo); the
 * editorial texts are not copied. The table is a dated snapshot, not live data.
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
const LU_ORIGIN = "https://lightupkryptos.de";
/** Overall rating ("Gesamtbewertung") from the LIGHT UP table, by tool id. */
const RATINGS: Record<string, number> = Object.fromEntries(
  SNAPSHOT.tools.map((tool, i) => [tool.name.toLowerCase(), Number(SNAPSHOT.rows[0][i + 1].replace(",", "."))]),
);
const logoUrl = (toolId: string) => `${LU_ORIGIN}/assets/icons/tax/${toolId}.svg`;

type View = "table" | "direct" | "short" | "calculator";
type Theme = "dark" | "light";
const VIEWS: View[] = ["table", "direct", "short", "calculator"];

// Material icons (Apache 2.0), the same set the original uses
const PATH = {
  expand: "M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z",
  search:
    "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14",
  sun: "M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5M2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1m18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1M11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1m0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1M5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0z",
  moon: "M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1",
  pin: "M14 4v5c0 1.12.37 2.16 1 3H9c.65-.86 1-1.9 1-3V4zm3-2H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3V4h1c.55 0 1-.45 1-1s-.45-1-1-1",
  left: "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  right: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  table: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 2v3H5V5zm0 5v4H5v-4zM5 19v-3h14v3z",
  compare: "M9.01 14H2v2h7.01v3L13 15l-3.99-4zm5.98-1v-3H22V8h-7.01V5L11 9z",
  short: "M4 9h16v2H4zm0 4h10v2H4z",
  calculator:
    "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V5h14zM6.25 7.72h5v1.5h-5zM13 15.75h5v1.5h-5zm0-2.5h5v1.5h-5zM8 18h1.5v-2h2v-1.5h-2v-2H8v2H6V16h2zm6.09-7.05 1.41-1.41 1.41 1.41 1.06-1.06-1.41-1.42 1.41-1.41L16.91 6 15.5 7.41 14.09 6l-1.06 1.06 1.41 1.41-1.41 1.42z",
};

function Svg({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d={d} />
    </svg>
  );
}

const TEXT = {
  de: {
    banner:
      "Demo-Nachbau für den LIGHT UP × TUM Blockchain Club Hackathon · nicht die echte Website · Logos von lightupkryptos.de geladen · Tabellenwerte: Schnappschuss vom 28.11.2026",
    nav: ["Vergleiche", "Ratgeber", "So testen wir"],
    search: "Suchen",
    subnav: ["Krypto-Börsen", "Krypto-Wallets", "Krypto-Steuertools", "Trading-Plattformen"],
    crumbs: ["Startseite", "Vergleiche", "Krypto-Steuertools"],
    h1: "Krypto-Steuertools im Vergleich 2026 – 13 Tools im Test",
    updated: "Aktualisiert am 04. September 2026",
    method: "So testen wir",
    keyTitle: "Das Wichtigste in Kürze",
    winner: "Testsieger",
    tested: "getestete Tools",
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
    pin: "Spalte anpinnen",
    prev: "Zurück",
    next: "Weiter",
    yes: "Ja",
    no: "Nein",
    placeholder: "Diese Ansicht ist im Demo-Nachbau nicht enthalten.",
    realPage: "Zur echten Vergleichsseite",
    light: "Heller Modus",
    dark: "Dunkler Modus",
    language: "Sprache",
    footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · Demo-Nachbau",
    facts: {
      winner: (a: string, b: string, c: string) => `Vorne liegen ${a}, ${b} und ${c}.`,
      cost: (lo: string, loTools: string, hi: string, hiTool: string) =>
        `Kosten für 100 Transaktionen: von ${lo} (${loTools}) bis ${hi} (${hiTool}).`,
      german: (n: number) => `Deutsche Sprache: ${n} von 13 Tools.`,
      wiso: (n: number) => `WISO-Integration: ${n} von 13 Tools.`,
      free: (n: number) => `Kostenlose Version: ${n} von 13 Tools.`,
      lifetime: (tools: string) => `Lebenslange Lizenz: nur ${tools}.`,
      calc: "Neu: Der Kostenrechner zeigt den Preis für deine eigene Zahl an Transaktionen.",
    },
    winnerFacts: ["Sicherheit", "Kosten (100 Transaktionen)", "Deutsche Sprache"],
  },
  en: {
    banner:
      "Demo replica for the LIGHT UP × TUM Blockchain Club hackathon · not the real website · logos loaded from lightupkryptos.de · table values: snapshot from 28 Nov 2026",
    nav: ["Comparisons", "Guides", "How we test"],
    search: "Search",
    subnav: ["Crypto exchanges", "Crypto wallets", "Crypto tax tools", "Trading platforms"],
    crumbs: ["Home", "Comparisons", "Crypto tax tools"],
    h1: "Crypto tax tools compared 2026 – 13 tools tested",
    updated: "Updated on 4 September 2026",
    method: "How we test",
    keyTitle: "Key points",
    winner: "Test winner",
    tested: "tools tested",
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
    pin: "Pin column",
    prev: "Back",
    next: "Next",
    yes: "Yes",
    no: "No",
    placeholder: "This view is not part of the demo replica.",
    realPage: "Open the real comparison page",
    light: "Light mode",
    dark: "Dark mode",
    language: "Language",
    footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · demo replica",
    facts: {
      winner: (a: string, b: string, c: string) => `Leading the ranking: ${a}, ${b} and ${c}.`,
      cost: (lo: string, loTools: string, hi: string, hiTool: string) =>
        `Cost for 100 transactions: from ${lo} (${loTools}) to ${hi} (${hiTool}).`,
      german: (n: number) => `German language: ${n} of 13 tools.`,
      wiso: (n: number) => `WISO integration: ${n} of 13 tools.`,
      free: (n: number) => `Free version: ${n} of 13 tools.`,
      lifetime: (tools: string) => `Lifetime licence: only ${tools}.`,
      calc: "New: the cost calculator shows the price for your own number of transactions.",
    },
    winnerFacts: ["Sicherheit", "Kosten (100 Transaktionen)", "Deutsche Sprache"],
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
const row = (label: string) => SNAPSHOT.rows.find((r) => r[0] === label)!.slice(1);
const toNumber = (v: string) => Number(v.replace(" €", "").replace(/\./g, "").replace(",", "."));

/** Tool logo from lightupkryptos.de; initials if it can't load (e.g. offline). */
function ToolLogo({ name, size = 40 }: { name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="lu-logo" style={{ width: size, height: size }} aria-hidden="true">
      {failed ? (
        initials(name)
      ) : (
        <img src={`${LU_ORIGIN}/assets/icons/tax/${name.toLowerCase()}.svg`} alt="" width={size} height={size} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

function Brand({ theme }: { theme: Theme }) {
  const [failed, setFailed] = useState(false);
  // "header-logo-light" is the version for dark backgrounds
  const src = `${LU_ORIGIN}/assets/images/branding/header-logo-${theme === "dark" ? "light" : "dark"}.png`;
  return (
    <span className="lu-brand" aria-label="LIGHT UP">
      {failed ? (
        <>
          <span className="lu-brand-mark" aria-hidden="true" />
          LIGHT UP
        </>
      ) : (
        <img src={src} alt="LIGHT UP" height={36} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

function Ring({ value, max, label, size = 46 }: { value: string; max: number; label: string; size?: number }) {
  const v = toNumber(value);
  const r = 20;
  const c = 2 * Math.PI * r;
  const frac = Number.isFinite(v) ? Math.max(0, Math.min(1, v / max)) : 0;
  return (
    <span className="lu-ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 50 50" width={size} height={size} aria-hidden="true">
        <circle cx="25" cy="25" r={r} className="lu-ring-track" />
        <circle cx="25" cy="25" r={r} className="lu-ring-bar" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 25 25)" />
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
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8z" />
        ) : (
          <path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2m5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12z" />
        )}
      </svg>
    </span>
  );
}

function Hero({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  const names = SNAPSHOT.tools.map((x) => x.name);
  const overall = row("Gesamtbewertung");
  const cost100 = row("Kosten (100 Transaktionen)");
  const nums = cost100.map(toNumber);
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const count = (label: string) => row(label).filter((v) => v === "Ja").length;
  const lifetime = names.filter((_, i) => row("Lebenslange Lizenz")[i] === "Ja").join(", ");
  const facts = [
    t.facts.winner(...([0, 1, 2].map((i) => `${names[i]} (${fmtValue(overall[i], lang)})`) as [string, string, string])),
    t.facts.cost(
      fmtValue(cost100[nums.indexOf(lo)], lang),
      names.filter((_, i) => nums[i] === lo).join(", "),
      fmtValue(cost100[nums.indexOf(hi)], lang),
      names[nums.indexOf(hi)],
    ),
    t.facts.german(count("Deutsche Sprache")),
    t.facts.wiso(count("WISO-Integration")),
    t.facts.free(count("Kostenlose Version")),
    t.facts.lifetime(lifetime),
    t.facts.calc,
  ];
  const winner = SNAPSHOT.tools[0];

  return (
    <div className="lu-hero">
      <div className="lu-card lu-key">
        <h2>{t.keyTitle}</h2>
        <ul>
          {facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
      <div className="lu-side">
        <div className="lu-card lu-winner">
          <div className="lu-winner-label">{t.winner}</div>
          <div className="lu-winner-head">
            <ToolLogo name={winner.name} size={36} />
            <strong>{winner.name}</strong>
            <Ring value={overall[0]} max={10} label={fmtValue(overall[0], lang)} size={50} />
          </div>
          <dl className="lu-winner-facts">
            {t.winnerFacts.map((label) => {
              const v = row(label)[0];
              return (
                <div key={label}>
                  <dt>{lang === "en" ? (ROW_EN[label] ?? label) : label}</dt>
                  <dd>{v === "Ja" ? t.yes : v === "Nein" ? t.no : fmtValue(v, lang)}</dd>
                </div>
              );
            })}
          </dl>
          <span className="lu-cta lu-cta-big">{t.partner}</span>
        </div>
        <div className="lu-card lu-stat">
          <strong>13</strong>
          <span>{t.tested}</span>
        </div>
      </div>
    </div>
  );
}

function OverviewTable({ lang, limit }: { lang: Lang; limit: number }) {
  const t = TEXT[lang];
  const tools = SNAPSHOT.tools.slice(0, limit);
  const wrapRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: -1 | 1) => wrapRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  return (
    <div className="lu-table-outer">
      <button type="button" className="lu-arrow lu-arrow-left" aria-label={t.prev} onClick={() => scroll(-1)}>
        <Svg d={PATH.left} size={22} />
      </button>
      <button type="button" className="lu-arrow lu-arrow-right" aria-label={t.next} onClick={() => scroll(1)}>
        <Svg d={PATH.right} size={22} />
      </button>
      <div className="lu-table-wrap" ref={wrapRef}>
        <table className="lu-table">
          <thead>
            <tr>
              <th className="lu-sticky" aria-label="" />
              {tools.map((tool, i) => (
                <th key={tool.name} scope="col">
                  <span className="lu-pin" title={t.pin} aria-hidden="true">
                    <Svg d={PATH.pin} size={14} />
                  </span>
                  <div className="lu-rank">
                    {t.rank.toUpperCase()} {i + 1}
                  </div>
                  <ToolLogo name={tool.name} />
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
    </div>
  );
}

export function LightupDemo() {
  const [lang, setLang] = useState<Lang>(() => readPref("lang", "cc-lang", ["de", "en"] as const, "de"));
  const [theme, setTheme] = useState<Theme>(() => readPref("theme", "lu-theme", ["dark", "light"] as const, "dark"));
  const [view, setView] = useState<View>(() => readPref("view", "lu-view-unused", VIEWS, "table"));
  const [top, setTop] = useState(0);
  const [calcDone, setCalcDone] = useState(false);
  const t = TEXT[lang];
  const L = makeLabels(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "de" ? "Krypto-Steuertool-Vergleich 2026 · Demo" : "Crypto tax tool comparison 2026 · demo";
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

  const tabIcon: Record<View, string> = { table: PATH.table, direct: PATH.compare, short: PATH.short, calculator: PATH.calculator };
  const content: Record<View, ReactNode> = {
    table: <OverviewTable lang={lang} limit={top === 0 ? 10 : SNAPSHOT.tools.length} />,
    direct: <Placeholder lang={lang} />,
    short: <Placeholder lang={lang} />,
    calculator: (
      <div className="lu-calc">
        <CostCalculator
          dataset={dataset}
          lang={lang}
          reveal
          onCalculated={() => setCalcDone(true)}
          scrollOffset={150}
          ratings={RATINGS}
          logoUrl={logoUrl}
          watermark="LIGHT UP"
        />
        {calcDone && (
          <div className="lu-after-calc">
            <ScoringComparison dataset={dataset} L={L} />
          </div>
        )}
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
          <Brand theme={theme} />
          <nav className="lu-nav" aria-label="Navigation">
            {t.nav.map((item, i) => (
              <span key={item} className={i === 0 ? "is-active" : undefined}>
                {item}
                {i === 0 && <Svg d={PATH.expand} size={18} />}
              </span>
            ))}
          </nav>
          <div className="lu-tools">
            <span className="lu-search">
              <Svg d={PATH.search} size={18} />
              {t.search}
            </span>
            <div className="lu-toggle" role="radiogroup" aria-label="Theme">
              <button type="button" role="radio" aria-checked={theme === "light"} aria-label={t.light} className={theme === "light" ? "is-on" : ""} onClick={() => setTheme("light")}>
                <Svg d={PATH.sun} size={16} />
              </button>
              <button type="button" role="radio" aria-checked={theme === "dark"} aria-label={t.dark} className={theme === "dark" ? "is-on" : ""} onClick={() => setTheme("dark")}>
                <Svg d={PATH.moon} size={16} />
              </button>
            </div>
            <div className="lu-toggle lu-lang" role="radiogroup" aria-label={t.language}>
              {(["de", "en"] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={lang === l} lang={l} className={lang === l ? "is-on" : ""} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lu-subnav-row">
          <div className="lu-subnav">
            {t.subnav.map((item, i) => (
              <span key={item} className={i === 2 ? "is-active" : undefined}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </header>

      <main>
        <div className="lu-main">
        <nav className="lu-crumbs" aria-label="Breadcrumb">
          {t.crumbs.map((c, i) => (
            <span key={c} className={i === t.crumbs.length - 1 ? "is-current" : undefined}>
              {c}
              {i < t.crumbs.length - 1 && <span className="lu-crumb-sep"> › </span>}
            </span>
          ))}
        </nav>
        <h1 className="lu-h1">{t.h1}</h1>
        <p className="lu-updated">
          {t.updated} · <span className="lu-link">{t.method}</span>
        </p>

        <Hero lang={lang} />
        </div>

        {/* full width like the original's comparison table: no black frames at the sides */}
        <section className="lu-compare" aria-labelledby="lu-compare-title">
          <div className="lu-wrap">
            <h2 id="lu-compare-title" className="lu-h2">
              {t.compare}
            </h2>
          </div>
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
                  onClick={() => {
                    setView(v);
                    if (v !== "calculator") setCalcDone(false);
                  }}
                >
                  <Svg d={tabIcon[v]} size={22} />
                  {t.tabs[v]}
                  {v === "calculator" && <span className="lu-new">{t.newBadge}</span>}
                </button>
              ))}
            </div>
          </div>
          <div className={`lu-band${view === "calculator" ? " is-slim" : ""}`}>
            {view !== "calculator" && <p className="lu-desc">{t.desc[view]}</p>}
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
                  {t.chips.map((c, i) => (
                    <span key={c} className="lu-chip">
                      {c}
                      {i === 3 && <Svg d={PATH.expand} size={14} />}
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
