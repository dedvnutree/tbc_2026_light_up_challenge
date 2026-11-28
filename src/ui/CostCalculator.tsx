import { useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from "react";
import { quoteAll, type Scenario, type ToolQuote } from "../pricing/calculate";
import { EMPTY_ACTIVITY, estimateTransactions, FREQUENCIES, type Activity, type Estimate, type Frequency } from "../pricing/estimate";
import type { Feature, PriceDataset, Tool } from "../pricing/model";
import { CostChart } from "./CostChart";
import { Info } from "./Info";
import { makeLabels, SELECTABLE_FEATURES, type Labels, type Lang } from "./i18n";
import { buildChartData, CHART_X_MAX, MATRIX_POINTS, X_MAX, X_MIN } from "./sampling";
import "./cost-calculator.css";

const PRESETS = [50, 300, 800, 3_000, 5_000];
const SLIDER_STEPS = 1000;
const toSlider = (n: number) => Math.round((Math.log10(n / X_MIN) / Math.log10(X_MAX / X_MIN)) * SLIDER_STEPS);
const fromSlider = (v: number) => Math.round(X_MIN * Math.pow(X_MAX / X_MIN, v / SLIDER_STEPS));
/** Highest number the field accepts; the calculation itself has no limit. */
const INPUT_MAX = 10_000_000;
const clamp = (n: number) => Math.min(INPUT_MAX, Math.max(1, Math.round(n)));
/** Digits only, without leading zeros ("05" → "5"), so number fields never show "0800". */
const digitsOnly = (raw: string) => raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
/** When result cards start to rise after "Calculate" (ms), and the gap between cards. */
const CARDS_AT = 1700;
const CARDS_GAP = 110;

// Material icons (Apache 2.0)
const ICON = {
  calc: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V5h14zM6.25 7.72h5v1.5h-5zM13 15.75h5v1.5h-5zm0-2.5h5v1.5h-5zM8 18h1.5v-2h2v-1.5h-2v-2H8v2H6V16h2zm6.09-7.05 1.41-1.41 1.41 1.41 1.06-1.06-1.41-1.42 1.41-1.41L16.91 6 15.5 7.41 14.09 6l-1.06 1.06 1.41 1.41-1.41 1.42z",
  check: "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
};
const FEATURE_ICON: Partial<Record<Feature, string>> = {
  defi: "M6.99 11 3 15l3.99 4v-3H14v-2H6.99zM21 9l-3.99-4v3H10v2h7.01v3z",
  nft: "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2M8.5 13.5l2.5 3.01L14.5 12l4.5 6H5z",
  wiso_export: "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z",
  german_tax_report: "M4 10h3v7H4zm6.5 0h3v7h-3zM2 19h20v3H2zm15-9h3v7h-3zm-5-9L2 6v2h20V6z",
  api_sync:
    "M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8m0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4z",
  margin_futures: "M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z",
};

function Svg({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d={d} />
    </svg>
  );
}

/** A number that counts up from 0 on a new run and glides to new values afterwards. */
function CountUp({ value, format, run, delay }: { value: number; format: (x: number) => string; run: number; delay: number }) {
  const [shown, setShown] = useState(run > 0 ? 0 : value);
  const shownRef = useRef(shown);
  const lastRun = useRef(run > 0 ? -1 : run);
  const fresh = useRef(run > 0);
  useEffect(() => {
    if (run !== lastRun.current) fresh.current = true;
    lastRun.current = run;
    if (reducedMotion()) {
      shownRef.current = value;
      setShown(value);
      return;
    }
    const isFresh = fresh.current;
    const from = isFresh ? 0 : shownRef.current;
    if (!isFresh && from === value) return;
    const start = performance.now() + (isFresh ? delay : 0);
    const dur = isFresh ? 900 : 350;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / dur));
      const v = from + (value - from) * easeOutCubic(p);
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fresh.current = false;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, run, delay]);
  return <>{format(shown)}</>;
}

