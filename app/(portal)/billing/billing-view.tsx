"use client";

import { apiQuery, currentTab, DateFilters, FilterRow, SelectFilter, TabBar, TextFilter } from "@/components/filters";
import { ListTable, useApi, UserLink } from "@/components/list";
import { PaymentActions } from "@/components/payment-actions";
import { StateBadge } from "@/components/status";
import { TableCard } from "@/components/table";
import { Badge, count, ErrorNote, fmtDate, ListSkeleton, num, PageHeader, Stat, StatsSkeleton, When } from "@/components/ui";
import { money, PRODUCT_NAME, words } from "@/lib/labels";
import type { FailedRenewal, PaymentRow, Person, Revenue } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const TABS: ["payments" | "renewals" | "revenue", string][] = [
  ["payments", "Payments"],
  ["renewals", "Failed renewals"],
  ["revenue", "Revenue"],
];
const MODE: [string, string][] = [["test", "Test"]];

function Renewals() {
  const { data, error, mutate } = useApi<{ items: FailedRenewal[] }>("/billing/failed-renewals");
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <ListSkeleton rows={4} />;
  return (
    <TableCard
      title="Paid plans whose renewal failed or is late"
      head={["Customer", "Product", "Plan", "State", "Paid until", "Goes to Free", "Card"]}
      empty="No failed renewals"
      rows={data.items.map((r) => [
        <UserLink key="u" user={r.user} />,
        PRODUCT_NAME[r.product],
        r.plan,
        <Badge key="s" tone={r.state === "past_due" ? "danger" : "warn"}>
          {r.state === "past_due" ? `Payment failed${r.failedAt ? ` ${fmtDate(r.failedAt)}` : ""}` : "Renewal hasn't come"}
        </Badge>,
        <When key="t1" at={r.periodEnd} as="date" />,
        r.endsAt && <When key="t2" at={r.endsAt} />,
        r.card && `${words(r.card.brand ?? "card")} •••• ${r.card.last4}`,
      ])}
    />
  );
}

const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

function RevenueTab({ path }: { path: string }) {
  const { data, error, mutate } = useApi<Revenue>(path);
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <div className="grid gap-4"><StatsSkeleton n={3} /><ListSkeleton /></div>;
  const sum = (months: Revenue["months"]) => months.reduce((t, m) => t + m.chatterly + m.perceptos, 0);
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="This month" value={money(sum(data.months.slice(-1)) * 100, "USD")} />
        <Stat label="Last month" value={money(sum(data.months.slice(-2, -1)) * 100, "USD")} />
        <Stat label="12 months" value={money(sum(data.months) * 100, "USD")} foot="At US dollar list prices, refunds left out" />
      </div>
      <TableCard
        title="By month"
        head={["Month", "Product", "Received", "In dollars", "Payments", "Refunded"]}
        empty={data.mode === "test" ? "No test payments" : "No payments yet"}
        rows={data.items.map((r) => [monthName(r.month), PRODUCT_NAME[r.product], money(r.amount, r.currency), money(r.usd * 100, "USD"), num(r.count), r.refunds ? `${money(r.refunded, r.currency)} (${r.refunds})` : null])}
      />
    </div>
  );
}

export function BillingView() {
  const f = useFilters();
  const tab = currentTab(f, TABS);
  return (
    <>
      <PageHeader title="Billing" sub="Payments for both products. Refunds are made in Paystack, then recorded here." />
      <TabBar f={f} tabs={TABS} label="Section" />
      {tab === "payments" && (
        <>
          <FilterRow>
            <TextFilter f={f} name="q" placeholder="Email or reference" />
            <SelectFilter f={f} name="product" label="Product" options={[["chatterly", "Chatterly"], ["perceptos", "PerceptOS"]]} />
            <SelectFilter f={f} name="status" label="Status" options={["success", "pending", "failed", "refunded", "abandoned", "expired", "mismatch"].map((s) => [s, words(s)])} />
            <SelectFilter f={f} name="mode" label="Mode" options={[["live", "Live"], ...MODE]} />
            <DateFilters f={f} />
          </FilterRow>
          <ListTable<PaymentRow & { user: Person | null }>
            path={`/billing/payments${apiQuery(f)}`}
            f={f}
            title={(d) => count(d.total, "payment")}
            head={["Date", "Customer", "Product", "For", "Amount", "Status", "Paid with", "Reference", "Actions"]}
            empty="No payments match"
            row={(p, reload) => [
              <When key="t3" at={p.paidAt ?? p.createdAt} />,
              <UserLink key="u" user={p.user} />,
              PRODUCT_NAME[p.product],
              `${p.item}${p.origin === "renewal" ? " (renewal)" : ""}`,
              <span key="a">
                {p.display} {p.mode === "test" && <Badge tone="warn">Test</Badge>}
              </span>,
              <span key="s" title={p.failureReason ?? undefined}>
                <StateBadge value={p.status} />
              </span>,
              p.method,
              <span key="r" className="dc-mono">{p.reference}</span>,
              <PaymentActions key="x" p={p} onChanged={reload} />,
            ]}
          />
        </>
      )}
      {tab === "renewals" && <Renewals />}
      {tab === "revenue" && (
        <>
          <FilterRow>
            <SelectFilter f={f} name="mode" label="Mode" options={MODE} any="Live" />
          </FilterRow>
          <RevenueTab path={`/billing/revenue${apiQuery(f)}`} />
        </>
      )}
    </>
  );
}
