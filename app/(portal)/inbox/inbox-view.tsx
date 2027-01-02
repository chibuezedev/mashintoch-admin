"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, ArrowLeft, Check, Download, Mail, MailOpen } from "lucide-react";
import useSWR, { useSWRConfig } from "swr";
import { Compose } from "@/components/compose";
import { MailBody } from "@/components/mail-html";
import { EmailList } from "@/components/emails";
import { Pager } from "@/components/pager";
import { SearchBox } from "@/components/search";
import { Facts } from "@/components/table";
import { toast } from "@/components/toast";
import { Badge, Card, Empty, ErrorNote, fmtTime, ListSkeleton, PageHeader, Segmented, Skeleton, When } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useCan } from "@/lib/role";
import { SOURCE_NAME, words } from "@/lib/labels";
import type { InboxCounts, InboxDetail, InboxRow, InboxSource, Page } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const SOURCES = Object.keys(SOURCE_NAME) as InboxSource[];
const titleOf = (r: InboxRow) => r.name ?? r.meta.url ?? r.email ?? "No name";
const size = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);

function Attachments({ m }: { m: InboxDetail }) {
  const files = m.meta.attachments ?? [];
  if (!files.length) return null;
  const download = async (i: number) => {
    try {
      const { url } = await api.get<{ url: string }>(`/inbox/mail/${m.id}/attachments/${i}`);
      // The link makes the browser download it, so this page stays.
      window.location.assign(url);
    } catch (e) {
      toast(errorText(e), "error");
    }
  };
  return (
    <ul className="grid gap-2" aria-label="Attachments">
      {files.map((a, i) => (
        <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 break-all">{a.name}</span>
          <span className="dc-small dc-t2">{size(a.size)}</span>
          {a.kept ? (
            <button type="button" className="dc-btn dc-btn-ghost dc-btn-sm" onClick={() => void download(i)} aria-label={`Download ${a.name}`}>
              <Download aria-hidden="true" /> Download
            </button>
          ) : (
            <span className="dc-small dc-t2">Over 10 MB, so it wasn&apos;t kept. It&apos;s in Gmail.</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Detail({ row, onChanged, onClose }: { row: { source: InboxSource; id: string }; onChanged: () => void; onClose: () => void }) {
  const path = `/inbox/${row.source}/${row.id}`;
  // Audited, like a user's page: one read per opening.
  const { data: m, error, mutate } = useSWR(path, (p: string) => api.get<InboxDetail>(p), { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const opened = useRef(false);
  const canChange = useCan("support");

  const change = async (body: { read?: boolean; replied?: boolean; archived?: boolean; note?: string }) => {
    setBusy(true);
    try {
      const next = await api.patch<InboxRow>(path, body);
      await mutate((old) => old && { ...old, ...next }, { revalidate: false });
      if (body.note) setNote("");
      onChanged();
      if (body.archived !== undefined) toast(body.archived ? "Archived" : "Back in the inbox");
      if (body.archived) onClose();
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy(false);
  };

  // Opening a message marks it read, once.
  useEffect(() => {
    if (!m || !canChange || opened.current) return;
    opened.current = true;
    if (m.readAt || m.source === "guests") return;
    api
      .patch<InboxRow>(path, { read: true })
      .then((next) => {
        void mutate((old) => old && { ...old, ...next }, { revalidate: false });
        onChanged();
      })
      .catch((e) => toast(errorText(e), "error"));
  }, [m, canChange, path, mutate, onChanged]);

  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!m) return <Skeleton className="h-72" />;
  const x = m.meta;
  const facts: [string, React.ReactNode][] = [
    ["Received", <When key="t1" at={m.createdAt} />],
    [m.source === "mail" ? "From" : "Email", m.email ?? m.user?.email],
    ...(x.to?.length ? [["To", x.to.join(", ")] as [string, string]] : []),
    ...(x.cc?.length ? [["Cc", x.cc.join(", ")] as [string, string]] : []),
    ...(x.replyTo && x.replyTo !== m.email ? [["Replies go to", x.replyTo] as [string, string]] : []),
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
        title={x.subject ?? titleOf(m)}
        action={
          m.canReply && canChange && (
            <button type="button" className="dc-btn dc-btn-primary dc-btn-sm" onClick={() => setWriting(true)}>
              <Mail aria-hidden="true" /> Reply
            </button>
          )
        }
      >
        <div className="grid gap-4">
          {m.source === "mail" ? (
            <>
              <Facts items={facts} />
              {m.user && <p className="dc-small dc-t2">Linked by its From address, which can be faked. Check before acting on a request about the account.</p>}
              <MailBody html={m.html} text={m.text} />
              <Attachments m={m} />
            </>
          ) : (
            <>
              {m.text && <p className="whitespace-pre-wrap break-words text-[15px]">{m.text}</p>}
              <Facts items={facts} />
            </>
          )}
          {m.source === "guests" && <p className="dc-small dc-t2">A Chatterly host invited this person. They never wrote to us, so there&apos;s no reply from here.</p>}
          <div className={canChange ? "flex flex-wrap gap-2" : "hidden"}>
            <button type="button" disabled={busy} className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => void change({ read: !m.readAt })}>
              <MailOpen aria-hidden="true" /> {m.readAt ? "Mark unread" : "Mark read"}
            </button>
            <button type="button" disabled={busy} className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => void change({ replied: !m.repliedAt })}>
              <Check aria-hidden="true" /> {m.repliedAt ? "Mark not replied" : "Mark replied"}
            </button>
            <button type="button" disabled={busy} className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => void change({ archived: !m.archivedAt })}>
              {m.archivedAt ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />} {m.archivedAt ? "Move to inbox" : "Archive"}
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
          {m.notes.length === 0 && !canChange && <p className="dc-t2">No notes</p>}
          <form
            className={canChange ? "grid justify-items-start gap-2" : "hidden"}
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

const isSource = (v: string): v is InboxSource => (SOURCES as string[]).includes(v);

export function InboxView() {
  const f = useFilters();
  const { mutate: refresh } = useSWRConfig();
  const chosen = f.get("source");
  const source = isSource(chosen) ? chosen : "all";
  const params = new URLSearchParams(f.search);
  params.set("source", source);
  params.delete("open");
  const open = f.get("open");
  const [from, id] = open.split(":");
  const picked = isSource(from) && id ? { source: from, id } : null;
  const counts = useSWR("/inbox/counts", (p: string) => api.get<InboxCounts>(p), { revalidateOnFocus: false });
  const { data, error, mutate } = useSWR(`/inbox?${params}`, (p: string) => api.get<Page<InboxRow>>(p), { keepPreviousData: true, revalidateOnFocus: false });
  const keepPage = { page: f.get("page") || undefined };
  const close = () => f.set({ open: undefined, ...keepPage });
  const badge = (n: number | undefined) => (n ? ` (${n})` : "");
  const filtered = Boolean(f.get("q") || f.get("status"));

  return (
    <>
      <PageHeader title="Inbox" sub="Email to the mailbox, and what people sent from the websites and the apps." />
      <div className={picked ? "max-lg:hidden" : ""}>
        <div className="mb-3 max-w-full overflow-x-auto">
          <Segmented
            label="Where from"
            value={source}
            onChange={(s) => f.set({ source: s === "all" ? undefined : s, open: undefined, status: undefined, q: undefined })}
            options={[{ value: "all" as const, label: `All${badge(counts.data?.unread)}` }, ...SOURCES.map((s) => ({ value: s, label: `${SOURCE_NAME[s]}${badge(counts.data?.sources[s]?.unread)}` }))]}
          />
        </div>
        <div className="mb-3 grid max-w-lg grid-cols-[minmax(0,1fr)_140px] gap-3">
          <SearchBox key={`${source}:${f.get("q") ? "set" : "empty"}`} value={f.get("q")} onChange={(q) => f.set({ q, open: undefined })} placeholder="Search" />
          <select aria-label="Status" className="dc-select" value={f.get("status")} onChange={(e) => f.set({ status: e.target.value, open: undefined })}>
            <option value="">All</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="replied">Replied</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={picked ? "max-lg:hidden" : ""}>
          {error ? (
            <ErrorNote error={error} onRetry={() => void mutate()} />
          ) : !data ? (
            <ListSkeleton />
          ) : (
            <>
              <Card flush>
                {data.items.length === 0 ? (
                  <Empty
                    title={filtered ? "Nothing matches" : "Nothing here yet"}
                    action={
                      filtered && (
                        <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => f.set({ q: undefined, status: undefined })}>
                          Clear filters
                        </button>
                      )
                    }
                  >
                    {source === "mail" && !filtered && "Email to the mailbox shows up here once forwarding is set up. docs/INBOUND_MAIL.md in the server has the steps."}
                  </Empty>
                ) : (
                  <ul className="divide-y divide-[var(--c-border)]">
                    {data.items.map((r) => {
                      const unread = !r.readAt && r.source !== "guests";
                      const key = `${r.source}:${r.id}`;
                      return (
                        <li key={key}>
                          <button type="button" onClick={() => f.set({ open: key, ...keepPage })} aria-current={open === key || undefined} className="block w-full px-4 py-3 text-left hover:bg-[var(--c-surface-2)] aria-[current]:bg-[var(--c-surface-2)]">
                            <span className="flex items-center gap-2">
                              {unread && <span className="dc-dot text-[var(--c-chart-1)]" role="img" aria-label="Unread" />}
                              <span className={`min-w-0 flex-1 truncate ${unread ? "font-semibold" : "font-medium"}`}>{titleOf(r)}</span>
                              {r.repliedAt && <Badge tone="ok">Replied</Badge>}
                              {source === "all" && <Badge>{SOURCE_NAME[r.source]}</Badge>}
                              <span className="shrink-0 dc-small dc-t3"><When at={r.createdAt} as="ago" /></span>
                            </span>
                            {r.meta.subject && <span className={`mt-0.5 block truncate ${unread ? "font-medium" : ""}`}>{r.meta.subject}</span>}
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
        {picked ? (
          <div>
            <button type="button" className="mb-3 inline-flex items-center gap-1.5 dc-small dc-t2 lg:hidden" onClick={close}>
              <ArrowLeft aria-hidden="true" className="size-3.5" /> Back to the list
            </button>
            <Detail
              key={open}
              row={picked}
              onClose={close}
              onChanged={() => {
                void mutate();
                void refresh("/inbox/counts");
                void refresh("/counts");
              }}
            />
          </div>
        ) : (
          <Card className="max-lg:hidden">
            <Empty title="Pick a message to read it" />
          </Card>
        )}
      </div>
    </>
  );
}
