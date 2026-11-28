import { useMemo } from "react";
import { estimateTransactions } from "../pricing/estimate";
import type { PriceDataset } from "../pricing/model";
import { PROFILES } from "../pricing/profiles";
import { currentCostScore, proposedCostScore, stability } from "../pricing/scoring";
import type { Labels } from "./i18n";
import "./cost-calculator.css";

const MAX = 12;
const ROW = 38;
const LEFT = 120;
const RIGHT = 24;
const TOP = 26;
const VIEW_W = 640;

/** Today's cost points next to the proposed profile-based points, with the evidence for the change. */
export function ScoringComparison({ dataset, L }: { dataset: PriceDataset; L: Labels }) {
  const { t, eur, num, fixed } = L;
  const sc = t.sc;

  const data = useMemo(() => {
    const today = currentCostScore(dataset);
    const proposal = proposedCostScore(dataset);
    const rank = (list: { total: number }[]) => list.map((s) => 1 + list.filter((o) => o.total > s.total + 1e-9).length);
    return {
      today,
      proposal,
      rankToday: rank(today),
      rankProposal: rank(proposal),
      at1000: currentCostScore(dataset, [1000]),
      at1001: currentCostScore(dataset, [1001]),
      stab: stability(dataset),
    };
  }, [dataset]);

  const rows = dataset.tools
    .map((tool, i) => ({ tool, i, today: data.today[i].total, proposal: data.proposal[i].total }))
    .sort((a, b) => b.proposal - a.proposal);

  const plotW = VIEW_W - LEFT - RIGHT;
  const x = (v: number) => LEFT + (v / MAX) * plotW;
  const height = TOP + rows.length * ROW + 24;

  return (
    <section className="cc-root sc-root" aria-labelledby="sc-title">
      <h2 id="sc-title" className="sc-title">
        {sc.title}
      </h2>
      <p className="sc-intro">{sc.intro}</p>

      <div className="sc-rules">
        <div className="sc-rule">
          <h3>{sc.todayTitle}</h3>
          <p>{sc.todayRule}</p>
        </div>
        <div className="sc-rule sc-rule-new">
          <h3>{sc.proposalTitle}</h3>
          <p>{sc.proposalRule}</p>
          <code className="sc-formula">{sc.formula}</code>
        </div>
      </div>

      <div className="sc-legend" aria-hidden="true">
        <span>
          <span className="sc-dot sc-dot-today" />
          {sc.colToday}
        </span>
        <span>
          <span className="sc-dot sc-dot-proposal" />
          {sc.colProposal}
        </span>
        <span className="sc-legend-scale">{sc.outOf}</span>
      </div>
      <div className="sc-chart">
        <svg viewBox={`0 0 ${VIEW_W} ${height}`} role="img" aria-label={sc.chartAria}>
          {[0, 3, 6, 9, 12].map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={TOP - 8} y2={height - 22} className={v === 0 ? "cc-baseline" : "cc-grid"} />
              <text x={x(v)} y={height - 6} textAnchor="middle" className="cc-tick">
                {num(v)}
              </text>
            </g>
          ))}
          {rows.map((r, idx) => {
            const y = TOP + idx * ROW + ROW / 2 - 6;
            return (
              <g key={r.tool.id}>
                <text x={LEFT - 12} y={y} textAnchor="end" dominantBaseline="middle" className="cc-direct">
                  {r.tool.name}
                </text>
                <line x1={x(r.today)} x2={x(r.proposal)} y1={y} y2={y} className="sc-connector" />
                <circle cx={x(r.today)} cy={y} r={6} className="sc-today" />
                <circle cx={x(r.proposal)} cy={y} r={6} className="sc-proposal" />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="cc-table-wrap">
        <table className="sc-table">
          <thead>
            <tr>
              <th scope="col">{sc.colTool}</th>
              <th scope="col">{sc.colToday}</th>
              <th scope="col">{sc.colProposal}</th>
              <th scope="col">{sc.colChange}</th>
              <th scope="col">{sc.colRank}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const d = r.proposal - r.today;
              return (
                <tr key={r.tool.id}>
                  <th scope="row">{r.tool.name}</th>
                  <td>{fixed(r.today)}</td>
                  <td>
                    <strong>{fixed(r.proposal)}</strong>
                  </td>
                  <td>
                    {d >= 0 ? "+" : "−"}
                    {fixed(Math.abs(d))}
                  </td>
                  <td>
                    {data.rankToday[r.i]} → {data.rankProposal[r.i]}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sc-cliff">
        <h3>{sc.cliffTitle}</h3>
        <p>{sc.cliffText}</p>
        <div className="cc-table-wrap">
          <table className="sc-table">
            <thead>
              <tr>
                <th scope="col">{sc.colTool}</th>
                <th scope="col">
                  {sc.colPrice} · {num(1000)}
                </th>
                <th scope="col">
                  {sc.colPoints} · {num(1000)}
                </th>
                <th scope="col">
                  {sc.colPrice} · {num(1001)}
                </th>
                <th scope="col">
                  {sc.colPoints} · {num(1001)}
                </th>
              </tr>
            </thead>
            <tbody>
              {dataset.tools.map((tool, i) => {
                const a = data.at1000[i].levels[0];
                const b = data.at1001[i].levels[0];
                return (
                  <tr key={tool.id}>
                    <th scope="row">{tool.name}</th>
                    <td>{a.priceEur === null ? sc.notPossible : eur(a.priceEur)}</td>
                    <td>{fixed(a.points)}</td>
                    <td>{b.priceEur === null ? sc.notPossible : eur(b.priceEur)}</td>
                    <td>
                      <strong>{fixed(b.points)}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="sc-stat">{sc.stability(fixed(data.stab.current), fixed(data.stab.proposed))}</p>
      </div>

      <details className="cc-matrix-table">
        <summary>{sc.profilesTitle}</summary>
        <div className="cc-table-wrap">
          <table className="sc-table">
            <thead>
              <tr>
                <th scope="col">{sc.colProfile}</th>
                <th scope="col" className="sc-left">
                  {sc.colActivity}
                </th>
                <th scope="col">{sc.colTx}</th>
                <th scope="col">{sc.colWeight}</th>
              </tr>
            </thead>
            <tbody>
              {PROFILES.map((p) => (
                <tr key={p.id}>
                  <th scope="row">{sc.profiles[p.id].name}</th>
                  <td className="sc-left">{sc.profiles[p.id].activity}</td>
                  <td>{num(estimateTransactions(p.activity).total)}</td>
                  <td>{L.lang === "de" ? `${num(Math.round(p.weight * 100))} %` : `${num(Math.round(p.weight * 100))}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="sc-note">{sc.footnote}</p>
    </section>
  );
}
