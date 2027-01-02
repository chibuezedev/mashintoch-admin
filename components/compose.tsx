"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import useSWR from "swr";
import { toast } from "@/components/toast";
import { Dialog, ErrorNote, Skeleton } from "@/components/ui";
import { api, ApiError, query } from "@/lib/api";
import type { Draft, EmailRow } from "@/lib/types";

export type Target = { userId: string } | { source: string; id: string };

/** One email to one person: pick a template, edit, preview, send. */
export function Compose({ to, onClose, onSent }: { to: Target; onClose: () => void; onSent: () => void }) {
  const draft = useSWR(`/emails/draft${query(to)}`, (p: string) => api.get<Draft>(p), { revalidateOnFocus: false, revalidateIfStale: false });
  const [template, setTemplate] = useState("");
  const [typed, setSubject] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [quoting, setQuoting] = useState(true);
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  // One key per email: pressing Send twice, or again after a lost answer,
  // still sends it once.
  const [key, setKey] = useState(() => crypto.randomUUID());

  const d = draft.data;
  const subject = typed ?? d?.subject ?? "";
  const message = quoting && d?.quote ? `${body.trim()}\n\n${d.quote}` : body;

  const pick = (id: string) => {
    const t = draft.data?.templates.find((x) => x.id === id);
    if (t && body.trim() && body !== draft.data?.templates.find((x) => x.id === template)?.body && !window.confirm("Replace what you've written with the template?")) return;
    setTemplate(id);
    if (t) {
      setSubject(t.subject);
      setBody(t.body);
    }
  };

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
  const preview = () => run(async () => setHtml((await api.post<{ html: string }>("/emails/preview", { subject, body: message })).html));
  const send = () =>
    run(async () => {
      try {
        const { email } = await api.post<{ email: EmailRow }>("/emails", { to, subject, body: message, template: template || undefined, key });
        if (email.status !== "sent") throw new ApiError(0, "NOT_SENT", `This email is logged as ${email.status}. Check the person's email list before sending again.`);
        toast(`Sent to ${email.to}`);
        onSent();
        onClose();
      } catch (e) {
        // It failed for certain, so the next try is a new email.
        if (e instanceof ApiError && (e.status === 502 || e.code === "NOT_SENT")) setKey(crypto.randomUUID());
        throw e;
      }
    });

  const close = () => {
    const untouched = !body.trim() || body === d?.templates.find((t) => t.id === template)?.body;
    if (untouched || window.confirm("Discard this email?")) onClose();
  };
  const ready = Boolean(subject.trim() && body.trim()) && !busy;
  return (
    <Dialog
      wide
      locked={busy}
      title={html === null ? "Write an email" : "Preview"}
      onClose={close}
      footer={
        html === null ? (
          <button type="button" className="dc-btn dc-btn-primary" disabled={!ready} onClick={() => void preview()}>
            {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Preview
          </button>
        ) : (
          <>
            <button type="button" className="dc-btn dc-btn-secondary" disabled={busy} onClick={() => setHtml(null)}>
              Back to editing
            </button>
            <button type="button" className="dc-btn dc-btn-primary" disabled={!ready} onClick={() => void send()}>
              {busy ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />} Send to {d?.to.email}
            </button>
          </>
        )
      }
    >
      {draft.error ? (
        <ErrorNote error={draft.error} onRetry={() => void draft.mutate()} />
      ) : !d ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-3.5">
          <p className="dc-small dc-t2">
            To <strong className="text-[var(--c-text)]">{d.to.name ? `${d.to.name} (${d.to.email})` : d.to.email}</strong>
            <br />
            From {d.from}. Replies go to {d.replyTo}.
          </p>
          {html === null ? (
            <>
              <label className="dc-field">
                <span className="dc-label">Template</span>
                <select className="dc-select" value={template} onChange={(e) => pick(e.target.value)}>
                  <option value="">Blank</option>
                  {d.templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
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
                <textarea className="dc-textarea !min-h-[240px]" maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />
              </label>
              {d.quote && (
                <label className="flex items-start gap-2">
                  <input type="checkbox" className="mt-1" checked={quoting} onChange={(e) => setQuoting(e.target.checked)} />
                  Include their message below yours
                </label>
              )}
            </>
          ) : (
            <>
              <p>
                <span className="dc-label">Subject</span>
                <br />
                <strong>{subject}</strong>
              </p>
              {/* No scripts, no links out: the sandbox allows nothing. */}
              <iframe title="Email preview" sandbox="" srcDoc={html} className="h-[420px] w-full rounded-[var(--r-md)] border border-[var(--c-border)] bg-white" />
            </>
          )}
          {error !== null && <ErrorNote error={error} />}
        </div>
      )}
    </Dialog>
  );
}
