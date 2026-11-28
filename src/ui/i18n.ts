/**
 * UI copy in German (LIGHT UP house style: "Du") and English, plus the
 * English translations of the German texts in the price data.
 * German is the source language; English is for readers who don't speak it.
 */
import type { Billing, EvidenceStatus, Feature } from "../pricing/model";
import type { Purchase, ToolQuote, Warning } from "../pricing/calculate";
import type { ActivityLine, Frequency } from "../pricing/estimate";
import type { ProfileId } from "../pricing/profiles";
import dataEn from "../../data/price-plans.en.json";

export type Lang = "de" | "en";
export const LANGS: Lang[] = ["de", "en"];

/** Features a reader can require in the calculator. */
export const SELECTABLE_FEATURES: Feature[] = ["defi", "nft", "wiso_export", "german_tax_report", "api_sync"];

const DATA_EN: Record<string, string> = dataEn.strings;

export interface Messages {
  eyebrow: string;
  title: string;
  lede: string;
  footer: string;
  language: string;
  dataNote: string | null;

  nLabel: string;
  nTooHigh: (max: string) => string;
  sliderLabel: string;
  presetsLabel: string;
  countHint: string;
  yearsLabel: string;
  yearsHint: string;
  priorLabel: string;
  priorHint: string;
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

  calc: { button: string; busy: string; again: string; placeholder: string };
  ratingLabel: string;
  ratingShort: string;
  checked: (date: string) => string;
  modeLabel: string;
  modeKnown: string;
  modeEstimate: string;
  est: {
    trades: string;
    savingsPlans: string;
    runs: string;
    rewardCoins: string;
    payout: string;
    transfers: string;
    defiActions: string;
    nftTrades: string;
    derivativeTrades: string;
    otherIncome: string;
    example: string;
    note: string;
    result: (n: string) => string;
    driver: (name: string, n: string, total: string) => string;
    empty: string;
  };
  freq: Record<Frequency, string>;
  lines: Record<ActivityLine, string>;
  featureNote: string;
  fromActivity: string;
  featureState: {
    yes: (f: string) => string;
    unknown: (f: string) => string;
    no: (f: string) => string;
    addon: (f: string) => string;
  };

  sc: {
    title: string;
    intro: string;
    todayTitle: string;
    todayRule: string;
    proposalTitle: string;
    proposalRule: string;
    formula: string;
    chartAria: string;
    colTool: string;
    colToday: string;
    colProposal: string;
    colChange: string;
    colRank: string;
    outOf: string;
    cliffTitle: string;
    cliffText: string;
    colPrice: string;
    colPoints: string;
    notPossible: string;
    stability: (today: string, proposal: string) => string;
    profilesTitle: string;
    colProfile: string;
    colActivity: string;
    colTx: string;
    colWeight: string;
    footnote: string;
    profiles: Record<ProfileId, { name: string; activity: string }>;
  };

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
    vatShort: string;
    fxShort: string;
    conflictShort: string;
    estimatedShort: string;
    notVerifiedShort: string;
    overLimitShort: (amount: string) => string;
    addOnShort: (name: string) => string;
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
  nTooHigh: (max) => `Höchstens ${max} Transaktionen. Bitte gib eine kleinere Zahl ein.`,
  sliderLabel: "Transaktionen pro Steuerjahr (Schieberegler)",
  presetsLabel: "Beispiele",
  countHint:
    "Jeder Kauf, Verkauf und Tausch zählt meist einzeln, auch jede Staking-Belohnung. Wer eine Coin täglich staket, hat schnell rund 365 Transaktionen im Jahr.",
  yearsLabel: "Für wie viele Steuerjahre brauchst du einen Report?",
  yearsHint: "Also wie viele Reports du kaufst. Nicht, wie viele Jahre Historie du importierst.",
  priorLabel: "Transaktionen aus früheren Jahren (nur importiert, kein Report)",
  priorHint: "Für Kaufpreise und Haltefristen brauchst du deine ganze Historie. Die meisten Tools zählen sie nicht mit, CoinTracking zählt alle Transaktionen im Konto.",
  timingLabel: "Wann gibst du ab?",
  timingAllAtOnce: "Alle Jahre jetzt auf einmal nachholen",
  timingYearly: "Jedes Jahr einzeln abgeben",
  featuresLabel: "Was brauchst du?",
  strict: "Nur bestätigte Funktionen",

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

