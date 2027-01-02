"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Mail, MailOpen } from "lucide-react";
import useSWR, { useSWRConfig } from "swr";
import { Compose } from "@/components/compose";
import { EmailList } from "@/components/emails";
import { Pager } from "@/components/pager";
import { SearchBox } from "@/components/search";
import { Facts } from "@/components/table";
import { toast } from "@/components/toast";
import { ago, Badge, Card, Empty, ErrorNote, fmtTime, PageHeader, Segmented, Skeleton, When } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { SOURCE_NAME, words } from "@/lib/labels";
import type { InboxCounts, InboxDetail, InboxRow, InboxSource, Page } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const SOURCES = Object.keys(SOURCE_NAME) as InboxSource[];
const titleOf = (r: InboxRow) => r.name ?? r.meta.url ?? r.email ?? "No name";

function Detail({ row, onChanged }: { row: { source: InboxSource; id: string }; onChanged: () => void }) {
  const path = `/inbox/${row.source}/${row.id}`;
  // Audited, like a user's page: one read per opening.
  const { data: m, error, mutate } = useSWR(path, (p: string) => api.get<InboxDetail>(p), { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const opened = useRef(false);

  const change = async (body: { read?: boolean; replied?: boolean; note?: string }) => {
    setBusy(true);
    try {
      const next = await api.patch<InboxRow>(path, body);
      await mutate((old) => old && { ...old, ...next }, { revalidate: false });
      if (body.note) setNote("");
      onChanged();
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy(false);
  };

  // Opening a message marks it read, once.
  useEffect(() => {
    if (!m || opened.current) return;
    opened.current = true;
    if (m.readAt || m.source === "guests") return;
    api
      .patch<InboxRow>(path, { read: true })
      .then((next) => {
        void mutate((old) => old && { ...old, ...next }, { revalidate: false });
        onChanged();
      })
      .catch((e) => toast(errorText(e), "error"));
  }, [m, path, mutate, onChanged]);

  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!m) return <Skeleton className="h-72" />;
  const x = m.meta;
  const facts: [string, React.ReactNode][] = [
    ["Received", <When key="t1" at={m.createdAt} />],
    ["Email", m.email ?? m.user?.email],
    ...(x.company ? [["Company", x.company] as [string, string]] : []),
    ...(x.from ? [["Came from", x.from] as [string, string]] : []),
    ...(m.source === "newsletter" ? [["Consent", x.unsubscribedAt ? `Unsubscribed ${fmtTime(x.unsubscribedAt)}` : x.consent ? "Agreed to updates" : "No consent"] as [string, string]] : []),
    ...(m.source === "hub" ? ([["Link", <span key="u" className="break-all">{x.url}</span>], ["Suggested", `${x.count} time(s)`], ["Review", <Link key="r" prefetch={false} className="underline underline-offset-2" href={`/hub${x.review === "pending" ? "" : `?status=${x.review}`}`}>{x.review === "pending" ? "Waiting" : words(x.review ?? "")}</Link>]] as [string, React.ReactNode][]) : []),
    ...(m.source === "guests"
      ? ([["Our email", `${words(x.kind ?? "")}, ${x.sendStatus}`], ["Invited by", <Link key="h" prefetch={false} className="underline underline-offset-2" href={`/users/${x.hostId}`}>Host&apos;s account</Link>]] as [string, React.ReactNode][])
      : []),
    ...(m.user ? [["Account", <Link key="a" prefetch={false} className="underline underline-offset-2" href={`/users/${m.user.id}`}>{m.user.name ?? m.user.email}</Link>] as [string, React.ReactNode]] : []),
  ];
  return (
    <div className="grid grid-cols-1 gap-4">
      <Card
        title={titleOf(m)}
        action={
          m.canReply && (
            <button type="button" className="dc-btn dc-btn-primary dc-btn-sm" onClick={() => setWriting(true)}>
              <Mail aria-hidden="true" /> Reply
            </button>
          )
        }
      >
        <div className="grid gap-4">
          {m.text && <p className="whitespace-pre-wrap break-words text-[15px]">{m.text}</p>}
          <Facts items={facts} />
          {m.source === "guests" && <p className="dc-small dc-t2">A Chatterly host invited this person. They never wrote to us, so there&apos;s no reply from here.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => void change({ read: !m.readAt })}>
              <MailOpen aria-hidden="true" /> {m.readAt ? "Mark unread" : "Mark read"}
            </button>
            <button type="button" disabled={busy} className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => void change({ replied: !m.repliedAt })}>
              <Check aria-hidden="true" /> {m.repliedAt ? "Mark not replied" : "Mark replied"}
            </button>
          </div>
        </div>
      </Card>
      <Card title="Notes">
        <div className="grid gap-3">
          {m.notes.map((n, i) => (
            <div key={i}>
              <p className="whitespace-pre-wrap break-words">{n.text}</p>
              <p className="dc-small dc-t3">
                {n.by}, <When at={n.at} />
              </p>
            </div>
          ))}
          <form
            className="grid justify-items-start gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) void change({ note: note.trim() });
            }}
          >
            <textarea aria-label="New note" className="dc-textarea !min-h-[64px]" maxLength={2000} placeholder="Only admins see notes" value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="submit" disabled={busy || !note.trim()} className="dc-btn dc-btn-secondary dc-btn-sm">
              Add note
            </button>
          </form>
        </div>
      </Card>
      {m.canReply && <EmailList emails={m.emails} title="Emails to them" />}
      {writing && (
        <Compose
          to={row}
          onClose={() => setWriting(false)}
          onSent={() => {
            void mutate();
            onChanged();
          }}
        />
      )}
    </div>
  );
}

