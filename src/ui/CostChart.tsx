import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { CHART_X_MAX, MATRIX_POINTS, X_MIN, type ChartData } from "./sampling";
import type { Labels } from "./i18n";

const HEIGHT = 380;
const MARGIN = { top: 34, right: 128, bottom: 52, left: 64 };
/** Below this width the direct labels go and the legend alone names the lines. */
const NARROW = 560;
const LABEL_GAP = 16;

export interface CostAt {
  toolId: string;
  name: string;
  cost: number | null;
}

interface Props {
  data: ChartData;
  selectedN: number;
  onSelectN: (n: number) => void;
  costAt: (n: number) => CostAt[];
  /** "tax year" or "3 tax years" etc., for the y axis title */
  costCaption: string;
  /** The reader's real number when it lies beyond the chart range. */
  selectedLabel?: number;
  L: Labels;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceStep(max: number) {
  const raw = max / 5;
  return [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => s >= raw) ?? 10000;
}

const clampN = (n: number) => Math.min(CHART_X_MAX, Math.max(X_MIN, Math.round(n)));

export function CostChart({ data, selectedN, onSelectN, costAt, costCaption, selectedLabel, L }: Props) {
  const { eur, num, t } = L;
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hoverN, setHoverN] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const narrow = width < NARROW;
  const M = narrow ? { ...MARGIN, left: 52, right: 16 } : MARGIN;

  const innerW = width - M.left - M.right;
  const innerH = HEIGHT - M.top - M.bottom;
  const lmin = Math.log10(X_MIN);
  const lmax = Math.log10(CHART_X_MAX);
  const x = (v: number) => M.left + ((Math.log10(v) - lmin) / (lmax - lmin)) * innerW;
  const xInv = (px: number) => Math.pow(10, lmin + ((px - M.left) / innerW) * (lmax - lmin));

  const { yMax, step } = useMemo(() => {
    const max = Math.max(1, ...data.series.flatMap((s) => s.ys.filter((v): v is number => v !== null)));
    const step = niceStep(max);
    return { yMax: Math.ceil(max / step) * step, step };
  }, [data]);
  const y = (v: number) => M.top + innerH - (v / yMax) * innerH;