  calc: {
    button: "Berechnen",
    busy: "Berechne …",
    again: "Neu berechnen",
    placeholder: "Gib deine Transaktionen ein und drück auf „Berechnen“. Hier erscheinen dann die Kosten aller Tools.",
  },
  ratingLabel: "LIGHT UP-Bewertung",
  ratingShort: "LIGHT UP",
  checked: (d) => `Stand ${d}`,
  modeLabel: "Wie willst du deine Transaktionen angeben?",
  modeKnown: "Ich kenne meine Zahl",
  modeEstimate: "Aus Aktivitäten schätzen",
  est: {
    trades: "Käufe, Verkäufe und Tausch an Börsen pro Jahr",
    savingsPlans: "Laufende Sparpläne",
    runs: "Ausführung",
    rewardCoins: "Coins mit Staking- oder Zins-Belohnungen",
    payout: "Auszahlung",
    transfers: "Überweisungen zwischen deinen Wallets und Börsen pro Jahr",
    defiActions: "DeFi-Aktionen pro Jahr (Swaps, Liquidität, Lending)",
    nftTrades: "NFT-Käufe und -Verkäufe pro Jahr",
    derivativeTrades: "Margin- und Futures-Trades pro Jahr",
    otherIncome: "Airdrops und sonstige Einnahmen pro Jahr",
    example: "Wir starten mit deiner bisherigen Zahl als Trades. Verteil sie auf das, was du wirklich machst – die Summe rechnet mit.",
    note:
      "Schätzung. Jede Auszahlung zählt als eigene Transaktion. Überweisungen zählen doppelt (Abgang und Eingang), DeFi-Aktionen auch (Aktion und Netzwerkgebühr). Jedes Tool zählt etwas anders. Bei Futures können Funding-Zahlungen viele weitere Transaktionen ergeben.",
    result: (n) => `≈ ${n} Transaktionen pro Jahr`,
    driver: (name, n, total) => `Größter Treiber: ${name} (${n} von ${total})`,
    empty: "Trag mindestens eine Aktivität ein.",
  },
  freq: { daily: "täglich", weekly: "wöchentlich", biweekly: "alle 2 Wochen", monthly: "monatlich" },
  lines: {
    trades: "Trades",
    savingsPlans: "Sparpläne",
    rewards: "Staking und Zinsen",
    transfers: "Überweisungen (× 2)",
    defi: "DeFi (× 2)",
    nft: "NFTs",
    derivatives: "Margin und Futures",
    otherIncome: "Airdrops und Sonstiges",
  },
  featureNote:
    "Bei diesen fünf Tools sind diese Funktionen in allen bezahlten Tarifen gleich. Ein Haken ändert deshalb meist nicht den Preis, sondern zeigt, ob ein Tool die Funktion bestätigt. Ausnahme: Die automatische Synchronisierung kostet bei manchen Tools extra.",
  fromActivity: "aus deinen Aktivitäten",
  featureState: {
    yes: (f) => `${f}: enthalten`,
    unknown: (f) => `${f}: nicht bestätigt`,
    no: (f) => `${f}: nicht verfügbar`,
    addon: (f) => `${f}: als Zusatz`,
  },