export function InboxView() {
  const f = useFilters();
  const { mutate: refresh } = useSWRConfig();
  const source = (SOURCES as string[]).includes(f.get("source")) ? (f.get("source") as InboxSource) : "contact";
  const params = new URLSearchParams(f.search);
  params.set("source", source);
  params.delete("open");
  const open = f.get("open");
  const counts = useSWR("/inbox/counts", (p: string) => api.get<InboxCounts>(p), { revalidateOnFocus: false });
  const { data, error, mutate } = useSWR(`/inbox?${params}`, (p: string) => api.get<Page<InboxRow>>(p), { keepPreviousData: true, revalidateOnFocus: false });
  // Opening one keeps the list's page.
  const show = (id: string) => f.set({ open: id, page: f.get("page") || undefined });

  return (
    <>
      <PageHeader title="Inbox" sub="What people sent from the websites and the apps." />
      <div className="mb-3 max-w-full overflow-x-auto">
        <Segmented
          label="Where from"
          value={source}
          onChange={(s) => f.set({ source: s, open: undefined, status: undefined, q: undefined })}
          options={SOURCES.map((s) => ({ value: s, label: `${SOURCE_NAME[s]}${counts.data?.sources[s].unread ? ` (${counts.data.sources[s].unread})` : ""}` }))}
        />
      </div>
      <div className="mb-3 grid max-w-lg grid-cols-[minmax(0,1fr)_140px] gap-3">
        <SearchBox key={source} value={f.get("q")} onChange={(q) => f.set({ q, open: undefined })} placeholder="Search" />
        <select aria-label="Status" className="dc-select" value={f.get("status")} onChange={(e) => f.set({ status: e.target.value, open: undefined })}>
          <option value="">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
        </select>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          {error ? (
            <ErrorNote error={error} onRetry={() => void mutate()} />
          ) : !data ? (
            <Skeleton className="h-72" />
          ) : (
            <>
              <Card flush>
                {data.items.length === 0 ? (
                  <Empty title={f.get("q") || f.get("status") ? "Nothing matches" : "Nothing here yet"} />
                ) : (
                  <ul className="divide-y divide-[var(--c-border)]">
                    {data.items.map((r) => {
                      const unread = !r.readAt && r.source !== "guests";
                      return (
                        <li key={r.id}>
                          <button type="button" onClick={() => show(r.id)} aria-current={open === r.id || undefined} className="block w-full px-4 py-3 text-left hover:bg-[var(--c-surface-2)] aria-[current]:bg-[var(--c-surface-2)]">
                            <span className="flex items-center gap-2">
                              {unread && <span className="dc-dot text-[var(--c-chart-1)]" role="img" aria-label="Unread" />}
                              <span className={`min-w-0 flex-1 truncate ${unread ? "font-semibold" : "font-medium"}`}>{titleOf(r)}</span>
                              {r.repliedAt && <Badge tone="ok">Replied</Badge>}
                              <span className="shrink-0 dc-small dc-t3"><When at={r.createdAt} as="ago" /></span>
                            </span>
                            <span className="mt-0.5 block truncate dc-small dc-t2">{r.text ?? (r.name ? r.email : (r.meta.from ?? ""))}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
              <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => f.set({ page: p > 1 ? String(p) : undefined, open: undefined })} />
            </>
          )}
        </div>
        {open ? (
          <Detail
            key={`${source}:${open}`}
            row={{ source, id: open }}
            onChanged={() => {
              void mutate();
              void refresh("/inbox/counts");
            }}
          />
        ) : (
          <Card className="max-lg:hidden">
            <Empty title="Pick a message to read it" />
          </Card>
        )}
      </div>
    </>
  );
}
