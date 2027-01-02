"use client";

import Link from "next/link";
import { apiQuery, DateFilters, FilterRow, SelectFilter, TextFilter } from "@/components/filters";
import { ListTable, useApi } from "@/components/list";
import { count, PageHeader, When } from "@/components/ui";
import { words } from "@/lib/labels";
import type { AuditRow, Page } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

type Log = Page<AuditRow> & { actions: string[] };
const actionName = (a: string) => words(a.replace(/[._]/g, " "));
const show = (v: unknown) => (v === null || v === undefined ? "none" : typeof v === "object" ? JSON.stringify(v) : String(v));

/** "status: ACTIVE → SUSPENDED", or only what's known. */
function Changes({ row }: { row: AuditRow }) {
  const { before, after } = row;
  const keys = Object.keys({ ...before, ...after });
  if (!keys.length && !row.reason) return <span className="dc-t3">–</span>;
  return (
    <div className="min-w-[240px] max-w-[460px] whitespace-normal py-2">
      {keys.map((k) => (
        <p key={k} className="break-words">
          <span className="dc-t2">{k}:</span> {before && k in before ? `${show(before[k])} → ` : ""}
          {after && k in after ? show(after[k]) : "removed"}
        </p>
      ))}
      {row.reason && <p className="break-words dc-t2">“{row.reason}”</p>}
    </div>
  );
}

export function AuditView() {
  const f = useFilters();
  // The names to filter by, from a page that matches everything.
  const names = useApi<Log>("/audit?limit=1").data?.actions ?? [];
  return (
    <>
      <PageHeader title="Audit log" sub="Everything done or looked at in this portal. It can't be edited here." />
      <FilterRow>
        <TextFilter f={f} name="target" placeholder="About: email or ID" />
        <TextFilter f={f} name="actor" placeholder="Done by" />
        <SelectFilter f={f} name="kind" label="Kind" options={[["changes", "Changes"], ["views", "Views"]]} />
        <SelectFilter f={f} name="action" label="Action" options={names.map((a) => [a, actionName(a)])} />
        <DateFilters f={f} />
      </FilterRow>
      <ListTable<AuditRow, Log>
        path={`/audit${apiQuery(f)}`}
        f={f}
        title={(d) => count(d.total, "entry", "entries")}
        head={["Time", "By", "Action", "About", "What changed, and why", "From IP"]}
        empty="Nothing matches"
        row={(r) => [
          <When key="t1" at={r.at} />,
          r.actor,
          actionName(r.action),
          r.userId && r.target ? (
            <Link key="t" prefetch={false} href={`/users/${r.userId}`} className="underline-offset-2 hover:underline">
              {r.target}
            </Link>
          ) : (
            (r.target ?? r.targetId)
          ),
          <Changes key="c" row={r} />,
          r.ip,
        ]}
      />
    </>
  );
}