  sc: {
    title: "Wie die Matrix Preise bewertet: heute und unser Vorschlag",
    intro:
      "Gleiche fünf Tools, gleiche Preise, zwei Regeln. Verglichen werden die 12 Punkte für Preise und Lifetime-Lizenz; die 2 Punkte für eine kostenlose Version bleiben gleich.",
    todayTitle: "Heute",
    todayRule:
      "Preis bei 100, 1.000, 10.000 und unbegrenzt vielen Transaktionen, je 2,5 Punkte: Das günstigste Tool bekommt alles, das teuerste nichts, dazwischen anteilig. Dazu 2 Punkte, wenn es eine Lifetime-Lizenz gibt.",
    proposalTitle: "Vorschlag",
    proposalRule:
      "Kosten über 3 Jahre (jedes Jahr abgeben) für sechs typische Leserprofile, gewichtet nach ihrem Anteil. Pro Profil bekommt das günstigste Tool alle Punkte, die anderen anteilig zum Preisverhältnis: doppelt so teuer heißt halb so viele Punkte. Jedes Profil deckt 70 % bis 140 % seiner Transaktionen ab, damit eine einzelne Transaktion die Wertung nicht kippt.",
    formula: "Punkte = 12 × Σ Gewicht × (günstigste Kosten ÷ Kosten des Tools)",
    chartAria: "Punkte heute und im Vorschlag pro Tool, von 0 bis 12. Die Werte stehen auch in der Tabelle.",
    colTool: "Tool",
    colToday: "Heute",
    colProposal: "Vorschlag",
    colChange: "Veränderung",
    colRank: "Platz",
    outOf: "von 12 Punkten",
    cliffTitle: "Eine Transaktion mehr: 1.000 gegen 1.001",
    cliffText: "Heute vergibt die Matrix Punkte genau bei 1.000 Transaktionen. Eine Transaktion mehr dreht die Wertung:",
    colPrice: "Preis",
    colPoints: "Punkte",
    notPossible: "nicht möglich",
    stability: (today, proposal) =>
      `Haben alle Leser 1 % mehr Transaktionen, ändern sich die Punkte eines Tools heute um bis zu ${today}, im Vorschlag um höchstens ${proposal}.`,
    profilesTitle: "Die sechs Leserprofile (Annahmen für die Community-Abstimmung)",
    colProfile: "Profil",
    colActivity: "Aktivität pro Jahr",
    colTx: "Transaktionen",
    colWeight: "Gewicht",
    footnote:
      "Nur die fünf getesteten Tools: Die echte Matrix vergleicht 13, dort können günstigste und teuerste Preise anders liegen. Die Gewichte sind Annahmen und sollten per Community-Abstimmung oder Leserumfrage festgelegt werden. Nicht bestätigte Funktionen zählen als vorhanden.",
    profiles: {
      savings: { name: "Sparplan-Anleger", activity: "1 Sparplan monatlich, 6 Trades, 2 Überweisungen" },
      "beginner-staker": { name: "Einsteiger mit Staking", activity: "20 Trades, 1 Coin mit wöchentlicher Staking-Auszahlung, 4 Überweisungen" },
      staker: { name: "Staker", activity: "30 Trades, 2 Coins mit täglicher Auszahlung, 6 Überweisungen" },
      trader: { name: "Aktiver Trader", activity: "1.200 Trades, 20 Überweisungen" },
      defi: { name: "DeFi-Nutzer", activity: "200 Trades, 600 DeFi-Aktionen, 1 Coin täglich gestakt, 30 Überweisungen" },
      heavy: { name: "Vieltrader", activity: "8.000 Trades, 50 Überweisungen" },
    },
  },

