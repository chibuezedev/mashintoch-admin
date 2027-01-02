"use client";

import { apiQuery, currentTab, DateFilters, FilterRow, SelectFilter, TabBar, TextFilter } from "@/components/filters";
import { ListTable, useApi, UserLink } from "@/components/list";
import { TableCard } from "@/components/table";
import { Badge, count, ErrorNote, num, PageHeader, Skeleton, When } from "@/components/ui";
import { ENDPOINTS, words } from "@/lib/labels";
import type { Page, Person, RequestRow, Reservation } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const TABS: ["requests" | "holds" | "usage", string][] = [
  ["requests", "Requests"],
  ["holds", "On hold"],
  ["usage", "Usage per task"],
];
const DAYS: [string, string][] = [
  ["1", "Today"],
  ["7", "7 days"],
];

interface Usage {
  days: number;
  items: { endpoint: string; task: string | null; calls: number; errors: number; credits: number; videoSeconds: number; users: number }[];
  onHold: { count: number; credits: number };
}

function UsageTable({ path }: { path: string }) {
  const { data, error, mutate } = useApi<Usage>(path);
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <Skeleton className="h-80" />;
  const total = (k: "calls" | "credits") => num(data.items.reduce((s, r) => s + r[k], 0));
  return (
    <TableCard
      title={`${total("calls")} requests, ${total("credits")} credits`}
      head={["Task", "Requests", "Errors", "Credits", "Video seconds", "Users"]}
      empty="No requests in this period"
      rows={data.items.map((r) => [r.task ? `${r.endpoint} · ${r.task}` : r.endpoint, num(r.calls), `${num(r.errors)}${r.calls && r.errors ? ` (${((r.errors / r.calls) * 100).toFixed(1)}%)` : ""}`, num(r.credits), r.videoSeconds ? num(r.videoSeconds) : null, num(r.users)])}
    />
  );
}

export function PerceptosView() {
  const f = useFilters();
  const tab = currentTab(f, TABS);
  return (
    <>
      <PageHeader title="PerceptOS" sub="Requests, credits on hold and usage, across everyone. To change an account, open its user." />
      <TabBar f={f} tabs={TABS} label="Section" />
      {tab === "requests" && (
        <>
          <FilterRow>
            <TextFilter f={f} name="user" placeholder="User's email or ID" />
            <TextFilter f={f} name="key" placeholder="Key ID or last 4" />
            <SelectFilter f={f} name="endpoint" label="Endpoint" options={ENDPOINTS.map((e) => [e, words(e)])} />
            <SelectFilter f={f} name="status" label="Status" options={[["ok", "Succeeded"], ["error", "Any error"], ["400", "400 Bad request"], ["401", "401 Bad key"], ["402", "402 Out of credits"], ["429", "429 Rate limited"], ["500", "500 Server error"], ["503", "503 Unavailable"]]} />
            <DateFilters f={f} />
          </FilterRow>
          <ListTable<RequestRow & { user: Person | null }>
            path={`/perceptos/requests${apiQuery(f)}`}
            f={f}
            title={(d) => `${count(d.total, "request")} (the log is kept for 30 days)`}
            head={["Time", "User", "Endpoint", "Status", "Key", "Latency", "Credits"]}
            empty="No requests match"
            row={(r) => [
              <When key="t1" at={r.createdAt} />,
              <UserLink key="u" user={r.user} />,
              `${r.task ? `${r.endpoint} · ${r.task}` : r.endpoint}${r.videoSeconds ? ` · ${r.videoSeconds} s` : ""}`,
              <Badge key="s" tone={r.status < 400 ? "ok" : "danger"}>{`${r.status}${r.errorType ? ` ${r.errorType}` : ""}`}</Badge>,
              r.key,
              r.latencyMs === null ? null : `${num(r.latencyMs)} ms`,
              num(r.credits),
            ]}
          />
        </>
      )}
      {tab === "holds" && (
        <>
          <FilterRow>
            <TextFilter f={f} name="user" placeholder="User's email or ID" />
          </FilterRow>
          <ListTable<Reservation & { user: Person | null; overdue: boolean }, Page<Reservation & { user: Person | null; overdue: boolean }> & { credits: number }>
            path={`/perceptos/reservations${apiQuery(f)}`}
            f={f}
            title={(d) => `${num(d.credits)} credits held by ${count(d.total, "unfinished request")}`}
            head={["Started", "User", "Endpoint", "Key", "Credits", "Released by"]}
            empty="Nothing is on hold"
            row={(r) => [<When key="t2" at={r.createdAt} />, <UserLink key="u" user={r.user} />, r.endpoint, r.key, num(r.credits), <span key="e"><When at={r.expiresAt} /> {r.overdue && <Badge tone="warn">Overdue</Badge>}</span>]}
          />
        </>
      )}
      {tab === "usage" && (
        <>
          <FilterRow>
            <SelectFilter f={f} name="days" label="Period" options={DAYS} any="30 days" />
          </FilterRow>
          <UsageTable path={`/perceptos/usage${apiQuery(f)}`} />
        </>
      )}
    </>
  );
}
