/**
 * UI copy in German (LIGHT UP house style: "Du") and English, plus the
 * English translations of the German texts in the price data.
 * German is the source language; English is for readers who don't speak it.
 */
import type { Billing, EvidenceStatus, Feature } from "../pricing/model";
import type { Purchase, ToolQuote, Warning } from "../pricing/calculate";
import dataEn from "../../data/price-plans.en.json";

export type Lang = "de" | "en";
export const LANGS: Lang[] = ["de", "en"];

/** Features a reader can require in the calculator. */
export const SELECTABLE_FEATURES: Feature[] = ["defi", "nft", "margin_futures", "wiso_export", "german_tax_report"];

const DATA_EN: Record<string, string> = dataEn.strings;

export interface Messages {
  eyebrow: string;
  title: string;
  lede: string;
  footer: string;
  language: string;
  dataNote: string | null;

  nLabel: string;
  sliderLabel: string;
  presetsLabel: string;
  countHint: string;
  yearsLabel: string;
  timingLabel: string;
  timingAllAtOnce: string;
  timingYearly: string;
  featuresLabel: string;
  strict: string;

  legendLabel: string;
  matrixPoints: string;
  matrix: string;
  chartAria: (min: string, max: string) => string;
  yTitle: (caption: string) => string;
  xTitle: string;
  ends: string;
  endsAt: (name: string, n: string) => string;
  you: (n: string) => string;
  tooltipTitle: (n: string) => string;
  notPossible: string;
  clickHint: string;
  chartNote: string;

  resultsTitle: (n: string, caption: string) => string;
  sortLabel: string;
  sortPrice: string;
  sortName: string;
  meta: (checked: string, fxDate: string | null) => string;
  caption: (taxYears: number, timing: "all_at_once" | "yearly") => string;
  perYear: (amount: string) => string;
  sources: string;
  notVerified: string;
  excluded: string;
  pricingPage: (name: string) => string;
  source: string;
  tableSummary: string;
  tableTool: string;
  reasonFeatures: string;
  reasonTooMany: string;

  features: Record<Feature, string>;
  statuses: Record<EvidenceStatus, string>;
  billing: (b: Billing, termMonths?: number) => string;
  badge: {
    vat: string;
    fx: (date: string) => string;
    conflict: string;
    estimated: string;
    notVerified: string;
    unverifiedFeature: (feature: string) => string;
    overLimit: (amount: string) => string;
    addOn: (name: string, amount: string) => string;
  };
}

