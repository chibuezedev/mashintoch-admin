"use client";

import type React from "react";
import { useEffect, useId, useRef } from "react";
import { AlertTriangle, CircleAlert, Info, X } from "lucide-react";
import { errorText } from "@/lib/api";

// The console's building blocks, from PerceptOS (components/console/ui.tsx),
// on the dc-* classes in app/console.css.

export type Tone = "ok" | "warn" | "danger" | "info" | "accent" | "neutral";

export function Badge({ tone = "neutral", dot, className = "", children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={`dc-badge ${tone === "neutral" ? "" : `dc-badge-${tone}`} ${className}`}>
      {dot && <span className="dc-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="dc-page-header">
      <div className="min-w-0">
        <h1 className="dc-title">{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "", flush = false, id }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean; id?: string }) {
  return (
    <section className={`dc-card ${className}`} aria-labelledby={title && id ? id : undefined}>
      {title && (
        <div className="dc-card-head">
          <h2 id={id} className="dc-h2">
            {title}
          </h2>
          {action}
        </div>
      )}
      {flush ? children : <div className="dc-card-body">{children}</div>}
    </section>
  );
}

export function Stat({ label, value, foot, children }: { label: string; value: React.ReactNode; foot?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="dc-card dc-stat">
      <p className="dc-label">{label}</p>
      <div className="dc-num">{value}</div>
      {children}
      {foot && <p className="dc-small dc-t2 mt-1">{foot}</p>}
    </div>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="dc-meter" data-level={pct >= 100 ? "danger" : pct >= 80 ? "warn" : undefined} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`dc-skel ${className}`} aria-hidden="true" />;
}

const WIDTHS = ["w-2/5", "w-3/5", "w-1/2", "w-2/3"];

/** The shape of a list while it loads. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="dc-card divide-y divide-[var(--c-border)]" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-11 items-center gap-6 px-4">
          <Skeleton className={`h-3 ${WIDTHS[i % WIDTHS.length]}`} />
          <Skeleton className="ml-auto h-3 w-16" />
        </div>
      ))}
    </div>
  );
}

/** The shape of a row of figures while they load. */
export const StatsSkeleton = ({ n = 4 }: { n?: number }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label="Loading">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="dc-card dc-stat">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-6 w-16" />
      </div>
    ))}
  </div>
);

export function Empty({ icon, title, children, action, compact }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode; compact?: boolean }) {
  return (
    <div className={`dc-empty ${compact ? "!py-6" : ""}`}>
      {icon && <span className="dc-empty-icon">{icon}</span>}
      <p className="font-medium">{title}</p>
      {children && <p className="dc-t2 max-w-sm">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** One-line note: info, or warn. */
export function Callout({ tone = "info", children, className = "", action }: { tone?: "info" | "warn" | "neutral"; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  const Icon = tone === "warn" ? AlertTriangle : Info;
  return (
    <div className={`dc-callout ${className}`} data-tone={tone === "neutral" ? undefined : tone} role={tone === "warn" ? "status" : undefined}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-[var(--r-md)] bg-[var(--c-danger-soft)] p-3 text-[13px] text-[var(--c-danger)]">
      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{errorText(error)}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="dc-btn dc-btn-secondary dc-btn-sm">
          Try again
        </button>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="dc-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Escape closes; focus moves in, and back to the opener on close.
function useModal(onClose: () => void, ref: React.RefObject<HTMLElement | null>, locked = false) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[data-autofocus], input, textarea, select, button:not([data-close])")?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Only the dialog on top answers the keyboard.
      if ([...document.querySelectorAll("[role=dialog]")].pop() !== ref.current) return;
      if (e.key === "Escape" && !locked) close.current();
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex='0']")];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [ref, locked]);
}

export function Dialog({ title, onClose, children, footer, locked = false, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; locked?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModal(onClose, ref, locked);
  return (
    <>
      <div className="dc-backdrop" onClick={locked ? undefined : onClose} aria-hidden="true" />
      <div ref={ref} className={`dc-dialog ${wide ? "dc-dialog-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="dc-dialog-head flex items-start justify-between gap-3">
          <h2 id={titleId} className="dc-h2">
            {title}
          </h2>
          {!locked && (
            <button type="button" data-close onClick={onClose} aria-label="Close" className="dc-btn dc-btn-ghost dc-btn-sm dc-btn-icon -mr-2 -mt-1">
              <X aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="dc-dialog-body">{children}</div>
        {footer && <div className="dc-dialog-foot">{footer}</div>}
      </div>
    </>
  );
}

export const num = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("en-US") : "–");
/** "1 link", "2 links". */
export const count = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

const valid = (iso: string | null | undefined): iso is string => Boolean(iso) && !Number.isNaN(Date.parse(iso!));
// All three use the browser's time zone.
export const fmtDate = (iso?: string | null) => (valid(iso) ? new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" }) : "–");
export const fmtTime = (iso?: string | null) =>
  valid(iso) ? new Date(iso).toLocaleString("en-GB", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";
const fmtFull = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short" });
// Days from the API are UTC.
export const fmtDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** "2 min ago", "Yesterday", or a date. */
export function ago(iso: string | null | undefined, now = Date.now()) {
  if (!valid(iso)) return "–";
  const s = Math.round((now - Date.parse(iso)) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 172_800) return "Yesterday";
  return fmtDate(iso);
}

const SHOW = { time: fmtTime, date: fmtDate, ago: (iso?: string | null) => ago(iso) };

/** A time, with the full timestamp and time zone on hover. */
export function When({ at, as = "time" }: { at: string | null | undefined; as?: keyof typeof SHOW }) {
  if (!valid(at)) return <span className="dc-t3">–</span>;
  return (
    <time dateTime={at} title={fmtFull(at)}>
      {SHOW[as](at)}
    </time>
  );
}