  features: {
    tax_report_download: "Steuerreport zum Download",
    german_tax_report: "Deutscher Steuerreport",
    defi: "DeFi",
    nft: "NFTs",
    margin_futures: "Margin und Futures",
    wiso_export: "WISO-Export",
    previous_years: "Vorjahre",
    tax_advisor: "Steuerberatung",
    portfolio_tracking: "Portfolio-Tracking",
    api_sync: "Auto-Sync (API)",
  },
  statuses: {
    observed: "Auf der Preisseite gesehen",
    from_docs: "Aus dem Hilfe-Center",
    tested: "Im LIGHT UP-Test geprüft",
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
    vatShort: "MwSt. unklar",
    fxShort: "USD → EUR",
    conflictShort: "Quellen uneinig",
    estimatedShort: "Abgeleitet",
    notVerifiedShort: "Unbestätigt",
    overLimitShort: (amount) => `+${amount} Aufpreis`,
    addOnShort: (name) => `+ ${name}`,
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
  nTooHigh: (max) => `At most ${max} transactions. Please enter a smaller number.`,
  sliderLabel: "Transactions per tax year (slider)",
  presetsLabel: "Examples",
  countHint:
    "Every buy, sell and swap usually counts separately, and so does every staking reward. If you stake one coin daily, you quickly reach about 365 transactions a year.",
  yearsLabel: "How many tax years do you need a report for?",
  yearsHint: "That is, how many reports you buy. Not how many years of history you import.",
  priorLabel: "Transactions from earlier years (imported only, no report)",
  priorHint: "You need your full history for purchase prices and holding periods. Most tools don't count it; CoinTracking counts every transaction in the account.",
  timingLabel: "When do you file?",
  timingAllAtOnce: "Catch up on all years now, in one go",
  timingYearly: "File every year separately",
  featuresLabel: "What do you need?",
  strict: "Only confirmed features",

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

  calc: {
    button: "Calculate",
    busy: "Calculating …",
    again: "Recalculate",
    placeholder: "Enter your transactions and press “Calculate”. The costs of all tools will appear here.",
  },
  ratingLabel: "LIGHT UP rating",
  ratingShort: "LIGHT UP",
  checked: (d) => `Checked ${d}`,
  modeLabel: "How do you want to enter your transactions?",
  modeKnown: "I know my number",
  modeEstimate: "Estimate from activity",
  est: {
    trades: "Buys, sells and swaps on exchanges per year",
    savingsPlans: "Running savings plans",
    runs: "Runs",
    rewardCoins: "Coins earning staking or interest rewards",
    payout: "Payout",
    transfers: "Transfers between your own wallets and exchanges per year",
    defiActions: "DeFi actions per year (swaps, liquidity, lending)",
    nftTrades: "NFT buys and sales per year",
    derivativeTrades: "Margin and futures trades per year",
    otherIncome: "Airdrops and other income per year",
    example: "We start with your current number as trades. Split it into what you really do – the total follows.",
    note:
      "Estimate. Every payout counts as its own transaction. Transfers count twice (withdrawal and deposit), and so do DeFi actions (the action and the network fee). Every tool counts a little differently. With futures, funding payments can add many more transactions.",
    result: (n) => `≈ ${n} transactions a year`,
    driver: (name, n, total) => `Biggest driver: ${name} (${n} of ${total})`,
    empty: "Enter at least one activity.",
  },
  freq: { daily: "daily", weekly: "weekly", biweekly: "every 2 weeks", monthly: "monthly" },
  lines: {
    trades: "Trades",
    savingsPlans: "Savings plans",
    rewards: "Staking and interest",
    transfers: "Transfers (× 2)",
    defi: "DeFi (× 2)",
    nft: "NFTs",
    derivatives: "Margin and futures",
    otherIncome: "Airdrops and other",
  },
  featureNote:
    "At these five tools, these features are the same in every paid plan. So a tick usually doesn't change the price; it shows whether a tool confirms the feature. Exception: automatic sync costs extra at some tools.",
  fromActivity: "from your activity",
  featureState: {
    yes: (f) => `${f}: included`,
    unknown: (f) => `${f}: not confirmed`,
    no: (f) => `${f}: not available`,
    addon: (f) => `${f}: as an add-on`,
  },

  sc: {
    title: "How the matrix rates prices: today and our proposal",
    intro:
      "Same five tools, same prices, two rules. Compared are the 12 points for prices and the lifetime licence; the 2 points for a free version stay the same.",
    todayTitle: "Today",
    todayRule:
      "Price at 100, 1,000, 10,000 and unlimited transactions, 2.5 points each: the cheapest tool gets everything, the most expensive nothing, the rest in between. Plus 2 points if there is a lifetime licence.",
    proposalTitle: "Proposal",
    proposalRule:
      "Cost over 3 years (filing every year) for six typical reader profiles, weighted by their share. Per profile the cheapest tool gets all points and the others in proportion to the price ratio: twice the price means half the points. Each profile covers 70% to 140% of its transactions, so a single transaction can't flip the rating.",
    formula: "points = 12 × Σ weight × (cheapest cost ÷ tool's cost)",
    chartAria: "Points today and in the proposal per tool, from 0 to 12. The values are also in the table.",
    colTool: "Tool",
    colToday: "Today",
    colProposal: "Proposal",
    colChange: "Change",
    colRank: "Rank",
    outOf: "out of 12 points",
    cliffTitle: "One transaction more: 1,000 against 1,001",
    cliffText: "Today the matrix awards points at exactly 1,000 transactions. One transaction more flips the rating:",
    colPrice: "Price",
    colPoints: "Points",
    notPossible: "not possible",
    stability: (today, proposal) =>
      `If every reader has 1% more transactions, a tool's points change by up to ${today} today and by at most ${proposal} in the proposal.`,
    profilesTitle: "The six reader profiles (assumptions for the community poll)",
    colProfile: "Profile",
    colActivity: "Activity per year",
    colTx: "Transactions",
    colWeight: "Weight",
    footnote:
      "Only the five tested tools: the real matrix compares 13, where the cheapest and most expensive prices can differ. The weights are assumptions and should be set by a community poll or reader survey. Unconfirmed features count as available.",
    profiles: {
      savings: { name: "Savings plan investor", activity: "1 monthly savings plan, 6 trades, 2 transfers" },
      "beginner-staker": { name: "Beginner who stakes", activity: "20 trades, 1 coin with weekly staking payouts, 4 transfers" },
      staker: { name: "Staker", activity: "30 trades, 2 coins with daily payouts, 6 transfers" },
      trader: { name: "Active trader", activity: "1,200 trades, 20 transfers" },
      defi: { name: "DeFi user", activity: "200 trades, 600 DeFi actions, 1 coin staked daily, 30 transfers" },
      heavy: { name: "Heavy trader", activity: "8,000 trades, 50 transfers" },
    },
  },

  features: {
    tax_report_download: "Downloadable tax report",
    german_tax_report: "German tax report",
    defi: "DeFi",
    nft: "NFTs",
    margin_futures: "Margin and futures",
    wiso_export: "WISO export",
    previous_years: "Previous years",
    tax_advisor: "Tax advice",
    portfolio_tracking: "Portfolio tracking",
    api_sync: "Auto-sync (API)",
  },
  statuses: {
    observed: "Seen on the price page",
    from_docs: "From the help center",
    tested: "Checked in the LIGHT UP test",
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
    vatShort: "VAT unclear",
    fxShort: "USD → EUR",
    conflictShort: "Sources differ",
    estimatedShort: "Inferred",
    notVerifiedShort: "Unverified",
    overLimitShort: (amount) => `+${amount} surcharge`,
    addOnShort: (name) => `+ ${name}`,
  },
};

const MESSAGES: Record<Lang, Messages> = { de: DE, en: EN };
const LOCALE: Record<Lang, string> = { de: "de-DE", en: "en-GB" };

export interface Badge {
  key: string;
  text: string;
  /** A few words for compact cards; the full text goes in the tooltip. */
  short: string;
  tone: "info" | "caution";
}

export interface Labels {
  lang: Lang;
  t: Messages;
  eur: (x: number, digits?: number) => string;
  num: (x: number) => string;
  /** fixed decimals, e.g. points: 9,62 / 9.62 */
  fixed: (x: number, digits?: number) => string;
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
  const fixed = (x: number, digits = 2) => x.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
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
    const add = (key: string, text: string, tone: Badge["tone"], short = text) => {
      if (!out.some((b) => b.key === key)) out.push({ key, text, short, tone });
    };
    for (const w of q.warnings as Warning[]) {
      switch (w.code) {
        case "vat_unknown":
          add(w.code, t.badge.vat, "info", t.badge.vatShort);
          break;
        case "converted_currency":
          add(w.code, t.badge.fx(date(w.date)), "info", t.badge.fxShort);
          break;
        case "weak_evidence":
          if (w.status === "conflict") add("conflict", t.badge.conflict, "caution", t.badge.conflictShort);
          else if (w.status === "estimated") add("estimated", t.badge.estimated, "caution", t.badge.estimatedShort);
          else add("not_verified", t.badge.notVerified, "caution", t.badge.notVerifiedShort);
          break;
        case "unverified_feature":
          // shown as a feature status chip on the result card instead
          break;
        case "over_limit_fee":
          add(w.code, t.badge.overLimit(eur(w.eur)), "info", t.badge.overLimitShort(eur(w.eur)));
          break;
        case "add_on":
          add(`addon-${w.addOnId}`, t.badge.addOn(tr(w.name), eur(w.eur)), "info", t.badge.addOnShort(tr(w.name)));
          break;
      }
    }
    return out;
  };

  return { lang, t, eur, num, fixed, date, tr, purchaseSummary, reason, badges };
}