const DE: Messages = {
  eyebrow: "Krypto-Steuertool-Vergleich · Kostenrechner (Prototyp)",
  title: "Was kostet dich dein Krypto-Steuertool wirklich?",
  lede:
    "Die Tools rechnen ganz unterschiedlich ab: pro Steuerjahr, im Abo oder als Lifetime-Lizenz, und sie zählen Transaktionen unterschiedlich. Gib deine Zahl ein und sieh, was du bei den fünf getesteten Tools zahlst. Zu jedem Preis gibt es die Quelle.",
  footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · Prototyp, keine Steuerberatung und keine Empfehlung.",
  language: "Sprache",
  dataNote: null,

  nLabel: "Wie viele Transaktionen hast du pro Steuerjahr?",
  sliderLabel: "Transaktionen pro Steuerjahr (Schieberegler)",
  presetsLabel: "Beispiele",
  countHint:
    "Jeder Kauf, Verkauf und Tausch zählt meist einzeln, auch jede Staking-Belohnung. Wer eine Coin täglich staket, hat schnell rund 365 Transaktionen im Jahr.",
  yearsLabel: "Für wie viele Steuerjahre brauchst du einen Report?",
  timingLabel: "Wann gibst du ab?",
  timingAllAtOnce: "Alle Jahre jetzt auf einmal nachholen",
  timingYearly: "Jedes Jahr einzeln abgeben",
  featuresLabel: "Was brauchst du?",
  strict: "Nur Funktionen zählen, die das Tool öffentlich bestätigt",

  legendLabel: "Tools im Diagramm",
  matrixPoints: "Heutige Matrix-Punkte",
  matrix: "Matrix",
  chartAria: (min, max) =>
    `Kosten pro Tool nach Anzahl der Transaktionen pro Steuerjahr, von ${min} bis ${max}. Die Werte stehen auch in der Liste unter dem Diagramm.`,
  yTitle: (caption) => `Kosten für ${caption}`,
  xTitle: "Transaktionen pro Steuerjahr (logarithmische Skala)",
  ends: " (endet)",
  endsAt: (name, n) => `${name}: öffentliche Tarife enden bei ${n} Transaktionen`,
  you: (n) => `Du: ${n}`,
  tooltipTitle: (n) => `${n} Transaktionen pro Jahr`,
  notPossible: "nicht möglich",
  clickHint: "Klicken, um diese Zahl zu übernehmen",
  chartNote:
    "Jede Stufe im Diagramm ist ein Tarifwechsel. Die gestrichelten Linien zeigen die drei festen Punkte, an denen die Matrix heute Preise vergleicht. Was dazwischen passiert, sieht sie nicht.",

  resultsTitle: (n, caption) => `Deine Kosten bei ${n} Transaktionen · ${caption}`,
  sortLabel: "Sortierung",
  sortPrice: "Nach Preis",
  sortName: "A–Z",
  meta: (checked, fxDate) =>
    `Preise geprüft am ${checked} · reguläre Preise ohne Aktionen${fxDate ? ` · USD zum EZB-Kurs vom ${fxDate}` : ""} · zeigt Kosten, keine Empfehlung`,
  caption: (k, timing) =>
    k === 1 ? "1 Steuerjahr" : timing === "all_at_once" ? `${k} Steuerjahre, jetzt nachgeholt` : `${k} Jahre, jedes Jahr abgegeben`,
  perYear: (amount) => `≈ ${amount} pro Steuerjahr`,
  sources: "Quellen und offene Punkte",
  notVerified: "Nicht bestätigt",
  excluded: "Nicht im Rechner",
  pricingPage: (name) => `Preisseite von ${name}`,
  source: "Quelle",
  tableSummary: "Tabelle: Kosten an den Matrix-Punkten und bei deiner Zahl",
  tableTool: "Tool",
  reasonFeatures: "Nicht möglich: eine gewünschte Funktion fehlt oder ist nicht bestätigt",
  reasonTooMany: "Nicht möglich: zu viele Transaktionen für die öffentlichen Tarife (nur auf Anfrage)",

  features: {
    tax_report_download: "Steuerreport zum Download",
    german_tax_report: "Steuerreport nach deutschen Regeln",
    defi: "DeFi",
    nft: "NFTs",
    margin_futures: "Margin und Futures",
    wiso_export: "Export für WISO Steuer",
    previous_years: "Vorjahre",
    tax_advisor: "Steuerberatung",
    portfolio_tracking: "Portfolio-Tracking",
    api_sync: "Automatische Synchronisierung",
  },
  statuses: {
    observed: "Auf der Preisseite gesehen",
    from_docs: "Aus dem Hilfe-Center",
    estimated: "Abgeleitet",
    conflict: "Quellen widersprechen sich",
    not_verified: "Nicht bestätigt",
  },
  billing: (b, m) =>
    b === "free"
      ? "kostenlos"
      : b === "per_tax_year"
        ? "pro Steuerjahr"
        : b === "lifetime"
          ? "Lifetime-Lizenz"
          : m === 12
            ? "Abo 1 Jahr"
            : m === 24
              ? "Abo 2 Jahre"
              : `Abo ${m} Monate`,
  badge: {
    vat: "MwSt. nicht angegeben",
    fx: (date) => `Preis in USD, umgerechnet zum EZB-Kurs vom ${date}`,
    conflict: "Offizielle Quellen widersprechen sich",
    estimated: "Teilweise abgeleitet, nicht ausdrücklich angegeben",
    notVerified: "Teilweise nicht bestätigt",
    unverifiedFeature: (f) => `Nicht bestätigt: ${f}`,
    overLimit: (amount) => `inkl. Aufpreis über dem Limit: ${amount}`,
    addOn: (name, amount) => `inkl. Zusatz ${name} (${amount})`,
  },
};

