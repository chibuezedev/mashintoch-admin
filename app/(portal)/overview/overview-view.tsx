"use client";

import Link from "next/link";
import { useApi } from "@/components/list";
import { Badge, Card, count, ErrorNote, ListSkeleton, num, PageHeader, StatsSkeleton, When } from "@/components/ui";
import { query } from "@/lib/api";
import { money, SOURCE_NAME } from "@/lib/labels";
import { timeZone } from "@/lib/time-zone";
import type { Figures, Health, InboxSource, Overview } from "@/lib/types";

const Figure = ({ href, label, value, foot }: { href: string; label: string; value: string; foot?: string }) => (
  <Link prefetch={false} href={href} className="dc-card dc-stat dc-stat-link">
    <p className="dc-label">{label}</p>
    <p className="dc-num">{value}</p>
    {foot && <p className="dc-small dc-t2 mt-1">{foot}</p>}
  </Link>
);

const Period = ({ title, f }: { title: string; f: Figures }) => (
  <section aria-label={title}>
    <h2 className="dc-h2 mb-2">{title}</h2>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Figure href={`/users${query({ from: f.from })}`} label="Signups" value={num(f.signups)} />
      <Figure href={`/billing${query({ mode: "live", status: "success", from: f.from })}`} label="Revenue" value={money(Math.round(f.revenueUsd * 100), "USD")} foot={count(f.payments, "payment")} />
      <Figure href={`/billing${query({ mode: "live", status: "failed", from: f.from })}`} label="Failed payments" value={num(f.failedPayments)} />
    </div>
  </section>
);

function Services() {
  const { data, error, mutate } = useApi<Health>("/health");
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <ListSkeleton rows={5} />;
  const watched = data.services.filter((s) => s.status !== "off");
  const down = watched.filter((s) => s.status === "down").length;
  return (
    <Card
      title="Services"
      action={
        <Link prefetch={false} href="/health" className="dc-btn dc-btn-ghost dc-btn-sm">
          {down ? `${count(down, "service")} down` : "See health"}
        </Link>
      }
      flush
    >
      <ul className="divide-y divide-[var(--c-border)]">
        {watched.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2">
            {s.name}
            <Badge tone={s.status === "up" ? "ok" : s.status === "down" ? "danger" : "neutral"}>{s.status === "up" ? "Up" : s.status === "down" ? "Down" : "Can't tell"}</Badge>
          </li>
        ))}
      </ul>
      <p className="border-t border-[var(--c-border)] px-4 py-2 dc-small dc-t2">
        Last check: <When at={data.checkedAt} as="ago" />
      </p>
    </Card>
  );
}

export function OverviewView() {
  const { data, error, mutate } = useApi<Overview>(`/overview${query({ tz: timeZone() })}`);
  const waiting = data && (Object.entries(data.inbox.sources) as [InboxSource, { unread: number }][]).filter(([, c]) => c.unread > 0);
  return (
    <>
      <PageHeader title="Overview" sub={`Days are in your time zone, ${timeZone().replace(/_/g, " ")}. Weeks start on Monday. Live payments only.`} />
      <div className="grid grid-cols-1 gap-6">
        {error ? (
          <ErrorNote error={error} onRetry={() => void mutate()} />
        ) : !data ? (
          <>
            <StatsSkeleton n={3} />
            <StatsSkeleton n={3} />
          </>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Period title="Today" f={data.today} />
            <Period title="This week" f={data.week} />
          </div>
        )}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {data && (
            <Card title="Needs you" flush>
              <ul className="divide-y divide-[var(--c-border)]">
                {waiting?.map(([source, c]) => (
                  <li key={source}>
                    <Link prefetch={false} href={`/inbox?source=${source}&status=unread`} className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-[var(--c-surface-2)]">
                      {SOURCE_NAME[source]}, unread <Badge tone="accent">{num(c.unread)}</Badge>
                    </Link>
                  </li>
                ))}
                {data.failedRenewals > 0 && (
                  <li>
                    <Link prefetch={false} href="/billing?tab=renewals" className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-[var(--c-surface-2)]">
                      Failed or late renewals <Badge tone="danger">{num(data.failedRenewals)}</Badge>
                    </Link>
                  </li>
                )}
                {waiting?.length === 0 && data.failedRenewals === 0 && <li className="px-4 py-6 text-center dc-t2">Nothing waiting: the inbox is read and every renewal went through.</li>}
              </ul>
            </Card>
          )}
          <Services />
        </div>
      </div>
    </>
  );
}
