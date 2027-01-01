"use client";

import { useState } from "react";
import { num } from "@/components/ui";

// Small charts, drawn in HTML and SVG. One axis each, from zero. Hovering or
// focusing a column shows its numbers; the page's table has them all.

export type Point = { label: string; values: (number | null)[] };
type Series = { name: string; color: string };
interface ChartProps {
  name: string;
  series: Series[];
  points: Point[];
  format?: (n: number) => string;
  height?: number;
}

// 1, 2 or 5 times a power of ten: a round top for the axis.
function roundUp(n: number) {
  if (n <= 1) return 1;
  const base = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 5, 10].map((m) => m * base).find((v) => v >= n)!;
}
const compact = (n: number) => (n >= 10_000 ? new Intl.NumberFormat("en-US", { notation: "compact" }).format(n) : num(n));

function Frame({ name, series, points, format = num, height = 120, top, children, mark }: ChartProps & { top: number; children?: React.ReactNode; mark: (p: Point, i: number, on: boolean) => React.ReactNode }) {
  const [hover, setHover] = useState<number | null>(null);
  const say = (v: number | null) => (v === null ? "No data" : format(v));
  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 dc-small dc-t2">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="dc-swatch" style={{ background: s.color }} /> {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="flex flex-col justify-between text-right dc-small dc-t3 dc-tab" style={{ height }} aria-hidden="true">
          <span className="-mt-2">{compact(top)}</span>
          <span className="-mb-2">0</span>
        </div>
        <div className="relative" style={{ height }}>
          <span className="dc-chart-line" style={{ top: 0 }} aria-hidden="true" />
          <span className="dc-chart-line" style={{ top: "50%" }} aria-hidden="true" />
          <span className="dc-chart-line" style={{ top: "100%" }} aria-hidden="true" />
          {children}
          <div className="absolute inset-0 flex" role="group" aria-label={name}>
            {points.map((p, i) => (
              <div
                key={p.label}
                className="dc-chart-col"
                tabIndex={0}
                role="img"
                aria-label={`${p.label}: ${series.map((s, j) => `${series.length > 1 ? `${s.name} ` : ""}${say(p.values[j])}`).join(", ")}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                {mark(p, i, hover === i)}
                {hover === i && (
                  <div className="dc-tooltip !min-w-0" style={i > points.length / 2 ? { right: 0 } : { left: 0 }}>
                    <p className="dc-t2">{p.label}</p>
                    {series.map((s, j) => (
                      <p key={s.name} className="flex items-center gap-1.5">
                        {series.length > 1 && <span aria-hidden="true" className="h-0.5 w-2.5" style={{ background: s.color }} />}
                        <strong>{say(p.values[j])}</strong>
                        {series.length > 1 && <span className="dc-t2">{s.name}</span>}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-2 flex justify-between dc-small dc-t3" aria-hidden="true">
          <span>{points[0]?.label}</span>
          {points.length > 1 && <span>{points[points.length - 1].label}</span>}
        </div>
      </div>
    </div>
  );
}

/** Columns; more than one series stacks. */
export function Bars(props: ChartProps) {
  const top = roundUp(Math.max(0, ...props.points.map((p) => p.values.reduce<number>((t, v) => t + (v ?? 0), 0))));
  return (
    <Frame
      {...props}
      top={top}
      mark={(p) => (
        <div className="dc-chart-stack">
          {/* The first series sits on the baseline. */}
          {p.values.map((v, j) => (v ? <i key={j} style={{ height: `${(v / top) * 100}%`, background: props.series[j].color }} /> : null)).reverse()}
        </div>
      )}
    />
  );
}

/** Lines over the same days; a day without data is a gap, not a zero. */
export function Lines(props: ChartProps) {
  const { points, series } = props;
  const top = roundUp(Math.max(0, ...points.flatMap((p) => p.values.map((v) => v ?? 0))));
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const y = (v: number) => 100 - (v / top) * 100;
  const path = (j: number) =>
    points.reduce((d, p, i) => {
      const v = p.values[j];
      return v === null ? d : `${d}${i > 0 && points[i - 1].values[j] !== null ? "L" : "M"}${x(i).toFixed(2)},${y(v).toFixed(2)}`;
    }, "");
  // A day with no neighbours has no line to sit on, so it always gets a dot.
  const alone = (i: number, j: number) => (points[i - 1]?.values[j] ?? null) === null && (points[i + 1]?.values[j] ?? null) === null;
  return (
    <Frame
      {...props}
      top={top}
      mark={(p, i, on) => (
        <>
          {on && <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-[var(--c-border-strong)]" />}
          {p.values.map((v, j) => v !== null && (on || alone(i, j)) && <span key={j} aria-hidden="true" className="dc-chart-dot" style={{ top: `${y(v)}%`, background: series[j].color }} />)}
        </>
      )}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        {series.map((s, j) => (
          <path key={s.name} d={path(j)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </Frame>
  );
}
