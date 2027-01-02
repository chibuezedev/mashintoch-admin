"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useApi } from "@/components/list";
import { toast } from "@/components/toast";
import { Badge, Card, ErrorNote, ListSkeleton, PageHeader, When } from "@/components/ui";
import { api } from "@/lib/api";
import { useCan } from "@/lib/role";
import type { Template } from "@/lib/types";

function Editor({ t, onSaved }: { t: Template; onSaved: () => void }) {
  const canEdit = useCan("admin");
  const canPreview = useCan("support");
  const [subject, setSubject] = useState(t.subject);
  const [body, setBody] = useState(t.body);
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const changed = subject !== t.subject || body !== t.body;
  const filled = Boolean(subject.trim() && body.trim());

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
  const preview = () => run(async () => setHtml((await api.post<{ html: string }>("/emails/preview", { subject, body: `Hi Ada,\n\n${body.trim()}\n\nMashintoch` })).html));
  const save = () =>
    run(async () => {
      await api.patch(`/templates/${t.id}`, { subject, body });
      toast("Template saved");
      onSaved();
    });
  const reset = () => {
    if (!window.confirm("Put back the original wording?")) return;
    void run(async () => {
      await api.post(`/templates/${t.id}/reset`);
      toast("Original wording is back");
      onSaved();
    });
  };
  return (
    <Card title={t.name} action={t.edited && <Badge>Edited</Badge>}>
      <div className="grid gap-3.5">
        <label className="dc-field">
          <span className="dc-label">Subject</span>
          <input className="dc-input" maxLength={200} readOnly={!canEdit} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="dc-field">
          <span className="dc-label">Message</span>
          <textarea className="dc-textarea !min-h-[220px]" maxLength={10000} readOnly={!canEdit} value={body} onChange={(e) => setBody(e.target.value)} />
          <span className="dc-small dc-t2">The greeting and your name are added around it. You can change everything again before sending.</span>
        </label>
        {t.updatedAt && (
          <p className="dc-small dc-t2">
            Edited by {t.updatedBy}, <When at={t.updatedAt} />
          </p>
        )}
        {error !== null && <ErrorNote error={error} />}
        <div className="flex flex-wrap gap-2">
          {canPreview && (
            <button type="button" className="dc-btn dc-btn-secondary" disabled={busy || !filled} onClick={() => void preview()}>
              {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Preview
            </button>
          )}
          {canEdit && (
            <button type="button" className="dc-btn dc-btn-primary" disabled={busy || !changed || !filled} onClick={() => void save()}>
              Save
            </button>
          )}
          {canEdit && t.edited && (
            <button type="button" className="dc-btn dc-btn-ghost" disabled={busy} onClick={reset}>
              Use the original
            </button>
          )}
        </div>
        {html !== null && (
          <div>
            <p className="dc-label mb-1.5">Preview, as sent to someone called Ada</p>
            <iframe title="Email preview" sandbox="" srcDoc={html} className="h-[420px] w-full rounded-[var(--r-md)] border border-[var(--c-border)] bg-white" />
          </div>
        )}
      </div>
    </Card>
  );
}

export function TemplatesView() {
  const { data, error, mutate } = useApi<{ items: Template[] }>("/templates");
  const [id, setId] = useState("");
  const t = data?.items.find((x) => x.id === id) ?? data?.items[0];
  return (
    <>
      <PageHeader title="Email templates" sub="Starting points for one-to-one emails. Nothing is sent from here." />
      {error ? (
        <ErrorNote error={error} onRetry={() => void mutate()} />
      ) : !data || !t ? (
        <ListSkeleton rows={5} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
          <ul className="dc-card grid gap-0.5 p-2">
            {data.items.map((x) => (
              <li key={x.id}>
                <button type="button" className="dc-menu-item" data-active={x.id === t.id || undefined} aria-pressed={x.id === t.id} onClick={() => setId(x.id)}>
                  {x.name} {x.edited && <Badge className="ml-auto">Edited</Badge>}
                </button>
              </li>
            ))}
          </ul>
          <Editor key={`${t.id}:${t.updatedAt}`} t={t} onSaved={() => void mutate()} />
        </div>
      )}
    </>
  );
}