const EN: Messages = {
  eyebrow: "Crypto tax tool comparison · Cost calculator (prototype)",
  title: "What will your crypto tax tool really cost you?",
  lede:
    "The tools bill very differently: per tax year, as a subscription or as a lifetime licence, and they count transactions differently. Enter your number and see what you would pay at the five tested tools. Every price comes with its source.",
  footer: "LIGHT UP × TUM Blockchain Club Hackathon · Track 3 · Prototype, not tax advice and not a recommendation.",
  language: "Language",
  dataNote:
    "English translation for the team. The website version is German. Quotes from the price pages stay in their original language.",

  nLabel: "How many transactions do you have per tax year?",
  sliderLabel: "Transactions per tax year (slider)",
  presetsLabel: "Examples",
  countHint:
    "Every buy, sell and swap usually counts separately, and so does every staking reward. If you stake one coin daily, you quickly reach about 365 transactions a year.",
  yearsLabel: "How many tax years do you need a report for?",
  timingLabel: "When do you file?",
  timingAllAtOnce: "Catch up on all years now, in one go",
  timingYearly: "File every year separately",
  featuresLabel: "What do you need?",
  strict: "Only count features the tool publicly confirms",

  legendLabel: "Tools in the chart",
  matrixPoints: "Today's matrix points",
  matrix: "Matrix",
  chartAria: (min, max) =>
    `Cost per tool by number of transactions per tax year, from ${min} to ${max}. The values are also in the list below the chart.`,
  yTitle: (caption) => `Cost for ${caption}`,
  xTitle: "Transactions per tax year (log scale)",
  ends: " (ends)",
  endsAt: (name, n) => `${name}: public plans end at ${n} transactions`,
  you: (n) => `You: ${n}`,
  tooltipTitle: (n) => `${n} transactions per year`,
  notPossible: "not possible",
  clickHint: "Click to use this number",
  chartNote:
    "Every step in the chart is a plan change. The dashed lines show the three fixed points where the matrix compares prices today. It does not see what happens in between.",

  resultsTitle: (n, caption) => `Your costs at ${n} transactions · ${caption}`,
  sortLabel: "Sort",
  sortPrice: "By price",
  sortName: "A–Z",
  meta: (checked, fxDate) =>
    `Prices checked on ${checked} · regular prices without promotions${fxDate ? ` · USD at the ECB rate of ${fxDate}` : ""} · shows costs, not a recommendation`,
  caption: (k, timing) =>
    k === 1 ? "1 tax year" : timing === "all_at_once" ? `${k} tax years, caught up now` : `${k} years, filed every year`,
  perYear: (amount) => `≈ ${amount} per tax year`,
  sources: "Sources and open points",
  notVerified: "Not verified",
  excluded: "Not in the calculator",
  pricingPage: (name) => `${name} pricing page`,
  source: "Source",
  tableSummary: "Table: costs at the matrix points and at your number",
  tableTool: "Tool",
  reasonFeatures: "Not possible: a feature you need is missing or not confirmed",
  reasonTooMany: "Not possible: too many transactions for the public plans (on request only)",

  features: {
    tax_report_download: "Downloadable tax report",
    german_tax_report: "Tax report under German rules",
    defi: "DeFi",
    nft: "NFTs",
    margin_futures: "Margin and futures",
    wiso_export: "Export for WISO Steuer",
    previous_years: "Previous years",
    tax_advisor: "Tax advice",
    portfolio_tracking: "Portfolio tracking",
    api_sync: "Automatic sync",
  },
  statuses: {
    observed: "Seen on the price page",
    from_docs: "From the help center",
    estimated: "Inferred",
    conflict: "Sources disagree",
    not_verified: "Not verified",
  },
  billing: (b, m) =>
    b === "free"
      ? "free"
      : b === "per_tax_year"
        ? "per tax year"
        : b === "lifetime"
          ? "lifetime licence"
          : m === 12
            ? "1-year subscription"
            : m === 24
              ? "2-year subscription"
              : `${m}-month subscription`,
  badge: {
    vat: "VAT not stated",
    fx: (date) => `Price in USD, converted at the ECB rate of ${date}`,
    conflict: "Official sources disagree",
    estimated: "Partly inferred, not stated explicitly",
    notVerified: "Partly not verified",
    unverifiedFeature: (f) => `Not confirmed: ${f}`,
    overLimit: (amount) => `incl. surcharge above the limit: ${amount}`,
    addOn: (name, amount) => `incl. add-on ${name} (${amount})`,
  },
};

