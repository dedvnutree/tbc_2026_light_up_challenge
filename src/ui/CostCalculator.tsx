import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { quoteAll, type Scenario, type ToolQuote } from "../pricing/calculate";
import { estimateTransactions, EXAMPLE_ACTIVITY, FREQUENCIES, type Activity, type Estimate, type Frequency } from "../pricing/estimate";
import type { Feature, PriceDataset, Tool } from "../pricing/model";
import { CostChart } from "./CostChart";
import { makeLabels, SELECTABLE_FEATURES, type Labels, type Lang } from "./i18n";
import { buildChartData, CHART_X_MAX, MATRIX_POINTS, X_MAX, X_MIN } from "./sampling";
import "./cost-calculator.css";

const PRESETS = [50, 300, 800, 3_000, 5_000];
const SLIDER_STEPS = 1000;
const toSlider = (n: number) => Math.round((Math.log10(n / X_MIN) / Math.log10(X_MAX / X_MIN)) * SLIDER_STEPS);
const fromSlider = (v: number) => Math.round(X_MIN * Math.pow(X_MAX / X_MIN, v / SLIDER_STEPS));
const clamp = (n: number) => Math.min(X_MAX, Math.max(1, Math.round(n)));

interface Props {
  dataset: PriceDataset;
  /** "de" for the LIGHT UP website; "en" for readers who don't speak German. */
  lang?: Lang;
  initialTransactions?: number;
}

