"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Trash2, X } from "lucide-react";
import useSWR from "swr";
import { ActionDialog } from "@/components/action";
import { Compose } from "@/components/compose";
import { EmailList } from "@/components/emails";
import { ErrorBoundary } from "@/components/error-boundary";
import { StateBadge, StatusBadges } from "@/components/status";
import { Facts, TableCard } from "@/components/table";
import { PaymentActions } from "@/components/payment-actions";
import { AccountMenu, KeyRevoke, PerceptosActions } from "@/components/user-actions";
import { Badge, Card, Empty, ErrorNote, fmtDate, fmtTime, Meter, num, ListSkeleton, PageHeader, Segmented, Skeleton, When } from "@/components/ui";
import { toast } from "@/components/toast";
import { api, errorText } from "@/lib/api";
import { PRODUCT_NAME, ROLE_NAME, words } from "@/lib/labels";
import { useCan, useMe } from "@/lib/role";
import { useFilters } from "@/lib/use-filters";
import type { Internal, UserDetail } from "@/lib/types";

type Tab = "overview" | "perceptos" | "chatterly" | "payments" | "emails" | "history";
const TAB_NAME: Record<Tab, string> = { overview: "Overview", perceptos: "PerceptOS", chatterly: "Chatterly", payments: "Payments", emails: "Emails", history: "History" };

