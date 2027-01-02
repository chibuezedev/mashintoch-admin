"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { CreateUser } from "@/components/create-user";
import { apiQuery } from "@/components/filters";
import { useApi } from "@/components/list";
import { Pager } from "@/components/pager";
import { SearchBox } from "@/components/search";
import { Bars } from "@/components/charts";
import { StatusBadges } from "@/components/status";
import { Badge, Card, Empty, ErrorNote, fmtDay, ListSkeleton, num, PageHeader, Skeleton, When } from "@/components/ui";
import { api } from "@/lib/api";
import { PLANS, planName, PRODUCT_NAME } from "@/lib/labels";
import { useCan } from "@/lib/role";
import { timeZone } from "@/lib/time-zone";
import type { Page, Product, Signups, UserRow } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const FILTERS = ["q", "product", "plan", "verified", "pendingDeletion", "tag", "from", "to"];

function SignupsCard() {
  const { data, error, mutate } = useSWR(`/users/signups?days=30&tz=${encodeURIComponent(timeZone())}`, (p: string) => api.get<Signups>(p), { revalidateOnFocus: false });
  return (
    <Card title="Signups, last 30 days" className="mb-4">
      {error ? (
        <ErrorNote error={error} onRetry={() => void mutate()} />
      ) : !data ? (
        <Skeleton className="h-28" />
      ) : (
        <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
          <dl className="grid grid-cols-4 gap-5 md:grid-cols-2 md:content-start">
            {[
              ["Today", data.today],
              ["7 days", data.last7],
              ["30 days", data.inRange],
              ["All users", data.total],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="dc-label">{label}</dt>
                <dd className="text-[20px] font-semibold dc-tab">{num(value as number)}</dd>
              </div>
            ))}
          </dl>
          <Bars name="Signups per day" series={[{ name: "Signups", color: "var(--c-chart-1)" }]} points={data.items.map((d) => ({ label: fmtDay(d.date), values: [d.count] }))} height={96} />
        </div>
      )}
    </Card>
  );
}

export function UsersView() {
  const f = useFilters();
  const router = useRouter();
  const canCreate = useCan("admin");
  const [creating, setCreating] = useState(false);
  const tags = useApi<{ items: string[] }>("/users/tags").data?.items ?? [];
  const { data, error, mutate } = useSWR(`/users${apiQuery(f)}`, (p: string) => api.get<Page<UserRow>>(p), { keepPreviousData: true, revalidateOnFocus: false });
  const filtered = FILTERS.some((k) => f.get(k));
  const select = (key: string, label: string, options: [string, string][]) => (
    <label className="dc-field">
      <span className="dc-label">{label}</span>
      <select className="dc-select" value={f.get(key)} onChange={(e) => f.set({ [key]: e.target.value })}>
        <option value="">Any</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <PageHeader
        title="Users"
        sub="Newest first. One Mashintoch account covers Chatterly and PerceptOS."
        actions={
          canCreate && (
            <button type="button" className="dc-btn dc-btn-primary" onClick={() => setCreating(true)}>
              <UserPlus aria-hidden="true" /> Add a user
            </button>
          )
        }
      />
      {creating && <CreateUser onClose={() => setCreating(false)} onDone={(id) => router.push(`/users/${id}`)} />}
      <SignupsCard />
      <div className="mb-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <SearchBox key={f.get("q") ? "q" : "empty"} value={f.get("q")} onChange={(q) => f.set({ q })} placeholder="Email, name or user ID" />
        </div>
        {select("product", "Product used", [["chatterly", "Chatterly"], ["perceptos", "PerceptOS"]])}
        {select("plan", "Plan", PLANS)}
        {select("verified", "Email", [["true", "Verified"], ["false", "Not verified"]])}
        {select("pendingDeletion", "Deletion", [["true", "Pending"]])}
        {select("tag", "Tag", [...new Set([...tags, ...(f.get("tag") ? [f.get("tag")] : [])])].map((t) => [t, t]))}
        {(["from", "to"] as const).map((k) => (
          <label key={k} className="dc-field">
            <span className="dc-label">{k === "from" ? "Signed up from" : "to"}</span>
            <input type="date" className="dc-input" value={f.get(k)} onChange={(e) => f.set({ [k]: e.target.value })} />
          </label>
        ))}
      </div>
      {error ? (
        <ErrorNote error={error} onRetry={() => void mutate()} />
      ) : !data ? (
        <ListSkeleton />
      ) : (
        <>
          <Card flush>
            {data.items.length === 0 ? (
              <Empty
                title={filtered ? "No users match" : "No users yet"}
                action={
                  filtered && (
                    <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" onClick={f.clear}>
                      Clear filters
                    </button>
                  )
                }
              />
            ) : (
              <div className="dc-table-wrap">
                <table className="dc-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Status</th>
                      <th>Products used</th>
                      <th>Plan</th>
                      <th>Signed up</th>
                      <th>Last active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((u) => (
                      <tr key={u.id} data-clickable onClick={() => router.push(`/users/${u.id}`)}>
                        <td className="py-2">
                          <Link prefetch={false} href={`/users/${u.id}`} onClick={(e) => e.stopPropagation()} className="font-medium">
                            {u.name ?? u.email}
                          </Link>
                          {u.name && <span className="block dc-small dc-t2">{u.email}</span>}
                          {u.tags.length > 0 && <span className="mt-1 flex flex-wrap gap-1">{u.tags.map((t) => <Badge key={t}>{t}</Badge>)}</span>}
                        </td>
                        <td>
                          <StatusBadges status={u.status} verified={u.verified} admin={u.admin} pendingDeletion={u.pendingDeletion} />
                        </td>
                        <td>{u.products.map((p) => PRODUCT_NAME[p]).join(", ") || <span className="dc-t3">None yet</span>}</td>
                        <td>
                          {(["chatterly", "perceptos"] as Product[])
                            .filter((p) => u.plans[p] !== "free")
                            .map((p) => `${PRODUCT_NAME[p]} ${planName(u.plans[p])}`)
                            .join(", ") || <span className="dc-t3">Free</span>}
                        </td>
                        <td><When at={u.createdAt} as="date" /></td>
                        <td className="dc-t2"><When at={u.lastSeenAt} as="ago" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => f.set({ page: p > 1 ? String(p) : undefined })} />
        </>
      )}
    </>
  );
}