export function CostCalculator({ dataset, lang = "de", initialTransactions = 800 }: Props) {
  const L = useMemo(() => makeLabels(lang), [lang]);
  const { t, num, date, eur } = L;

  const [n, setN] = useState(initialTransactions);
  const [nText, setNText] = useState(String(initialTransactions));
  const [taxYears, setTaxYears] = useState(1);
  const [prior, setPrior] = useState(0);
  const [timing, setTiming] = useState<Scenario["timing"]>("all_at_once");
  const [required, setRequired] = useState<Feature[]>([]);
  const [strict, setStrict] = useState(false);
  const [sort, setSort] = useState<"price" | "name">("price");
  const [mode, setMode] = useState<"known" | "estimate">("known");
  const [activity, setActivity] = useState<Activity>(EXAMPLE_ACTIVITY);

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

  return (
    <section className="cc-root" aria-labelledby="cc-title" lang={lang}>
      <div className="cc-controls">
        <div className="cc-field cc-field-wide">
          <div className="cc-segmented cc-mode" role="radiogroup" aria-label={t.modeLabel}>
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
            <button type="button" role="radio" aria-checked={mode === "estimate"} className={mode === "estimate" ? "is-on" : ""} onClick={() => setMode("estimate")}>
              {t.modeEstimate}
            </button>
          </div>
          {mode === "estimate" ? (
            <Estimator activity={activity} setActivity={setActivity} estimate={estimate} L={L} />
          ) : (
          <>
          <label htmlFor="cc-n" className="cc-label">
            {t.nLabel}
          </label>
          <div className="cc-n-row">
            <input
              id="cc-n"
              className="cc-n-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={X_MAX}
              value={nText}
              onChange={(e) => {
                setNText(e.target.value);
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 1) setN(clamp(v));
              }}
              onBlur={() => setNText(String(n))}
            />
            <input
              aria-label={t.sliderLabel}
              className="cc-slider"
              type="range"
              min={0}
              max={SLIDER_STEPS}
              value={toSlider(Math.max(X_MIN, n))}
              onChange={(e) => setBoth(fromSlider(Number(e.target.value)))}
            />
          </div>
          <div className="cc-presets" role="group" aria-label={t.presetsLabel}>
            {PRESETS.map((p) => (
              <button key={p} type="button" className={`cc-chip${p === n ? " is-on" : ""}`} onClick={() => setBoth(p)}>
                {num(p)}
              </button>
            ))}
          </div>
          <p className="cc-hint">{t.countHint}</p>
          </>
          )}
        </div>

        <div className="cc-field">
          <span className="cc-label" id="cc-years-label">
            {t.yearsLabel}
          </span>
          <div className="cc-segmented" role="radiogroup" aria-labelledby="cc-years-label">
            {[1, 2, 3, 4, 5].map((k) => (
              <button key={k} type="button" role="radio" aria-checked={taxYears === k} className={taxYears === k ? "is-on" : ""} onClick={() => setTaxYears(k)}>
                {k}
              </button>
            ))}
          </div>
          <p className="cc-hint">{t.yearsHint}</p>
          {taxYears > 1 && (
            <div className="cc-radio-list" role="radiogroup" aria-label={t.timingLabel}>
              <label>
                <input type="radio" name="cc-timing" checked={timing === "all_at_once"} onChange={() => setTiming("all_at_once")} />
                {t.timingAllAtOnce}
              </label>
              <label>
                <input type="radio" name="cc-timing" checked={timing === "yearly"} onChange={() => setTiming("yearly")} />
                {t.timingYearly}
              </label>
            </div>
          )}
          <label htmlFor="cc-prior" className="cc-label">
            {t.priorLabel}
          </label>
          <input
            id="cc-prior"
            className="cc-n-input"
            type="number"
            inputMode="numeric"
            min={0}
            max={1_000_000}
            value={prior}
            onChange={(e) => setPrior(Math.max(0, Math.min(1_000_000, Math.round(Number(e.target.value) || 0))))}
          />
          <p className="cc-hint">{t.priorHint}</p>
        </div>

        <fieldset className="cc-field cc-features">
          <legend className="cc-label">{t.featuresLabel}</legend>
          {SELECTABLE_FEATURES.map((f) => {
            const fromActivity = implied.includes(f);
            return (
              <label key={f}>
                <input
                  type="checkbox"
                  checked={fromActivity || required.includes(f)}
                  disabled={fromActivity}
                  onChange={(e) => setRequired((r) => (e.target.checked ? [...r, f] : r.filter((x) => x !== f)))}
                />
                {t.features[f]}
                {fromActivity && <span className="cc-implied"> ({t.fromActivity})</span>}
              </label>
            );
          })}
          <label className="cc-strict">
            <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} />
            {t.strict}
          </label>
          <p className="cc-feature-note">{t.featureNote}</p>
        </fieldset>
      </div>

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
      />
      <p className="cc-chart-note">{t.chartNote}</p>

      <div className="cc-results-head">
        <h3 id="cc-title">{t.resultsTitle(num(nUsed), costCaption)}</h3>
        <div className="cc-sort" role="radiogroup" aria-label={t.sortLabel}>
          <button type="button" role="radio" aria-checked={sort === "price"} className={sort === "price" ? "is-on" : ""} onClick={() => setSort("price")}>
            {t.sortPrice}
          </button>
          <button type="button" role="radio" aria-checked={sort === "name"} className={sort === "name" ? "is-on" : ""} onClick={() => setSort("name")}>
            {t.sortName}
          </button>
        </div>
      </div>
      <p className="cc-meta">
        {t.meta(date(dataset.checkedAt), fx ? date(fx.date) : null)}
        {t.dataNote && (
          <>
            <br />
            {t.dataNote}
          </>
        )}
      </p>

      <ul className="cc-results">
        {sorted.map((q) => (
          <ResultItem key={q.toolId} q={q} dataset={dataset} color={colorIndex.get(q.toolId)!} taxYears={taxYears} required={requiredAll} L={L} />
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
    </section>
  );
}

function ResultItem({
  q,
  dataset,
  color,
  taxYears,
  required,
  L,
}: {
  q: ToolQuote;
  dataset: PriceDataset;
  color: number;
  taxYears: number;
  required: Feature[];
  L: Labels;
}) {
  const { t, eur, date, tr } = L;
  const tool = dataset.tools.find((x) => x.id === q.toolId)!;
  const list = L.badges(q);
  return (
    <li className={`cc-result${q.status !== "ok" ? " is-off" : ""}`}>
      <div className="cc-result-head">
        <span className="cc-key cc-key-tall" style={{ background: `var(--series-${color})` }} aria-hidden="true" />
        <h4>{q.toolName}</h4>
        <div className="cc-price">{q.totalEur === null ? "–" : eur(q.totalEur)}</div>
      </div>
      {q.status === "ok" ? (
        <p className="cc-buy">
          {L.purchaseSummary(q)}
          {taxYears > 1 && q.totalEur !== null && <span className="cc-per-year"> · {t.perYear(eur(q.totalEur / taxYears))}</span>}
        </p>
      ) : (
        <p className="cc-buy">{L.reason(q)}</p>
      )}
      {list.length > 0 && (
        <ul className="cc-badges">
          {list.map((b) => (
            <li key={b.key} className={`cc-badge cc-badge-${b.tone}`}>
              <span aria-hidden="true">{b.tone === "caution" ? "!" : "i"}</span>
              {b.text}
            </li>
          ))}
        </ul>
      )}
      {required.length > 0 && (
        <ul className="cc-feature-states" aria-label={t.featuresLabel}>
          {required.map((f) => {
            const state = featureState(tool, q, f);
            return (
              <li key={f} className={`cc-fs cc-fs-${state}`}>
                <span aria-hidden="true">{FS_ICON[state]}</span>
                {t.featureState[state](t.features[f])}
              </li>
            );
          })}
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

type CountKey = Exclude<keyof Activity, "savingsFrequency" | "rewardFrequency">;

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
  const rows: { key: CountKey; label: string; freq?: "savingsFrequency" | "rewardFrequency"; freqLabel?: string }[] = [
    { key: "trades", label: t.est.trades },
    { key: "savingsPlans", label: t.est.savingsPlans, freq: "savingsFrequency", freqLabel: t.est.runs },
    { key: "rewardCoins", label: t.est.rewardCoins, freq: "rewardFrequency", freqLabel: t.est.payout },
    { key: "transfers", label: t.est.transfers },
    { key: "defiActions", label: t.est.defiActions },
    { key: "nftTrades", label: t.est.nftTrades },
    { key: "derivativeTrades", label: t.est.derivativeTrades },
    { key: "otherIncome", label: t.est.otherIncome },
  ];
  const shown = estimate.lines.filter((l) => l.transactions > 0);
  const top = shown.reduce<(typeof shown)[number] | null>((m, l) => (!m || l.transactions > m.transactions ? l : m), null);

  return (
    <div className="cc-est">
      <div className="cc-est-result" aria-live="polite">
        <div className="cc-est-total">{estimate.total > 0 ? t.est.result(num(estimate.total)) : t.est.empty}</div>
        {shown.length > 1 && top && (
          <div className="cc-est-driver">{t.est.driver(t.lines[top.key], num(top.transactions), num(estimate.total))}</div>
        )}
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
      <p className="cc-hint">{t.est.example}</p>
      {rows.map((r) => (
        <div key={r.key} className="cc-est-row">
          <label htmlFor={`est-${r.key}`}>{r.label}</label>
          <input
            id={`est-${r.key}`}
            type="number"
            inputMode="numeric"
            min={0}
            value={activity[r.key]}
            onChange={(e) => {
              const v = Number(e.target.value);
              setActivity((a) => ({ ...a, [r.key]: Number.isFinite(v) && v > 0 ? v : 0 }));
            }}
          />
          {r.freq ? (
            <select
              aria-label={`${r.label}: ${r.freqLabel}`}
              value={activity[r.freq]}
              onChange={(e) => {
                const v = e.target.value as Frequency;
                const key = r.freq!;
                setActivity((a) => ({ ...a, [key]: v }));
              }}
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {t.freq[f]}
                </option>
              ))}
            </select>
          ) : (
            <span />
          )}
        </div>
      ))}
      <p className="cc-hint">{t.est.note}</p>
    </div>
  );
}