const MESSAGES: Record<Lang, Messages> = { de: DE, en: EN };
const LOCALE: Record<Lang, string> = { de: "de-DE", en: "en-GB" };

export interface Badge {
  key: string;
  text: string;
  tone: "info" | "caution";
}

export interface Labels {
  lang: Lang;
  t: Messages;
  eur: (x: number, digits?: number) => string;
  num: (x: number) => string;
  date: (iso: string) => string;
  /** Translate a German text from the price data (falls back to German). */
  tr: (text: string) => string;
  purchaseSummary: (q: ToolQuote) => string;
  reason: (q: ToolQuote) => string;
  badges: (q: ToolQuote) => Badge[];
}

export function makeLabels(lang: Lang): Labels {
  const t = MESSAGES[lang];
  const locale = LOCALE[lang];
  const eur = (x: number, digits = 2) =>
    x.toLocaleString(locale, { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits });
  const num = (x: number) => x.toLocaleString(locale);
  const date = (iso: string) => {
    if (lang === "de") {
      const [y, m, d] = iso.split("-");
      return `${d}.${m}.${y}`;
    }
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const tr = (text: string) => (lang === "en" ? (DATA_EN[text] ?? text) : text);

  const purchaseSummary = (q: ToolQuote) => {
    const merged = new Map<string, Purchase>();
    for (const p of q.purchases) {
      const prev = merged.get(p.offerId);
      merged.set(p.offerId, prev ? { ...prev, quantity: prev.quantity + p.quantity } : { ...p });
    }
    return [...merged.values()]
      .map((p) => `${p.quantity > 1 ? `${p.quantity} × ` : ""}${tr(p.planName)} (${t.billing(p.billing, p.termMonths)})`)
      .join(" + ");
  };

  const reason = (q: ToolQuote) => (q.reason === "missing_features" ? t.reasonFeatures : t.reasonTooMany);

  const badges = (q: ToolQuote) => {
    const out: Badge[] = [];
    const add = (key: string, text: string, tone: Badge["tone"]) => {
      if (!out.some((b) => b.key === key)) out.push({ key, text, tone });
    };
    for (const w of q.warnings as Warning[]) {
      switch (w.code) {
        case "vat_unknown":
          add(w.code, t.badge.vat, "info");
          break;
        case "converted_currency":
          add(w.code, t.badge.fx(date(w.date)), "info");
          break;
        case "weak_evidence":
          if (w.status === "conflict") add("conflict", t.badge.conflict, "caution");
          else if (w.status === "estimated") add("estimated", t.badge.estimated, "caution");
          else add("not_verified", t.badge.notVerified, "caution");
          break;
        case "unverified_feature":
          add(`uf-${w.feature}`, t.badge.unverifiedFeature(t.features[w.feature]), "caution");
          break;
        case "over_limit_fee":
          add(w.code, t.badge.overLimit(eur(w.eur)), "info");
          break;
        case "add_on":
          add(`addon-${w.addOnId}`, t.badge.addOn(tr(w.name), eur(w.eur)), "info");
          break;
      }
    }
    return out;
  };

  return { lang, t, eur, num, date, tr, purchaseSummary, reason, badges };
}
