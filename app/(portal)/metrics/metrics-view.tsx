"use client";

import { Download } from "lucide-react";
import { Bars, Lines, type Point } from "@/components/charts";
import { useApi } from "@/components/list";
import { TableCard } from "@/components/table";
import { Card, count, ErrorNote, fmtDay, num, PageHeader, Segmented, Skeleton, Stat, StatsSkeleton } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import type { Metrics } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "91", label: "13 weeks" },
];
const ONE = "var(--c-chart-1)";
const usd = (n: number) => `$${num(n)}`;
const ms = (n: number | null) => (n === null ? null : `${num(n)} ms`);
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "–");

const Csv = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" onClick={onClick} aria-label={label}>
    <Download aria-hidden="true" /> CSV
  </button>
);

function Body({ m }: { m: Metrics }) {
  const { log, totals } = m;
  const weekly = m.per === "week";
  const day = (date: string) => (weekly ? `Week of ${fmtDay(date)}` : fmtDay(date));
  const growth = (k: "signups" | "activated" | "shows"): Point[] => m.items.map((d) => ({ label: day(d.date), values: [d[k]] }));
  const requests = (pick: (d: Metrics["log"]["items"][number]) => (number | null)[]): Point[] => log.items.map((d) => ({ label: fmtDay(d.date), values: pick(d) }));
  const [now, before] = [m.activeKeys[3].keys, m.activeKeys[2].keys];
  const one = (name: string) => [{ name, color: ONE }];
  const logNote = log.days < m.days ? ", last 30 days" : "";

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Monthly recurring revenue" value={usd(m.mrr.usd)} foot={`Chatterly ${usd(m.mrr.chatterly.usd)}, PerceptOS ${usd(m.mrr.perceptos.usd)}`} />
        <Stat label="Paying users" value={`${num(m.conversion.paying)} (${pct(m.conversion.paying, m.conversion.users)})`} foot={`Of ${num(m.conversion.users)} verified. ${num(m.conversion.newlyPaying)} new in this period`} />
        <Stat label="Active API keys, 7 days" value={num(now)} foot={`${num(before)} the week before`} />
        <Stat label="Activated on PerceptOS" value={num(totals.activatedEver)} foot="Users with a request that worked, ever" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title={count(totals.signups, "signup")}>
          <Bars name="Signups" series={one("Signups")} points={growth("signups")} />
        </Card>
        <Card title={`${count(totals.activated, "user")} activated`}>
          <Bars name="Users activated" series={one("Activated")} points={growth("activated")} />
        </Card>
        <Card title={`${count(totals.shows, "Chatterly show")} run`}>
          <Bars name="Chatterly shows run" series={one("Shows")} points={growth("shows")} />
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={`${count(log.totals.requests, "PerceptOS request")}, ${pct(log.totals.errors, log.totals.requests)} failed${logNote}`}>
          <Bars
            name="PerceptOS requests"
            series={[
              { name: "Succeeded", color: "var(--c-pair-2)" },
              { name: "Failed", color: "var(--c-chart-err)" },
            ]}
            points={requests((d) => [d.requests - d.errors, d.errors])}
          />
        </Card>
        <Card title={`Latency: p50 ${ms(log.totals.p50Ms) ?? "–"}, p95 ${ms(log.totals.p95Ms) ?? "–"}${logNote}`}>
          <Lines
            name="Latency"
            series={[
              { name: "p95", color: "var(--c-pair-1)" },
              { name: "p50", color: "var(--c-pair-2)" },
            ]}
            points={requests((d) => [d.p95Ms, d.p50Ms])}
            format={(n) => `${num(n)} ms`}
          />
        </Card>
        <Card title={`${count(log.totals.credits, "credit")} used${logNote}`}>
          <Bars name="Credits used" series={one("Credits")} points={requests((d) => [d.credits])} />
        </Card>
        <Card title={`${num(log.totals.videoSeconds)} video seconds${logNote}`}>
          <Bars name="Video seconds processed" series={one("Video seconds")} points={requests((d) => [d.videoSeconds])} />
        </Card>
      </div>
      <TableCard
        title={`Per task${logNote}`}
        action={<Csv label="Download the tasks as CSV" onClick={() => downloadCsv("tasks", ["Task", "Requests", "Errors", "Credits", "Video seconds", "p50 ms", "p95 ms"], log.tasks.map((t) => [t.task, t.requests, t.errors, t.credits, t.videoSeconds, t.p50Ms, t.p95Ms]))} />}
        head={["Task", "Credits", "Requests", "Errors", "Video seconds", "p50", "p95"]}
        empty="No requests in this period"
        rows={log.tasks.map((t) => [t.task, num(t.credits), num(t.requests), num(t.errors), t.videoSeconds ? num(t.videoSeconds) : null, ms(t.p50Ms), ms(t.p95Ms)])}
      />
      <TableCard
        title={weekly ? "Growth by week" : "Growth by day"}
        action={<Csv label="Download growth as CSV" onClick={() => downloadCsv("growth", [weekly ? "Week from" : "Day", "Signups", "Activated", "Shows run"], m.items.map((d) => [d.date, d.signups, d.activated, d.shows]))} />}
        head={[weekly ? "Week" : "Day", "Signups", "Activated", "Shows run"]}
        empty="Nothing yet"
        rows={[...m.items].reverse().map((d) => [day(d.date), num(d.signups), num(d.activated), num(d.shows)])}
      />
      <TableCard
        title={`PerceptOS by day${logNote}`}
        action={<Csv label="Download PerceptOS by day as CSV" onClick={() => downloadCsv("perceptos-daily", ["Day", "Requests", "Errors", "Credits", "Video seconds", "p50 ms", "p95 ms"], log.items.map((d) => [d.date, d.requests, d.errors, d.credits, d.videoSeconds, d.p50Ms, d.p95Ms]))} />}
        head={["Day", "Requests", "Errors", "Credits", "Video seconds", "p50", "p95"]}
        empty="No requests"
        rows={[...log.items].reverse().map((d) => [fmtDay(d.date), num(d.requests), num(d.errors), num(d.credits), num(d.videoSeconds), ms(d.p50Ms), ms(d.p95Ms)])}
      />
      <TableCard title="Active API keys by week" head={["Week", "Keys used"]} empty="" rows={[...m.activeKeys].reverse().map((w) => [`${fmtDay(w.from)} to ${fmtDay(w.to)}`, num(w.keys)])} />
    </div>
  );
}

export function MetricsView() {
  const f = useFilters();
  const days = RANGES.find((r) => r.value === f.get("days"))?.value ?? "30";
  const { data, error, mutate } = useApi<Metrics>(`/metrics?days=${days}`);
  return (
    <>
      <PageHeader title="Metrics" sub="From both products' own records. Days are UTC." />
      <div className="mb-4">
        <Segmented label="Period" value={days} options={RANGES} onChange={(v) => f.set({ days: v === "30" ? undefined : v })} />
      </div>
      {error ? (
        <ErrorNote error={error} onRetry={() => void mutate()} />
      ) : !data ? (
        <div className="grid gap-4"><StatsSkeleton /><Skeleton className="h-64" /></div>
      ) : (
        // The old period stays, dimmed, until the new one arrives.
        <div style={{ opacity: String(data.days) === days ? 1 : 0.6 }}>
          <Body m={data} />
        </div>
      )}
    </>
  );
}
