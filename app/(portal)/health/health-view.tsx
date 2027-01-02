"use client";

import { useEffect, useRef } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { useApi } from "@/components/list";
import { TableCard } from "@/components/table";
import { Badge, Callout, Card, ErrorNote, fmtTime, ListSkeleton, num, PageHeader, Stat, StatsSkeleton, type Tone, When } from "@/components/ui";
import type { Health } from "@/lib/types";

const STATUS: Record<Health["services"][number]["status"], [string, Tone]> = { up: ["Up", "ok"], down: ["Down", "danger"], unknown: ["Can't tell", "neutral"], off: ["Not set up", "neutral"] };
const BACKUP: Record<Health["backup"]["state"], [string, Tone]> = { ok: ["Succeeded", "ok"], failed: ["Failed", "danger"], late: ["Late", "warn"], never: ["No report yet", "neutral"] };
const LINKS = [
  { href: "https://monitor.mashintoch.com", label: "Netdata", sub: "CPU, memory, disk and containers" },
  { href: "https://cloud.mongodb.com", label: "MongoDB Atlas", sub: "The database" },
];
const size = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${num(Math.ceil(b / 1000))} KB`);
const EVERY_MS = 30_000;
const IDLE_MS = 5 * 60_000;

// Checks again every 30 seconds while someone is here. It stops when they
// aren't: each call keeps the session alive, and an idle one must end.
function useLive(refresh: () => void) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    let active = Date.now();
    const seen = () => {
      active = Date.now();
    };
    const events = ["pointermove", "keydown", "focus"] as const;
    events.forEach((e) => window.addEventListener(e, seen, { passive: true }));
    const timer = setInterval(() => {
      if (!document.hidden && Date.now() - active < IDLE_MS) latest.current();
    }, EVERY_MS);
    return () => {
      events.forEach((e) => window.removeEventListener(e, seen));
      clearInterval(timer);
    };
  }, []);
}

export function HealthView() {
  const { data, error, mutate, isValidating } = useApi<Health>("/health");
  const refresh = () => void mutate();
  useLive(refresh);
  const down = data?.services.filter((s) => s.status === "down") ?? [];
  return (
    <>
      <PageHeader
        title="Health"
        sub={data ? `Checked ${new Date(data.checkedAt).toLocaleTimeString("en-GB")}. Checks again every 30 seconds while you're here.` : "Checking"}
        actions={
          <button type="button" className="dc-btn dc-btn-secondary" disabled={isValidating} onClick={refresh}>
            <RefreshCw aria-hidden="true" className={isValidating ? "animate-spin" : ""} /> Check now
          </button>
        }
      />
      {error ? <ErrorNote error={error} onRetry={refresh} /> : !data ? <div className="grid gap-4"><ListSkeleton rows={6} /><StatsSkeleton n={3} /></div> : (
        <div className="grid grid-cols-1 gap-4">
          {down.length > 0 && <Callout tone="warn">{`${down.map((s) => s.name).join(", ")} ${down.length === 1 ? "is" : "are"} down.`}</Callout>}
          <TableCard
            title="Services"
            head={["Service", "Status", "Answered in", "Detail"]}
            empty=""
            rows={data.services.map((s) => [s.name, <Badge key="s" tone={STATUS[s.status][1]}>{STATUS[s.status][0]}</Badge>, s.ms === null ? null : `${num(s.ms)} ms`, s.detail])}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Video jobs, waiting or running" value={num(data.queues.videoJobs)} foot={data.queues.oldestVideoJob ? `Oldest from ${fmtTime(data.queues.oldestVideoJob)}` : "Nothing queued"} />
            <Stat label="Guest emails waiting" value={num(data.queues.guestEmails)} foot="Chatterly invites and reminders" />
            <Stat label="Update emails waiting" value={num(data.queues.campaignEmails)} foot="Sent one a second" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card title="Last nightly backup" action={<Badge tone={BACKUP[data.backup.state][1]}>{BACKUP[data.backup.state][0]}</Badge>}>
              {data.backup.state === "never" ? (
                <p className="dc-t2">The backup job hasn&apos;t reported here. docs/ADMIN.md in the server has the line to add to it.</p>
              ) : (
                <p>
                  <When at={data.backup.at} />
                  {data.backup.sizeBytes !== null && `, ${size(data.backup.sizeBytes)}`}
                  {data.backup.note && <span className="block dc-t2">{data.backup.note}</span>}
                  {data.backup.state === "late" && <span className="block dc-t2">Nothing since. It should report every night.</span>}
                </p>
              )}
            </Card>
            <Card title="Elsewhere">
              <ul className="grid gap-3">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium underline underline-offset-2">
                      {l.label} <ExternalLink aria-hidden="true" className="size-3.5" />
                    </a>
                    <span className="block dc-small dc-t2">{l.sub}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