interface Props {
  dataset: PriceDataset;
  /** "de" for the LIGHT UP website; "en" for readers who don't speak German. */
  lang?: Lang;
  initialTransactions?: number;
  /** Show results only after "Calculate", with the drawing animation (pitch demo). */
  reveal?: boolean;
  onCalculated?: () => void;
  /** Space above the chart when scrolling to it, e.g. for a sticky header. */
  scrollOffset?: number;
  /** Overall rating per tool id from the host comparison, shown on each card (0–10). */
  ratings?: Record<string, number>;
  /** Logo image per tool id; a coloured initial is shown when it is missing or fails. */
  logoUrl?: (toolId: string) => string | undefined;
  /** Faint text behind the chart, e.g. the host site's name. */
  watermark?: string;
}

export function CostCalculator({
  dataset,
  lang = "de",
  initialTransactions = 800,
  reveal = false,
  onCalculated,
  scrollOffset = 24,
  ratings,
  logoUrl,
  watermark,
}: Props) {
  const L = useMemo(() => makeLabels(lang), [lang]);
  const { t, num, date, eur } = L;

  const [n, setN] = useState(initialTransactions);
  const [nText, setNText] = useState(String(initialTransactions));
  const [tooHigh, setTooHigh] = useState(false);
  const [taxYears, setTaxYears] = useState(1);
  const [prior, setPrior] = useState(0);
  const [timing, setTiming] = useState<Scenario["timing"]>("all_at_once");
  const [required, setRequired] = useState<Feature[]>([]);
  const [strict, setStrict] = useState(false);
  const [sort, setSort] = useState<"price" | "name">("price");
  const [mode, setMode] = useState<"known" | "estimate">("known");
  // the estimator starts from the reader's own number, entered as trades
  const [activity, setActivity] = useState<Activity>(() => ({ ...EMPTY_ACTIVITY, trades: initialTransactions }));

  // reveal mode: nothing is shown until the reader presses "Calculate"
  const [calculated, setCalculated] = useState(!reveal);
  const [busy, setBusy] = useState(false);
  const [runId, setRunId] = useState(0);
  const outputRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // in the demo the chart shrinks with the window, so chart and cards fit one screen after "Calculate"
  const [viewportH, setViewportH] = useState(() => (typeof window === "undefined" ? 900 : window.innerHeight));
  useEffect(() => {
    const onResize = () => setViewportH(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const chartHeight = reveal ? Math.round(Math.min(340, Math.max(220, viewportH - scrollOffset - 300))) : 320;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const onCalculate = () => {
    if (busy) return;
    const go = () => {
      setBusy(false);
      setCalculated(true);
      setRunId((r) => r + 1);
      onCalculated?.();
    };
    if (reducedMotion()) return go();
    setBusy(true);
    timer.current = window.setTimeout(go, 650);
  };
  useEffect(() => {
    if (!reveal || runId === 0 || !outputRef.current) return;
    const top = outputRef.current.getBoundingClientRect().top + window.scrollY - scrollOffset;
    window.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [runId, reveal, scrollOffset]);

  const estimate = useMemo(() => estimateTransactions(activity), [activity]);
  const nUsed = mode === "estimate" ? Math.max(1, estimate.total) : n;
  const implied = useMemo(() => (mode === "estimate" ? estimate.impliedFeatures : []), [mode, estimate]);
  const requiredAll = useMemo(() => Array.from(new Set([...required, ...implied])), [required, implied]);

  const setBoth = (value: number) => {
    const c = clamp(value);
    setN(c);
    setNText(String(c));
  };

  const base: Omit<Scenario, "transactionsPerYear"> = useMemo(
    () => ({
      taxYears,
      timing: taxYears > 1 ? timing : "all_at_once",
      required: requiredAll,
      unverifiedFeatures: strict ? "exclude" : "allow",
      priorTransactions: prior,
    }),
    [taxYears, timing, requiredAll, strict, prior],
  );

  const quotes = useMemo(() => quoteAll(dataset, { ...base, transactionsPerYear: nUsed }), [dataset, base, nUsed]);
  const chartData = useMemo(() => buildChartData(dataset, base), [dataset, base]);
  const matrixRows = useMemo(
    () => [...MATRIX_POINTS, nUsed].map((p) => quoteAll(dataset, { ...base, transactionsPerYear: p })),
    [dataset, base, nUsed],
  );

  const colorIndex = new Map(dataset.tools.map((tool, i) => [tool.id, i + 1]));
  const sorted = [...quotes].sort((a, b) => {
    if (sort === "name") return a.toolName.localeCompare(b.toolName, lang);
    if (a.totalEur === null) return 1;
    if (b.totalEur === null) return -1;
    return a.totalEur - b.totalEur;
  });

  const costCaption = t.caption(taxYears, base.timing);
  const fx = dataset.fxRates[0];
  const metaText = [t.meta(date(dataset.checkedAt), fx ? date(fx.date) : null), t.dataNote].filter(Boolean).join(" ");

  return (
    <section className="cc-root" aria-labelledby="cc-title" lang={lang}>
      <div className="cc-controls">
        {/* 1 · transactions */}
        <div className="cc-panel cc-panel-wide">
          <div className="cc-toggle" role="radiogroup" aria-label={t.modeLabel}>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "known"}
              className={mode === "known" ? "is-on" : ""}
              onClick={() => {
                if (mode === "estimate") setBoth(Math.max(1, estimate.total));
                setMode("known");
              }}
            >
              {t.modeKnown}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "estimate"}
              className={mode === "estimate" ? "is-on" : ""}
              onClick={() => {
                // keep the reader's number: start the estimate with it as trades unless it already matches
                if (mode !== "estimate" && clamp(estimate.total) !== n) setActivity({ ...EMPTY_ACTIVITY, trades: n });
                setMode("estimate");
              }}
            >
              {t.modeEstimate}
            </button>
          </div>

          {mode === "estimate" ? (
            <Estimator activity={activity} setActivity={setActivity} estimate={estimate} L={L} />
          ) : (
            <>
              <div className="cc-eyebrow">
                <label htmlFor="cc-n">{t.nLabel}</label>
                <Info text={t.countHint} align="left" />
              </div>
              <div className="cc-n-row">
                <input
                  id="cc-n"
                  className="cc-n-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  value={nText}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-invalid={tooHigh}
                  aria-describedby={tooHigh ? "cc-n-error" : undefined}
                  onChange={(e) => {
                    const d = digitsOnly(e.target.value);
                    setNText(d);
                    const v = Number(d);
                    setTooHigh(v > INPUT_MAX);
                    if (d && v >= 1 && v <= INPUT_MAX) setN(Math.round(v));
                  }}
                  onBlur={() => {
                    setNText(String(n));
                    setTooHigh(false);
                  }}
                  onKeyDown={(e) => {
                    if (reveal && e.key === "Enter") onCalculate();
                  }}
                />
                <input
                  aria-label={t.sliderLabel}
                  className="cc-slider"
                  type="range"
                  min={0}
                  max={SLIDER_STEPS}
                  value={Math.min(SLIDER_STEPS, toSlider(Math.max(X_MIN, n)))}
                  style={{ "--fill": `${(Math.min(SLIDER_STEPS, toSlider(Math.max(X_MIN, n))) / SLIDER_STEPS) * 100}%` } as CSSProperties}
                  onChange={(e) => setBoth(fromSlider(Number(e.target.value)))}
                />
              </div>
              {tooHigh && (
                <p id="cc-n-error" className="cc-error" role="alert">
                  {t.nTooHigh(num(INPUT_MAX))}
                </p>
              )}
              <div className="cc-nums" role="group" aria-label={t.presetsLabel}>
                {PRESETS.map((p) => (
                  <button key={p} type="button" className={`cc-num${p === n ? " is-on" : ""}`} onClick={() => setBoth(p)}>
                    {num(p)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 2 · tax years */}
        <div className="cc-panel">
          <div className="cc-eyebrow">
            <span id="cc-years-label">{t.yearsLabel}</span>
            <Info text={t.yearsHint} />
          </div>
          <div className="cc-nums cc-years" role="radiogroup" aria-labelledby="cc-years-label">
            {[1, 2, 3, 4, 5].map((k) => (
              <button key={k} type="button" role="radio" aria-checked={taxYears === k} className={`cc-num${taxYears === k ? " is-on" : ""}`} onClick={() => setTaxYears(k)}>
                {k}
              </button>
            ))}
          </div>
          {taxYears > 1 && (
            <div className="cc-toggle cc-toggle-small" role="radiogroup" aria-label={t.timingLabel}>
              <button type="button" role="radio" aria-checked={timing === "all_at_once"} className={timing === "all_at_once" ? "is-on" : ""} onClick={() => setTiming("all_at_once")}>
                {t.timingAllAtOnce}
              </button>
              <button type="button" role="radio" aria-checked={timing === "yearly"} className={timing === "yearly" ? "is-on" : ""} onClick={() => setTiming("yearly")}>
                {t.timingYearly}
              </button>
            </div>
          )}
          <div className="cc-eyebrow">
            <label htmlFor="cc-prior">{t.priorLabel}</label>
            <Info text={t.priorHint} />
          </div>
          <input
            id="cc-prior"
            className="cc-n-input cc-n-small"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="0"
            value={prior === 0 ? "" : String(prior)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setPrior(Math.min(1_000_000, Number(digitsOnly(e.target.value) || 0)))}
          />
        </div>

        {/* 3 · what do you need */}
        <fieldset className="cc-panel cc-needs">
          <legend className="cc-eyebrow">
            <span>{t.featuresLabel}</span>
            <Info text={t.featureNote} align="right" />
          </legend>
          <div className="cc-tiles">
            {SELECTABLE_FEATURES.map((f) => {
              const fromActivity = implied.includes(f);
              const on = fromActivity || required.includes(f);
              return (
                <label key={f} className={`cc-tile${on ? " is-on" : ""}${fromActivity ? " is-locked" : ""}`}>
                  <input
                    type="checkbox"
                    className="cc-visually-hidden"
                    checked={on}
                    disabled={fromActivity}
                    onChange={(e) => setRequired((r) => (e.target.checked ? [...r, f] : r.filter((x) => x !== f)))}
                  />
                  <span className="cc-tile-icon" aria-hidden="true">
                    <Svg d={FEATURE_ICON[f] ?? ICON.check} size={18} />
                  </span>
                  <span className="cc-tile-text">
                    {t.features[f]}
                    {fromActivity && <small>{t.fromActivity}</small>}
                  </span>
                  <span className="cc-tile-check" aria-hidden="true">
                    <Svg d={ICON.check} size={14} />
                  </span>
                </label>
              );
            })}
          </div>
          <label className="cc-switch">
            <input type="checkbox" role="switch" className="cc-visually-hidden" checked={strict} onChange={(e) => setStrict(e.target.checked)} />
            <span className="cc-switch-track" aria-hidden="true">
              <span className="cc-switch-thumb" />
            </span>
            <span>{t.strict}</span>
          </label>
        </fieldset>
      </div>

      {reveal && (
        <div className="cc-calc-row">
          <button type="button" className={`cc-calc-btn${busy ? " is-busy" : ""}`} onClick={onCalculate} aria-busy={busy}>
            {busy ? <span className="cc-spinner" aria-hidden="true" /> : <Svg d={ICON.calc} size={22} />}
            {busy ? t.calc.busy : calculated && runId > 0 ? t.calc.again : t.calc.button}
          </button>
        </div>
      )}

      {!calculated ? (
        <div className="cc-placeholder">
          <svg viewBox="0 0 420 160" aria-hidden="true">
            <path d="M10 140 H120 V110 H230 V80 H330 V40 H410" className="cc-ghost" />
            <path d="M10 125 H90 V100 H200 V95 H300 V60 H410" className="cc-ghost" />
            <path d="M10 150 H150 V130 H260 V70 H410" className="cc-ghost" />
          </svg>
          <p>{t.calc.placeholder}</p>
        </div>
      ) : (
        <div className={`cc-output${reveal ? " is-reveal" : ""}`} ref={outputRef} key={reveal ? runId : undefined}>
          <CostChart
            data={chartData}
            selectedN={Math.min(CHART_X_MAX, Math.max(X_MIN, nUsed))}
            selectedLabel={nUsed}
            onSelectN={(v) => {
              setMode("known");
              setBoth(v);
            }}
            costAt={(m) =>
              quoteAll(dataset, { ...base, transactionsPerYear: m }).map((q) => ({ toolId: q.toolId, name: q.toolName, cost: q.totalEur }))
            }
            costCaption={costCaption}
            L={L}
            animateKey={reveal ? runId : undefined}
            watermark={watermark}
            note={t.chartNote}
            height={chartHeight}
          />

          <div className="cc-results-head cc-rise" style={{ animationDelay: `${CARDS_AT - 200}ms` }}>
            <div className="cc-results-title">
              <h3 id="cc-title">{t.resultsTitle(num(nUsed), costCaption)}</h3>
              <span className="cc-pill">{t.checked(date(dataset.checkedAt))}</span>
              <Info text={metaText} />
            </div>
            <div className="cc-toggle cc-toggle-small" role="radiogroup" aria-label={t.sortLabel}>
              <button type="button" role="radio" aria-checked={sort === "price"} className={sort === "price" ? "is-on" : ""} onClick={() => setSort("price")}>
                {t.sortPrice}
              </button>
              <button type="button" role="radio" aria-checked={sort === "name"} className={sort === "name" ? "is-on" : ""} onClick={() => setSort("name")}>
                {t.sortName}
              </button>
            </div>
          </div>

          <ul className="cc-results">
            {sorted.map((q, idx) => (
              <ResultCard
                key={q.toolId}
                q={q}
                dataset={dataset}
                color={colorIndex.get(q.toolId)!}
                taxYears={taxYears}
                required={requiredAll}
                L={L}
                run={reveal ? runId : 0}
                delay={CARDS_AT + idx * CARDS_GAP}
                rating={ratings?.[q.toolId]}
                logo={logoUrl?.(q.toolId)}
              />
            ))}
          </ul>

          <details className="cc-matrix-table">
            <summary>{t.tableSummary}</summary>
            <div className="cc-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t.tableTool}</th>
                    {MATRIX_POINTS.map((p) => (
                      <th key={p} scope="col">
                        {num(p)}
                      </th>
                    ))}
                    <th scope="col">{t.you(num(nUsed))}</th>
                  </tr>
                </thead>
                <tbody>
                  {dataset.tools.map((tool, ti) => (
                    <tr key={tool.id}>
                      <th scope="row">{tool.name}</th>
                      {matrixRows.map((row, ri) => (
                        <td key={ri}>{row[ti].totalEur === null ? "–" : eur(row[ti].totalEur!)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </section>
  );
}

/** Logo from the host site, or a coloured initial when there is none or it fails to load. */
function ToolMark({ name, logo }: { name: string; logo?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="cc-mark" aria-hidden="true">
      {logo && !failed ? <img src={logo} alt="" width={36} height={36} onError={() => setFailed(true)} /> : name.slice(0, 1)}
    </span>
  );
}

function RatingRing({ value, L }: { value: number; L: Labels }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, value / 10));
  const label = L.fixed(value);
  return (
    <span className="cc-rating" role="img" aria-label={`${L.t.ratingLabel}: ${label} / 10`}>
      <span className="cc-rating-ring">
        <svg viewBox="0 0 38 38" width="38" height="38" aria-hidden="true">
          <circle cx="19" cy="19" r={r} className="cc-rating-track" />
          <circle cx="19" cy="19" r={r} className="cc-rating-bar" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 19 19)" />
        </svg>
        <b>{label}</b>
      </span>
      <small>{L.t.ratingShort}</small>
    </span>
  );
}

function ResultCard({
  q,
  dataset,
  color,
  taxYears,
  required,
  L,
  run,
  delay,
  rating,
  logo,
}: {
  q: ToolQuote;
  dataset: PriceDataset;
  color: number;
  taxYears: number;
  required: Feature[];
  L: Labels;
  run: number;
  delay: number;
  rating?: number;
  logo?: string;
}) {
  const { t, eur, date, tr } = L;
  const tool = dataset.tools.find((x) => x.id === q.toolId)!;
  // VAT and currency notes stay in the sources and the header tooltip, not on every card
  const list = L.badges(q).filter((b) => b.key !== "vat_unknown" && b.key !== "converted_currency");
  const style = { animationDelay: `${delay}ms`, "--c": `var(--series-${color})` } as CSSProperties;
  return (
    <li className={`cc-card cc-rise${q.status !== "ok" ? " is-off" : ""}`} style={style}>
      <div className="cc-card-head">
        <ToolMark name={q.toolName} logo={logo} />
        <div className="cc-card-title">
          <h4>{q.toolName}</h4>
          <p className="cc-card-plan" title={q.status === "ok" ? L.purchaseSummary(q) : L.reason(q)}>
            {q.status === "ok" ? L.purchaseSummary(q) : L.reason(q)}
          </p>
        </div>
        {rating !== undefined && <RatingRing value={rating} L={L} />}
      </div>

      <div className="cc-card-price">
        <span className="cc-card-amount">
          {q.totalEur === null ? "–" : <CountUp value={q.totalEur} format={eur} run={run} delay={delay} />}
        </span>
        {taxYears > 1 && q.totalEur !== null && <span className="cc-card-sub">{t.perYear(eur(q.totalEur / taxYears))}</span>}
      </div>

      {required.length > 0 && (
        <ul className="cc-chips" aria-label={t.featuresLabel}>
          {required.map((f) => {
            const state = featureState(tool, q, f);
            return (
              <li key={f} className={`cc-fs cc-fs-${state}`} title={t.featureState[state](t.features[f])}>
                <span aria-hidden="true">{FS_ICON[state]}</span>
                {t.features[f]}
                <span className="cc-visually-hidden">: {t.featureState[state]("").replace(/^:\s*/, "")}</span>
              </li>
            );
          })}
        </ul>
      )}

      {list.length > 0 && (
        <ul className="cc-badges">
          {list.map((b) => (
            <li key={b.key} className={`cc-badge cc-badge-${b.tone}`} title={b.text}>
              <span aria-hidden="true">{b.tone === "caution" ? "!" : "i"}</span>
              <em aria-hidden="true">{b.short}</em>
              <span className="cc-visually-hidden">{b.text}</span>
            </li>
          ))}
        </ul>
      )}

      <details className="cc-sources">
        <summary>{t.sources}</summary>
        {q.evidence.length > 0 && (
          <ul className="cc-evidence">
            {q.evidence.map((e, i) => (
              <li key={i}>
                <span className={`cc-status cc-status-${e.status}`}>{t.statuses[e.status]}</span>
                <span>
                  {tr(e.fact)}
                  {e.quote && <q>{e.quote}</q>}
                  {e.note && <em> {tr(e.note)}</em>}
                </span>
                <span className="cc-evidence-meta">
                  {e.url && (
                    <a href={e.url} target="_blank" rel="noopener noreferrer">
                      {t.source}
                    </a>
                  )}{" "}
                  · {date(e.checkedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {tool.notVerified.length > 0 && (
          <>
            <p className="cc-sub">{t.notVerified}</p>
            <ul className="cc-plain">
              {tool.notVerified.map((s) => (
                <li key={s}>{tr(s)}</li>
              ))}
            </ul>
          </>
        )}
        {tool.excluded.length > 0 && (
          <>
            <p className="cc-sub">{t.excluded}</p>
            <ul className="cc-plain">
              {tool.excluded.map((x) => (
                <li key={x.name}>
                  {tr(x.name)}: {tr(x.reason)}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="cc-sub">
          <a href={tool.pricingPageUrl} target="_blank" rel="noopener noreferrer">
            {t.pricingPage(tool.name)}
          </a>
        </p>
      </details>
    </li>
  );
}

type FeatureState = "yes" | "addon" | "unknown" | "no";
const FS_ICON: Record<FeatureState, string> = { yes: "✓", addon: "+", unknown: "?", no: "✕" };

/** Does the plan the reader would buy include the feature? Falls back to all paid plans when no plan fits. */
function featureState(tool: Tool, q: ToolQuote, f: Feature): FeatureState {
  const ids = new Set(q.purchases.map((p) => p.planId));
  const plans = ids.size > 0 ? tool.plans.filter((p) => ids.has(p.id)) : tool.plans.filter((p) => p.features.tax_report_download === true);
  const values = plans.map((p) => p.features[f]);
  const hasAddOn = tool.addOns.some((a) => a.provides.includes(f));
  if (values.some((v) => v === true)) return "yes";
  if (hasAddOn && values.some((v) => v === false)) return "addon";
  if (values.some((v) => v == null)) return "unknown";
  return hasAddOn ? "addon" : "no";
}

type FrequencyKey = Extract<keyof Activity, `${string}Frequency`>;
type CountKey = Exclude<keyof Activity, FrequencyKey>;

/** A small dropdown in the calculator's own style (the native select menu can't be styled). */
function FreqPicker({ value, onChange, label, L }: { value: Frequency; onChange: (f: Frequency) => void; label: string; L: Labels }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    selectedRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="cc-pick" ref={ref}>
      <button
        type="button"
        className={`cc-pick-btn${open ? " is-open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${L.t.freq[value]}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{L.t.freq[value]}</span>
        <Svg d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" size={16} />
      </button>
      {open && (
        <div className="cc-pick-list" role="menu" aria-label={label}>
          {FREQUENCIES.map((f) => (
            <button
              key={f}
              ref={f === value ? selectedRef : undefined}
              type="button"
              role="menuitemradio"
              aria-checked={f === value}
              className={f === value ? "is-on" : ""}
              onClick={() => {
                onChange(f);
                setOpen(false);
              }}
            >
              {L.t.freq[f]}
              {f === value && <Svg d={ICON.check} size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Estimator({
  activity,
  setActivity,
  estimate,
  L,
}: {
  activity: Activity;
  setActivity: Dispatch<SetStateAction<Activity>>;
  estimate: Estimate;
  L: Labels;
}) {
  const { t, num } = L;
  const rows: { key: CountKey; label: string; frequency: FrequencyKey; frequencyLabel?: string }[] = [
    { key: "trades", label: t.est.trades, frequency: "tradesFrequency" },
    { key: "savingsPlans", label: t.est.savingsPlans, frequency: "savingsFrequency", frequencyLabel: t.est.runs },
    { key: "rewardCoins", label: t.est.rewardCoins, frequency: "rewardFrequency", frequencyLabel: t.est.payout },
    { key: "transfers", label: t.est.transfers, frequency: "transfersFrequency" },
    { key: "defiActions", label: t.est.defiActions, frequency: "defiFrequency" },
    { key: "nftTrades", label: t.est.nftTrades, frequency: "nftFrequency" },
    { key: "derivativeTrades", label: t.est.derivativeTrades, frequency: "derivativeFrequency" },
    { key: "otherIncome", label: t.est.otherIncome, frequency: "otherIncomeFrequency" },
  ];
  const shown = estimate.lines.filter((l) => l.transactions > 0);
  const top = shown.reduce<(typeof shown)[number] | null>((m, l) => (!m || l.transactions > m.transactions ? l : m), null);

  return (
    <div className="cc-est">
      <div className="cc-est-result" aria-live="polite">
        <div className="cc-est-total">
          {estimate.total > 0 ? t.est.result(num(estimate.total)) : t.est.empty}
          <Info text={`${t.est.example} ${t.est.note}`} align="left" />
        </div>
        {shown.length > 1 && top && <div className="cc-est-driver">{t.est.driver(t.lines[top.key], num(top.transactions), num(estimate.total))}</div>}
        {shown.length > 0 && (
          <ul className="cc-est-lines">
            {shown.map((l) => (
              <li key={l.key}>
                <span>{t.lines[l.key]}</span>
                <span className="cc-est-track" aria-hidden="true">
                  <span className="cc-est-bar" style={{ width: `${(l.transactions / estimate.total) * 100}%` }} />
                </span>
                <span className="cc-est-v">{num(l.transactions)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {rows.map((r) => (
        <div key={r.key} className="cc-est-row">
          <label htmlFor={`est-${r.key}`}>{r.label}</label>
          <input
            id={`est-${r.key}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="0"
            value={activity[r.key] === 0 ? "" : String(activity[r.key])}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const v = Number(digitsOnly(e.target.value) || 0);
              setActivity((a) => ({ ...a, [r.key]: v }));
            }}
          />
          <FreqPicker
            value={activity[r.frequency] ?? "yearly"}
            label={r.frequencyLabel ? `${r.label}: ${r.frequencyLabel}` : r.label}
            L={L}
            onChange={(frequency) => setActivity((a) => ({ ...a, [r.frequency]: frequency }))}
          />
        </div>
      ))}
    </div>
  );
}