  const paths = useMemo(
    () =>
      data.series.map((s) => {
        let d = "";
        let open = false;
        let last = -1;
        s.ys.forEach((v, i) => {
          const px = x(data.xs[i]).toFixed(1);
          if (v === null) {
            if (open) d += ` H${px}`;
            open = false;
            return;
          }
          const py = y(v).toFixed(1);
          d += open ? ` H${px} V${py}` : ` M${px},${py}`;
          open = true;
          last = i;
        });
        if (open) d += ` H${x(data.xs[data.xs.length - 1]).toFixed(1)}`;
        const endsEarly = last >= 0 && last < s.ys.length - 1;
        return {
          ...s,
          d,
          lastValue: last >= 0 ? s.ys[last] : null,
          end: endsEarly ? { px: x(data.xs[last + 1]), py: y(s.ys[last]!), atN: data.xs[last] } : null,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, width, yMax],
  );

  // Direct labels in the right gutter, pushed apart so they never overlap.
  const labels = useMemo(() => {
    const items = paths
      .map((p, i) => ({ i, name: p.name, toolId: p.toolId, want: p.lastValue === null ? null : y(p.lastValue), end: p.end }))
      .filter((l) => l.want !== null)
      .sort((a, b) => a.want! - b.want!);
    let prev = -Infinity;
    const placed = items.map((l) => {
      const at = Math.max(l.want!, prev + LABEL_GAP);
      prev = at;
      return { ...l, at };
    });
    const overflow = prev - (M.top + innerH);
    if (overflow > 0) for (const l of placed) l.at -= overflow;
    return placed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paths]);

  const yTicks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);
  const xTicks = narrow ? [10, 100, 1_000, 10_000] : [10, 100, 1_000, 10_000, CHART_X_MAX];
  const shownN = hoverN ?? null;
  const readout = shownN !== null ? costAt(shownN) : null;

  const nFromEvent = (e: MouseEvent<SVGRectElement>) => {
    const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    return clampN(xInv(e.clientX - rect.left));
  };

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const cur = hoverN ?? selectedN;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const factor = e.shiftKey ? 1.25 : 1.05;
      setHoverN(clampN(e.key === "ArrowRight" ? Math.max(cur + 1, cur * factor) : Math.min(cur - 1, cur / factor)));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectN(cur);
    } else if (e.key === "Escape") {
      setHoverN(null);
    }
  };

  const youText = t.you(num(selectedLabel ?? selectedN));
  const pillW = Math.max(64, youText.length * 7 + 20);
  const tooltipLeft = shownN !== null ? x(shownN) + 14 : 0;
  const flip = tooltipLeft + 230 > width;

  return (
    <div className="cc-chart" ref={wrapRef}>
      <div className="cc-legend" role="list" aria-label={t.legendLabel}>
        {data.series.map((s, i) => (
          <button
            key={s.toolId}
            type="button"
            role="listitem"
            className={`cc-legend-item${highlight && highlight !== s.toolId ? " is-dim" : ""}`}
            onMouseEnter={() => setHighlight(s.toolId)}
            onMouseLeave={() => setHighlight(null)}
            onFocus={() => setHighlight(s.toolId)}
            onBlur={() => setHighlight(null)}
          >
            <span className="cc-key" style={{ background: `var(--series-${i + 1})` }} />
            {s.name}
          </button>
        ))}
        <span className="cc-legend-item cc-legend-static">
          <span className="cc-key cc-key-dashed" />
          {t.matrixPoints}
        </span>
      </div>

      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={t.chartAria(num(X_MIN), num(CHART_X_MAX))}
        tabIndex={0}
        onKeyDown={onKey}
        onFocus={() => setHoverN(selectedN)}
        onBlur={() => setHoverN(null)}
      >
        {/* grid and y axis */}
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={M.left + innerW} y1={y(t)} y2={y(t)} className={t === 0 ? "cc-baseline" : "cc-grid"} />
            <text x={M.left - 8} y={y(t)} className="cc-tick" textAnchor="end" dominantBaseline="middle">
              {eur(t, 0)}
            </text>
          </g>
        ))}
        <text x={M.left} y={14} className="cc-axis-title">
          {t.yTitle(costCaption)}
        </text>

        {/* x axis */}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={M.top + innerH + 20} className="cc-tick" textAnchor="middle">
            {num(t)}
          </text>
        ))}
        <text x={M.left + innerW / 2} y={HEIGHT - 8} className="cc-axis-title" textAnchor="middle">
          {t.xTitle}
        </text>

        {/* today's matrix points */}
        {MATRIX_POINTS.map((p) => (
          <g key={p}>
            <line x1={x(p)} x2={x(p)} y1={M.top} y2={M.top + innerH} className="cc-matrix" />
            <text x={x(p)} y={M.top - 6} className="cc-matrix-label" textAnchor="middle">
              {t.matrix}
            </text>
          </g>
        ))}

        {/* series: surface ring first, then the 2px line */}
        {paths.map((p, i) => {
          const dim = highlight !== null && highlight !== p.toolId;
          return (
            <g key={p.toolId} className={`cc-series${dim ? " is-dim" : ""}`}>
              <path d={p.d} className="cc-ring" />
              <path d={p.d} className="cc-line" style={{ stroke: `var(--series-${i + 1})` }} />
              {p.end && (
                <g>
                  <circle cx={p.end.px} cy={p.end.py} r={4.5} className="cc-end" style={{ stroke: `var(--series-${i + 1})` }} />
                  <title>{t.endsAt(p.name, num(p.end.atN))}</title>
                </g>
              )}
            </g>
          );
        })}

        {/* direct labels (text in ink, key in series color) */}
        {!narrow && labels.map((l) => {
          const dim = highlight !== null && highlight !== l.toolId;
          return (
            <g key={l.toolId} className={dim ? "is-dim" : undefined}>
              <line x1={M.left + innerW + 6} x2={M.left + innerW + 18} y1={l.at} y2={l.at} strokeWidth={2} style={{ stroke: `var(--series-${l.i + 1})` }} />
              <text x={M.left + innerW + 22} y={l.at} className="cc-direct" dominantBaseline="middle">
                {l.name}
                {l.end ? t.ends : ""}
              </text>
            </g>
          );
        })}

        {/* the reader's own number */}
        <line x1={x(selectedN)} x2={x(selectedN)} y1={M.top} y2={M.top + innerH} className="cc-selected" />
        <g transform={`translate(${x(selectedN)}, ${M.top + innerH - 10})`}>
          <rect x={-pillW / 2} y={-11} width={pillW} height={20} rx={10} className="cc-selected-pill" />
          <text textAnchor="middle" dominantBaseline="middle" className="cc-selected-text">
            {youText}
          </text>
        </g>

        {/* hover layer */}
        {shownN !== null && readout && (
          <g pointerEvents="none">
            <line x1={x(shownN)} x2={x(shownN)} y1={M.top} y2={M.top + innerH} className="cc-crosshair" />
            {readout.map((r, i) =>
              r.cost === null ? null : (
                <circle key={r.toolId} cx={x(shownN)} cy={y(r.cost)} r={4} className="cc-dot" style={{ fill: `var(--series-${i + 1})` }} />
              ),
            )}
          </g>
        )}
        <rect
          x={M.left}
          y={M.top}
          width={innerW}
          height={innerH}
          fill="transparent"
          style={{ cursor: "crosshair" }}
          onPointerMove={(e) => setHoverN(nFromEvent(e))}
          onPointerLeave={() => setHoverN(null)}
          onClick={(e) => onSelectN(nFromEvent(e))}
        />
      </svg>

      {shownN !== null && readout && (
        <div
          className="cc-tooltip"
          style={{ left: flip ? undefined : tooltipLeft, right: flip ? width - x(shownN) + 14 : undefined, top: M.top + 8 }}
          role="status"
        >
          <div className="cc-tooltip-title">{t.tooltipTitle(num(shownN))}</div>
          {readout.map((r, i) => (
            <div key={r.toolId} className="cc-tooltip-row">
              <span className="cc-tooltip-key" style={{ background: `var(--series-${i + 1})` }} />
              <strong>{r.cost === null ? t.notPossible : eur(r.cost)}</strong>
              <span className="cc-tooltip-name">{r.name}</span>
            </div>
          ))}
          <div className="cc-tooltip-hint">{t.clickHint}</div>
        </div>
      )}
    </div>
  );
}