const ms = (v: number | null) => (v === null ? null : `${num(v)} ms`);
const minutes = (s: number | null) => (s == null ? null : s < 60 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
const json = (v: Record<string, unknown> | null) =>
  v &&
  Object.entries(v)
    .map(([k, x]) => `${k}: ${typeof x === "object" ? JSON.stringify(x) : String(x)}`)
    .join(", ");

function Notes({ u, onChanged }: { u: UserDetail; onChanged: (internal: Internal) => void }) {
  const { tags, notes } = u.internal;
  const canChange = useCan("support");
  const canDeleteAny = useCan("admin");
  const me = useMe().data?.admin.email;
  const [tag, setTag] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<Internal["notes"][number] | null>(null);
  const path = `/users/${u.profile.id}`;
  const act = async (fn: () => Promise<Internal>, done: () => void) => {
    setBusy(true);
    try {
      onChanged(await fn());
      done();
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy(false);
  };
  const setTags = (next: string[]) => act(() => api.patch<Internal>(`${path}/tags`, { tags: next }), () => setTag(""));
  return (
    <Card title="Notes and tags">
      <div className="grid gap-4">
        <p className="dc-small dc-t2">Only the team sees these.</p>
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <Badge key={t}>
              {t}
              {canChange && (
                <button type="button" aria-label={`Remove the tag ${t}`} disabled={busy} onClick={() => void setTags(tags.filter((x) => x !== t))}>
                  <X aria-hidden="true" className="size-3" />
                </button>
              )}
            </Badge>
          ))}
          {!canChange && tags.length === 0 && <span className="dc-t2">No tags</span>}
          {canChange && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (tag.trim()) void setTags([...tags, tag.trim()]);
              }}
            >
              <input aria-label="New tag" className="dc-input !h-7 !w-32" maxLength={30} placeholder="Add a tag" value={tag} onChange={(e) => setTag(e.target.value)} />
              <button type="submit" disabled={busy || !tag.trim()} className="dc-btn dc-btn-secondary dc-btn-sm">
                Add
              </button>
            </form>
          )}
        </div>
        {notes.map((n) => (
          <div key={n.id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="whitespace-pre-wrap break-words">{n.text}</p>
              <p className="dc-small dc-t3">
                {n.by}, <When at={n.at} />
              </p>
            </div>
            {(canDeleteAny || (canChange && n.by === me)) && (
              <button type="button" aria-label="Delete this note" className="dc-btn dc-btn-ghost dc-btn-sm dc-btn-icon" onClick={() => setDeleting(n)}>
                <Trash2 aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {!canChange && notes.length === 0 && <p className="dc-t2">No notes</p>}
        {canChange && (
          <form
            className="grid justify-items-start gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) void act(() => api.post<Internal>(`${path}/notes`, { text: note.trim() }), () => setNote(""));
            }}
          >
            <textarea aria-label="New note" className="dc-textarea !min-h-[64px]" maxLength={2000} placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="submit" disabled={busy || !note.trim()} className="dc-btn dc-btn-secondary dc-btn-sm">
              Add note
            </button>
          </form>
        )}
      </div>
      {deleting && (
        <ActionDialog
          onClose={() => setDeleting(null)}
          onDone={() => undefined}
          spec={{
            title: "Delete the note",
            intro: <span className="whitespace-pre-wrap break-words">{deleting.text}</span>,
            confirm: "Delete",
            danger: true,
            reason: false,
            run: async () => {
              onChanged(await api.delete<Internal>(`${path}/notes/${deleting.id}`));
              return "Note deleted";
            },
          }}
        />
      )}
    </Card>
  );
}

function Received({ mail }: { mail: UserDetail["received"] }) {
  return (
    <Card title="Emails from them" flush>
      {mail.length === 0 ? (
        <Empty compact title="Nothing from their address in the mailbox" />
      ) : (
        <ul className="divide-y divide-[var(--c-border)]">
          {mail.map((m) => (
            <li key={m.id}>
              <Link prefetch={false} href={`/inbox?source=mail&open=mail:${m.id}`} className="block px-4 py-3 hover:bg-[var(--c-surface-2)]">
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate font-medium">{m.subject}</span>
                  <span className="dc-small dc-t2"><When at={m.at} /></span>
                </span>
                <span className="mt-0.5 block truncate dc-small dc-t2">{m.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Overview({ u, onNotes }: { u: UserDetail; onNotes: (internal: Internal) => void }) {
  const p = u.profile;
  const methods = [p.signInMethods.password && "Password", p.signInMethods.google && "Google", p.signInMethods.apple && "Apple"].filter(Boolean).join(", ");
  return (
    <>
      <Card title="Profile">
        <Facts
          items={[
            ["Name", p.name],
            ["Email", p.email],
            ["User ID", <span key="id" className="dc-mono">{p.id}</span>],
            ["Signed up", <When key="t1" at={p.createdAt} />],
            ["Status", words(p.status)],
            ...(p.adminRole ? [["Portal role", ROLE_NAME[p.adminRole]] as [string, string]] : []),
            ["Email verified", p.verified ? "Yes" : "No"],
            ["Updates by email", p.productUpdates ? "Turned on" : "Off"],
            ["Signs in with", methods || "Nothing set"],
            ["Products used", p.products.map((x) => PRODUCT_NAME[x]).join(", ") || "None yet"],
            ["Onboarding", p.onboarding.completed ? "Completed" : "Not completed"],
            ...(p.onboarding.creatorType ? [["Creator type", p.onboarding.creatorType] as [string, string]] : []),
            ...(p.pendingDeletion ? [["Deletion", `Asked ${fmtDate(p.pendingDeletion.requestedAt)}, runs ${fmtTime(p.pendingDeletion.scheduledFor)}`] as [string, string]] : []),
          ]}
        />
      </Card>
      <Notes u={u} onChanged={onNotes} />
      <TableCard
        title="Signed-in devices"
        head={["Device", "Place", "Signed in", "Last active"]}
        empty="Not signed in anywhere"
        rows={u.sessions.map((s) => [
          [s.browser, s.os].filter(Boolean).join(" on ") || s.device,
          [s.place?.city, s.place?.country].filter(Boolean).join(", ") || null,
          <When key="t2" at={s.signedInAt} />,
          <When key="t3" at={s.lastActiveAt} as="ago" />,
        ])}
      />
    </>
  );
}

function Perceptos({ u, reload }: { u: UserDetail; reload: () => void }) {
  const { account: a, keys, usage, requests, pipelines, reservations } = u.perceptos;
  return (
    <>
      <Card title="Plan and credits" action={<PerceptosActions u={u} onChanged={reload} />}>
        {a ? (
          <div className="grid gap-4">
            <div>
              <p className="mb-1.5 dc-small dc-t2">
                {num(a.usedCredits)} of {num(a.monthlyCredits)} credits used, {num(a.creditsLeft)} left
              </p>
              <Meter value={Math.max(0, a.usedCredits + a.reservedCredits)} max={a.monthlyCredits} label="Credits used" />
            </div>
            <Facts
              items={[
                ["Plan", a.plan],
                ["Billing", a.billedBy === "paystack" ? `Paystack, ${words(a.planStatus)}` : "Not billed"],
                ["Changes to", a.pendingPlan && words(a.pendingPlan)],
                ["Period ends", <When key="t4" at={a.periodEnd} as="date" />],
                ["On hold", `${num(a.reservedCredits)} credits`],
                ["Video beta", a.videoBeta ? "On" : "Off"],
                ["Card", a.card && `${words(a.card.brand ?? "Card")} •••• ${a.card.last4}`],
                ["Pipelines", num(pipelines)],
              ]}
            />
          </div>
        ) : (
          <Empty compact title="They haven't opened PerceptOS yet" />
        )}
      </Card>
      <TableCard
        title="API keys"
        head={["Name", "Key", "Status", "Scopes", "Last used", "Created", "Revoke"]}
        empty="No API keys"
        rows={keys.map((k) => [k.name, <span key="k" className="dc-mono">{`${k.prefix}…${k.lastFour}`}</span>, <StateBadge key="s" value={k.status} />, k.scopes?.join(", ") ?? "All tasks", <When key="t5" at={k.lastUsed} as="ago" />, <When key="t6" at={k.createdAt} as="date" />, <KeyRevoke key="r" k={k} onChanged={reload} />])}
      />
      <TableCard
        title={`Usage, last ${usage.days} days: ${num(usage.totals.succeeded + usage.totals.failed)} requests, ${num(usage.totals.credits)} credits`}
        head={["Endpoint", "Calls", "Errors", "Credits", "p50", "p95"]}
        empty="No requests in the last 30 days"
        rows={usage.byEndpoint.map((e) => [e.endpoint, num(e.calls), num(e.errors), num(e.credits), ms(e.p50Ms), ms(e.p95Ms)])}
      />
      {reservations.length > 0 && (
        <TableCard
          title="Credits on hold"
          head={["Started", "Endpoint", "Key", "Credits", "Released by"]}
          empty="Nothing is on hold"
          rows={reservations.map((h) => [<When key="t7" at={h.createdAt} />, h.endpoint, h.key, num(h.credits), <When key="t8" at={h.expiresAt} />])}
        />
      )}
      <TableCard
        title="Last requests"
        action={
          <Link prefetch={false} href={`/perceptos?user=${u.profile.id}`} className="dc-btn dc-btn-ghost dc-btn-sm">
            See all
          </Link>
        }
        head={["Time", "Endpoint", "Status", "Key", "Latency", "Credits"]}
        empty="No requests in the last 30 days"
        rows={requests.map((r) => [
          <When key="t9" at={r.createdAt} />,
          r.task ? `${r.endpoint} · ${r.task}` : r.endpoint,
          <Badge key="s" tone={r.status < 400 ? "ok" : "danger"}>{`${r.status}${r.errorType ? ` ${r.errorType}` : ""}`}</Badge>,
          r.key,
          ms(r.latencyMs),
          num(r.credits),
        ])}
      />
    </>
  );
}

function Chatterly({ u }: { u: UserDetail }) {
  const { account: a, counts, shows, episodes, sessions, usage } = u.chatterly;
  return (
    <>
      <Card title="Plan and credits">
        {a ? (
          <Facts
            items={[
              ["Plan", a.plan],
              ["Status", words(a.planStatus)],
              ["Changes to", a.pendingPlan && words(a.pendingPlan)],
              ["Balance", `${num(a.balance)} credits`],
              ["From the plan", num(a.planCredits)],
              ["From top-ups", num(a.topupCredits)],
              ["Period ends", <When key="t10" at={a.periodEnd} as="date" />],
            ]}
          />
        ) : (
          <Empty compact title="No Chatterly credits account yet" />
        )}
      </Card>
      <TableCard title={`Shows (${num(counts.shows)})`} head={["Name", "Format", "Visibility", "Created"]} empty="No shows" rows={shows.map((s) => [s.name, words(s.format), words(s.visibility), <When key="t11" at={s.createdAt} as="date" />])} />
      <TableCard
        title={`Episodes (${num(counts.episodes)})`}
        head={["Title", "Status", "Scheduled", "Started", "Ended", "Recording"]}
        empty="No episodes"
        rows={episodes.map((e) => [e.title, <StateBadge key="s" value={e.status} />, e.scheduledAt && <When key="t12" at={e.scheduledAt} />, e.startedAt && <When key="t13" at={e.startedAt} />, e.endedAt && <When key="t14" at={e.endedAt} />, words(e.recordingStatus)])}
      />
      <TableCard
        title={`Rehearsals (${num(counts.sessions)})`}
        head={["Started", "Mode", "Status", "Length", "Ended because"]}
        empty="No rehearsals"
        rows={sessions.map((s) => [<When key="t15" at={s.createdAt} />, words(s.mode), words(s.status), minutes(s.durationSec), s.endReason])}
      />
      <TableCard title={`Credits used, last ${usage.days} days`} head={["For", "Credits"]} empty="No credits used in the last 30 days" rows={usage.byKind.map((k) => [words(k.kind), num(k.credits)])} />
    </>
  );
}

const Payments = ({ u, reload }: { u: UserDetail; reload: () => void }) => (
  <TableCard
    title="Payments and receipts"
    head={["Date", "Product", "For", "Amount", "Status", "Paid with", "Receipt", "Reference", "Actions"]}
    empty="No payments"
    rows={u.payments.map((p) => [
      <When key="t16" at={p.paidAt ?? p.createdAt} />,
      PRODUCT_NAME[p.product],
      `${p.item}${p.origin === "renewal" ? " (renewal)" : ""}`,
      <span key="a">
        {p.display} {p.mode === "test" && <Badge tone="warn">Test</Badge>}
      </span>,
      <span key="s" title={p.failureReason ?? undefined}>
        <StateBadge value={p.status} />
      </span>,
      p.method,
      p.receipt && `${p.receipt.number}${p.receipt.sentAt ? `, sent ${fmtDate(p.receipt.sentAt)}` : ", not sent"}`,
      <span key="r" className="dc-mono">{p.reference}</span>,
      <PaymentActions key="x" p={p} onChanged={reload} />,
    ])}
  />
);

const History = ({ u }: { u: UserDetail }) => (
  <>
    <TableCard title="Activity" head={["Time", "What happened"]} empty="No activity" rows={u.activity.map((a) => [<When key="t17" at={a.at} />, a.summary])} />
    <TableCard
      title="Admin actions and views"
      head={["Time", "Who", "Action", "Before", "After", "Reason"]}
      empty="None"
      rows={u.audit.map((a) => [<When key="t18" at={a.at} />, a.by, words(a.action), json(a.before), json(a.after), a.reason])}
    />
  </>
);

export function UserView({ id }: { id: string }) {
  // Every read of this page is audited, so it loads once per visit.
  const { data: u, error, mutate } = useSWR(`/users/${encodeURIComponent(id)}`, (p: string) => api.get<UserDetail>(p), { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false });
  const f = useFilters();
  const asked = f.get("tab");
  const tab: Tab = asked in TAB_NAME ? (asked as Tab) : "overview";
  const setTab = (t: Tab) => f.replace({ tab: t === "overview" ? "" : t });
  const canEmail = useCan("support");
  const [writing, setWriting] = useState(false);

  const back = (
    <Link prefetch={false} href="/users" className="mb-3 inline-flex items-center gap-1.5 dc-small dc-t2 hover:text-[var(--c-text)]">
      <ArrowLeft aria-hidden="true" className="size-3.5" /> Users
    </Link>
  );
  if (error) return <>{back}<ErrorNote error={error} onRetry={() => void mutate()} /></>;
  if (!u) return <>{back}<Skeleton className="mb-5 h-8 w-56" /><div className="grid gap-4"><ListSkeleton rows={4} /><ListSkeleton rows={4} /></div></>;
  const p = u.profile;
  const reload = () => void mutate();
  return (
    <>
      {back}
      <PageHeader
        title={p.name ?? p.email}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {p.email} <StatusBadges status={p.status} verified={p.verified} admin={p.admin} pendingDeletion={p.pendingDeletion?.scheduledFor} />
          </span>
        }
        actions={
          <>
            {canEmail && (
              <button type="button" className="dc-btn dc-btn-primary" onClick={() => setWriting(true)}>
                <Mail aria-hidden="true" /> Email
              </button>
            )}
            <AccountMenu u={u} onChanged={reload} />
          </>
        }
      />
      <div className="mb-4 max-w-full overflow-x-auto">
        <Segmented
          label="Section"
          value={tab}
          onChange={setTab}
          options={[
            { value: "overview", label: "Overview" },
            { value: "perceptos", label: "PerceptOS" },
            { value: "chatterly", label: "Chatterly" },
            { value: "payments", label: `Payments${u.payments.length ? ` ${u.payments.length}` : ""}` },
            { value: "emails", label: `Emails${u.emails.length + u.received.length ? ` ${u.emails.length + u.received.length}` : ""}` },
            { value: "history", label: "History" },
          ]}
        />
      </div>
      <div className="grid grid-cols-1 gap-4">
        <ErrorBoundary key={tab} name={`${TAB_NAME[tab]} tab`} resetKey={u} onRetry={reload}>
          {tab === "overview" && <Overview u={u} onNotes={(internal) => void mutate((old) => old && { ...old, internal }, { revalidate: false })} />}
          {tab === "perceptos" && <Perceptos u={u} reload={reload} />}
          {tab === "chatterly" && <Chatterly u={u} />}
          {tab === "payments" && <Payments u={u} reload={reload} />}
          {tab === "emails" && (
            <>
              <EmailList emails={u.emails} />
              <Received mail={u.received} />
            </>
          )}
          {tab === "history" && <History u={u} />}
        </ErrorBoundary>
      </div>
      {writing && <Compose to={{ userId: p.id }} onClose={() => setWriting(false)} onSent={() => { setTab("emails"); void mutate(); }} />}
    </>
  );
}
