import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { CHART_X_MAX, MATRIX_POINTS, X_MIN, type ChartData } from "./sampling";
import type { Labels } from "./i18n";
import { Info } from "./Info";

const DEFAULT_HEIGHT = 320;
const MARGIN = { top: 34, right: 128, bottom: 30, left: 64 };
/** Below this width the direct labels go and the legend alone names the lines. */
const NARROW = 560;
const LABEL_GAP = 16;

/** Reveal animation: grid fades in, matrix lines drop, tool lines draw left to right one after another. */
const ANIM = { gridFade: 350, matrixStart: 120, matrixDraw: 600, start: 300, stagger: 170, draw: 1500, settle: 450 };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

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
  /** Changing this number (> 0) replays the reveal animation. */
  animateKey?: number;
  /** Faint text behind the plot, e.g. the host site's name. */
  watermark?: string;
  /** Explanation shown behind an "i" in the legend. */
  note?: string;
  /** Height of the drawing in px. */
  height?: number;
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

export function CostChart({ data, selectedN, onSelectN, costAt, costCaption, selectedLabel, L, animateKey, watermark, note, height = DEFAULT_HEIGHT }: Props) {
  const HEIGHT = height;
  const { eur, num, t } = L;
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hoverN, setHoverN] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  // milliseconds since the reveal started; null = no animation running
  // start in the animated state on the very first frame, so nothing flashes before the reveal
  const [elapsed, setElapsed] = useState<number | null>(() => (animateKey && !reducedMotion() ? 0 : null));
  useEffect(() => {
    if (!animateKey || reducedMotion()) {
      setElapsed(null);
      return;
    }
    const total = ANIM.start + ANIM.stagger * Math.max(0, data.series.length - 1) + ANIM.draw + ANIM.settle;
    const t0 = performance.now();
    let raf = 0;
    setElapsed(0);
    const tick = (now: number) => {
      const e = now - t0;
      if (e >= total) {
        setElapsed(null);
        return;
      }
      setElapsed(e);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animateKey]);
  const animating = elapsed !== null;
  const progress = (i: number) => (elapsed === null ? 1 : easeInOut(clamp01((elapsed - ANIM.start - i * ANIM.stagger) / ANIM.draw)));
  const gridOpacity = elapsed === null ? 1 : clamp01(elapsed / ANIM.gridFade);
  const matrixP = elapsed === null ? 1 : easeInOut(clamp01((elapsed - ANIM.matrixStart) / ANIM.matrixDraw));
  const allDrawn = elapsed === null || progress(data.series.length - 1) >= 1;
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
        const base = (M.top + innerH).toFixed(1);
        let d = "";
        let area = "";
        let segStart = "";
        let open = false;
        let last = -1;
        s.ys.forEach((v, i) => {
          const px = x(data.xs[i]).toFixed(1);
          if (v === null) {
            if (open) {
              d += ` H${px}`;
              area += ` H${px} V${base} H${segStart} Z`;
            }
            open = false;
            return;
          }
          const py = y(v).toFixed(1);
          if (open) {
            d += ` H${px} V${py}`;
            area += ` H${px} V${py}`;
          } else {
            d += ` M${px},${py}`;
            area += ` M${px},${py}`;
            segStart = px;
          }
          open = true;
          last = i;
        });
        if (open) {
          const endX = x(data.xs[data.xs.length - 1]).toFixed(1);
          d += ` H${endX}`;
          area += ` H${endX} V${base} H${segStart} Z`;
        }
        const endsEarly = last >= 0 && last < s.ys.length - 1;
        return {
          ...s,
          d,
          area,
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
  const shownN = animating ? null : (hoverN ?? null);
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

  /** Cost of series s at pixel px (step function: last sampled value at or before px). */
  const valueAt = (ys: (number | null)[], px: number) => {
    const v = xInv(px);
    let lo = 0;
    let hi = data.xs.length - 1;
    if (v < data.xs[0]) return null;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (data.xs[mid] <= v) lo = mid;
      else hi = mid - 1;
    }
    return ys[lo];
  };

  const youText = t.you(num(selectedLabel ?? selectedN));
  const pillW = Math.max(72, youText.length * 7.4 + 26);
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
            style={animating ? { opacity: progress(i) > 0 ? 1 : 0.3 } : undefined}
            className={`cc-legend-item cc-fade${highlight && highlight !== s.toolId ? " is-dim" : ""}`}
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
        {note && <Info text={note} align="right" />}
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
        <defs>
          {paths.map((p, i) => (
            <clipPath key={p.toolId} id={`cc-clip-${uid}-${i}`}>
              <rect x={M.left - 6} y={0} width={Math.max(0, (innerW + 12) * progress(i))} height={HEIGHT} />
            </clipPath>
          ))}
          <filter id={`cc-glow-${uid}`} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
          <filter id={`cc-lineglow-${uid}`} x="-5%" y="-30%" width="110%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
            <feComponentTransfer in="blur" result="soft">
              <feFuncA type="linear" slope="0.3" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="soft" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {paths.map((p, i) => (
            <linearGradient key={p.toolId} id={`cc-area-${uid}-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: `var(--series-${i + 1})`, stopOpacity: 0.13 }} />
              <stop offset="100%" style={{ stopColor: `var(--series-${i + 1})`, stopOpacity: 0 }} />
            </linearGradient>
          ))}
          <linearGradient id={`cc-panel-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--panel-top)" }} />
            <stop offset="100%" style={{ stopColor: "var(--panel-bottom)" }} />
          </linearGradient>
        </defs>

        {/* plot panel and the host's watermark behind everything */}
        <rect x={M.left} y={M.top} width={innerW} height={innerH} rx={14} fill={`url(#cc-panel-${uid})`} style={{ opacity: gridOpacity }} />
        {watermark && (
          <text
            x={M.left + innerW / 2}
            y={M.top + innerH / 2}
            textAnchor="middle"
            dominantBaseline="central"
            className="cc-watermark"
            style={{ fontSize: Math.max(36, Math.min(150, innerW / 5)), opacity: gridOpacity }}
            aria-hidden="true"
          >
            {watermark}
          </text>
        )}

        {/* grid and y axis */}
        {yTicks.map((t) => (
          <g key={t} style={{ opacity: gridOpacity }}>
            <line x1={M.left} x2={M.left + innerW} y1={y(t)} y2={y(t)} className={t === 0 ? "cc-baseline" : "cc-grid"} />
            <text x={M.left - 8} y={y(t)} className="cc-tick" textAnchor="end" dominantBaseline="middle">
              {eur(t, 0)}
            </text>
          </g>
        ))}
        <text x={M.left} y={14} className="cc-axis-title" style={{ opacity: gridOpacity }}>
          {t.yTitle(costCaption)}
        </text>

        {/* x axis */}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={M.top + innerH + 20} className="cc-tick" textAnchor="middle" style={{ opacity: gridOpacity }}>
            {num(t)}
          </text>
        ))}

        {/* today's matrix points */}
        {MATRIX_POINTS.map((p) => (
          <g key={p}>
            <line x1={x(p)} x2={x(p)} y1={M.top} y2={M.top + innerH * matrixP} className="cc-matrix" />
            <g style={{ opacity: matrixP }}>
              <rect x={x(p) - 30} y={M.top - 24} width={60} height={18} rx={9} className="cc-matrix-pill" />
              <text x={x(p)} y={M.top - 15} className="cc-matrix-label" textAnchor="middle" dominantBaseline="central">
                {t.matrix}
              </text>
            </g>
          </g>
        ))}

        {/* series: surface ring first, then the 2px line */}
        {paths.map((p, i) => {
          const dim = highlight !== null && highlight !== p.toolId;
          const pr = progress(i);
          return (
            <g key={p.toolId} className={`cc-series${dim ? " is-dim" : ""}`} clipPath={animating ? `url(#cc-clip-${uid}-${i})` : undefined}>
              <path d={p.area} className="cc-area" fill={`url(#cc-area-${uid}-${i})`} />
              <path d={p.d} className="cc-line" filter={`url(#cc-lineglow-${uid})`} style={{ stroke: `var(--series-${i + 1})` }} />
              {p.end && pr >= 1 && (
                <g>
                  <circle cx={p.end.px} cy={p.end.py} r={4.5} className="cc-end" style={{ stroke: `var(--series-${i + 1})` }} />
                  <title>{t.endsAt(p.name, num(p.end.atN))}</title>
                </g>
              )}
            </g>
          );
        })}

        {/* the glowing pen at the front of every line while it draws */}
        {animating &&
          paths.map((p, i) => {
            const pr = progress(i);
            if (pr <= 0 || pr >= 1) return null;
            const hx = M.left + innerW * pr;
            const v = valueAt(p.ys, hx);
            if (v === null) return null;
            return (
              <g key={`head-${p.toolId}`} pointerEvents="none">
                <circle cx={hx} cy={y(v)} r={8} filter={`url(#cc-glow-${uid})`} style={{ fill: `var(--series-${i + 1})`, opacity: 0.45 }} />
                <circle cx={hx} cy={y(v)} r={4.5} className="cc-head" style={{ fill: `var(--series-${i + 1})` }} />
              </g>
            );
          })}

        {/* direct labels (text in ink, key in series color) */}
        {!narrow && labels.map((l) => {
          const dim = highlight !== null && highlight !== l.toolId;
          return (
            <g key={l.toolId} className={`cc-fade${dim ? " is-dim" : ""}`} style={{ opacity: progress(l.i) >= 1 ? undefined : 0 }}>
              <line x1={M.left + innerW + 6} x2={M.left + innerW + 18} y1={l.at} y2={l.at} strokeWidth={2} style={{ stroke: `var(--series-${l.i + 1})` }} />
              <text x={M.left + innerW + 22} y={l.at} className="cc-direct" dominantBaseline="middle">
                {l.name}
                {l.end ? t.ends : ""}
              </text>
            </g>
          );
        })}

        {/* the reader's own number, with a dot where it meets every line */}
        <g className="cc-fade" style={{ opacity: allDrawn ? undefined : 0 }}>
        <line x1={x(selectedN)} x2={x(selectedN)} y1={M.top} y2={M.top + innerH} className="cc-selected" />
        {paths.map((p, i) => {
          const v = valueAt(p.ys, x(selectedN));
          if (v === null || (highlight !== null && highlight !== p.toolId)) return null;
          return (
            <g key={`hit-${p.toolId}`} pointerEvents="none">
              <circle cx={x(selectedN)} cy={y(v)} r={7} filter={`url(#cc-glow-${uid})`} style={{ fill: `var(--series-${i + 1})`, opacity: 0.3 }} />
              <circle cx={x(selectedN)} cy={y(v)} r={4.5} className="cc-hit" style={{ fill: `var(--series-${i + 1})` }} />
            </g>
          );
        })}
        <g transform={`translate(${x(selectedN)}, ${M.top + innerH - 10})`}>
          <rect x={-pillW / 2} y={-12} width={pillW} height={24} rx={12} className="cc-selected-pill" />
          <text textAnchor="middle" dominantBaseline="middle" className="cc-selected-text">
            {youText}
          </text>
        </g>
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
          pointerEvents={animating ? "none" : undefined}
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
