import { useMemo, useState } from "react";
import { quoteAll, type Scenario, type ToolQuote } from "../pricing/calculate";
import type { Feature, PriceDataset } from "../pricing/model";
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
  const [timing, setTiming] = useState<Scenario["timing"]>("all_at_once");
  const [required, setRequired] = useState<Feature[]>([]);
  const [strict, setStrict] = useState(false);
  const [sort, setSort] = useState<"price" | "name">("price");

  const setBoth = (value: number) => {
    const c = clamp(value);
    setN(c);
    setNText(String(c));
  };

  const base: Omit<Scenario, "transactionsPerYear"> = useMemo(
    () => ({
      taxYears,
      timing: taxYears > 1 ? timing : "all_at_once",
      required,
      unverifiedFeatures: strict ? "exclude" : "allow",
    }),
    [taxYears, timing, required, strict],
  );

  const quotes = useMemo(() => quoteAll(dataset, { ...base, transactionsPerYear: n }), [dataset, base, n]);
  const chartData = useMemo(() => buildChartData(dataset, base), [dataset, base]);
  const matrixRows = useMemo(
    () => [...MATRIX_POINTS, n].map((p) => quoteAll(dataset, { ...base, transactionsPerYear: p })),
    [dataset, base, n],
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
        </div>

        <fieldset className="cc-field cc-features">
          <legend className="cc-label">{t.featuresLabel}</legend>
          {SELECTABLE_FEATURES.map((f) => (
            <label key={f}>
              <input
                type="checkbox"
                checked={required.includes(f)}
                onChange={(e) => setRequired((r) => (e.target.checked ? [...r, f] : r.filter((x) => x !== f)))}
              />
              {t.features[f]}
            </label>
          ))}
          <label className="cc-strict">
            <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} />
            {t.strict}
          </label>
        </fieldset>
      </div>

      <CostChart
        data={chartData}
        selectedN={Math.min(CHART_X_MAX, Math.max(X_MIN, n))}
        selectedLabel={n}
        onSelectN={setBoth}
        costAt={(m) =>
          quoteAll(dataset, { ...base, transactionsPerYear: m }).map((q) => ({ toolId: q.toolId, name: q.toolName, cost: q.totalEur }))
        }
        costCaption={costCaption}
        L={L}
      />
      <p className="cc-chart-note">{t.chartNote}</p>

      <div className="cc-results-head">
        <h3 id="cc-title">{t.resultsTitle(num(n), costCaption)}</h3>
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
          <ResultItem key={q.toolId} q={q} dataset={dataset} color={colorIndex.get(q.toolId)!} taxYears={taxYears} L={L} />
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
                <th scope="col">{t.you(num(n))}</th>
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

function ResultItem({ q, dataset, color, taxYears, L }: { q: ToolQuote; dataset: PriceDataset; color: number; taxYears: number; L: Labels }) {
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
