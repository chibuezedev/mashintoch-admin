"use client";

import { useState } from "react";
import { fmtDay, num } from "@/components/ui";

/** Signups per UTC day: one series, so no legend; the card's title names it. */
export function SignupsChart({ items, height = 96 }: { items: { date: string; count: number }[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const top = Math.max(1, ...items.map((d) => d.count));
  return (
    <div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div className="flex flex-col justify-between dc-small dc-t3 dc-tab" style={{ height }} aria-hidden="true">
          <span>{num(top)}</span>
          <span>0</span>
        </div>
        <div className="relative" style={{ height }}>
          <span className="dc-grid-line" style={{ top: 0 }} aria-hidden="true" />
          <span className="dc-grid-line" style={{ top: "100%" }} aria-hidden="true" />
          <div className="dc-bars" role="group" aria-label="Signups per day">
            {items.map((d, i) => (
              <div key={d.date} className="dc-bar" tabIndex={0} aria-label={`${fmtDay(d.date)}: ${d.count}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                {d.count > 0 && <i style={{ height: `${(d.count / top) * 100}%`, background: "var(--c-chart-1)" }} />}
                {hover === i && (
                  <div className="dc-tooltip !min-w-0" style={i > items.length / 2 ? { right: 0 } : { left: 0 }}>
                    <span className="dc-t2">{fmtDay(d.date)}</span> <strong>{num(d.count)}</strong>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-5 dc-small dc-t3">
        <span>{items[0] && fmtDay(items[0].date)}</span>
        <span>{items.length > 0 && fmtDay(items[items.length - 1].date)}</span>
      </div>
    </div>
  );
}
