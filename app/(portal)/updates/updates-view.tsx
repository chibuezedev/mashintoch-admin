"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { ActionDialog } from "@/components/action";
import { ListTable, useApi } from "@/components/list";
import { toast } from "@/components/toast";
import { Badge, Callout, Card, count, Dialog, ErrorNote, num, PageHeader, type Tone, When } from "@/components/ui";
import { api } from "@/lib/api";
import { useCan } from "@/lib/role";
import type { Audience, Campaign, Page } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

type List = Page<Campaign> & { audiences: Record<Audience, number> };
const AUDIENCE: Record<Audience, string> = { everyone: "Everyone who asked for updates", newsletter: "Newsletter and waitlist", users: "Users who turned updates on" };
const STATE: Record<Campaign["status"], [string, Tone]> = { sending: ["Sending", "warn"], done: ["Sent", "ok"], stopped: ["Stopped", "neutral"] };

function Writer({ audiences, onSent }: { audiences: Record<Audience, number> | undefined; onSent: () => void }) {
  const [audience, setAudience] = useState<Audience>("everyone");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [html, setHtml] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  // One key per email, so pressing Send twice sends it once.
  const [key, setKey] = useState(() => crypto.randomUUID());
  const people = audiences?.[audience] ?? 0;
  const written = Boolean(subject.trim() && body.trim()) && !busy;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  };
  return (
    <Card title="Write an update">
      <div className="grid max-w-[720px] gap-3.5">
        <label className="dc-field">
          <span className="dc-label">To</span>
          <select className="dc-select" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
            {(Object.keys(AUDIENCE) as Audience[]).map((a) => (
              <option key={a} value={a}>
                {AUDIENCE[a]} ({audiences ? num(audiences[a]) : "…"})
              </option>
            ))}
          </select>
        </label>
        <label className="dc-field">
          <span className="dc-label">Subject</span>
          <input className="dc-input" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="dc-field">
          <span className="dc-label">Message</span>
          <textarea className="dc-textarea !min-h-[180px]" maxLength={20_000} value={body} onChange={(e) => setBody(e.target.value)} />
          <span className="dc-small dc-t2">Plain text. A blank line starts a paragraph, and https links become links. The unsubscribe link is added for you.</span>
        </label>
        {error !== null && <ErrorNote error={error} />}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="dc-btn dc-btn-secondary" disabled={!written} onClick={() => void run(async () => setHtml((await api.post<{ html: string }>("/campaigns/preview", { subject, body })).html))}>
            {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Preview
          </button>
          <button type="button" className="dc-btn dc-btn-secondary" disabled={!written} onClick={() => void run(async () => toast(`Test sent to ${(await api.post<{ to: string }>("/campaigns/test", { subject, body })).to}`))}>
            Send me a test
          </button>
          <button type="button" className="dc-btn dc-btn-primary" disabled={!written || !people} onClick={() => setConfirming(true)}>
            <Send aria-hidden="true" /> Send to {count(people, "person", "people")}
          </button>
        </div>
      </div>
      {html !== null && (
        <Dialog wide title={subject} onClose={() => setHtml(null)}>
          {/* Sandboxed: the email's HTML can't run anything here. */}
          <iframe title="Email preview" sandbox="" srcDoc={html} className="h-[60vh] w-full rounded-[var(--r-md)] border bg-white" />
        </Dialog>
      )}
      {confirming && (
        <ActionDialog
          onClose={() => setConfirming(false)}
          onDone={onSent}
          spec={{
            title: `Send to ${count(people, "person", "people")}`,
            intro: `"${subject.trim()}" goes to: ${AUDIENCE[audience].toLowerCase()}. It takes about ${people < 90 ? count(people, "second") : count(Math.ceil(people / 60), "minute")}. You can stop it partway, but what's sent can't be called back.`,
            confirm: "Send",
            run: async (reason) => {
              await api.post("/campaigns", { audience, subject, body, key, reason });
              setSubject("");
              setBody("");
              setKey(crypto.randomUUID());
              return "Sending";
            },
          }}
        />
      )}
    </Card>
  );
}

function Stop({ c, onChanged }: { c: Campaign; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const canStop = useCan("admin");
  if (!canStop || c.status !== "sending") return null;
  return (
    <>
      <button type="button" className="dc-btn dc-btn-ghost dc-btn-sm" onClick={() => setOpen(true)}>
        Stop
      </button>
      {open && (
        <ActionDialog
          onClose={() => setOpen(false)}
          onDone={onChanged}
          spec={{ title: "Stop sending", intro: `About ${count(c.counts.waiting, "person", "people")} won't get it. It can't be started again.`, confirm: "Stop", danger: true, reason: false, run: async () => (await api.post(`/campaigns/${c.id}/stop`), "Stopped") }}
        />
      )}
    </>
  );
}

export function UpdatesView() {
  const f = useFilters();
  const page = f.get("page");
  const path = `/campaigns${page ? `?page=${page}` : ""}`;
  const { data, mutate } = useApi<List>(path);
  const reload = () => void mutate();
  const canSend = useCan("admin");
  return (
    <>
      <PageHeader title="Updates" sub="Email to people who asked for updates, and nobody else." />
      <div className="grid grid-cols-1 gap-4">
        {data && data.audiences.users === 0 && <Callout>No user has turned on updates yet. It&apos;s off by default, and only they can turn it on.</Callout>}
        {canSend && <Writer audiences={data?.audiences} onSent={reload} />}
        <div>
          <ListTable<Campaign, List>
            path={path}
            f={f}
            title={(d) => count(d.total, "update")}
            head={["Sent", "Subject", "To", "Status", "Delivered to Resend", "Skipped", "Failed", "By", "Stop"]}
            empty="Nothing sent yet"
            row={(c, changed) => [
              <When key="t1" at={c.createdAt} />,
              c.subject,
              AUDIENCE[c.audience],
              <Badge key="s" tone={STATE[c.status][1]}>{STATE[c.status][0]}</Badge>,
              `${num(c.counts.sent)} of ${num(c.counts.total)}`,
              num(c.counts.skipped),
              num(c.counts.failed),
              c.sentBy,
              <Stop key="x" c={c} onChanged={changed} />,
            ]}
          />
        </div>
      </div>
    </>
  );
}
