"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus, RotateCcw, X } from "lucide-react";
import { ActionDialog, type ActionSpec } from "@/components/action";
import { apiQuery, currentTab, FilterRow, SelectFilter, TabBar, TextFilter } from "@/components/filters";
import { ListTable, UserLink } from "@/components/list";
import { MenuButton } from "@/components/menu";
import { Badge, count, num, PageHeader, type Tone, When } from "@/components/ui";
import { api } from "@/lib/api";
import { words } from "@/lib/labels";
import { useCan } from "@/lib/role";
import type { HubCard, Suggestion } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const TABS: ["suggestions" | "models", string][] = [
  ["suggestions", "Suggested links"],
  ["models", "Models"],
];
const RATING: Record<string, Tone> = { Green: "ok", Amber: "warn", Red: "danger" };
const STATE: Record<string, Tone> = { pending: "warn", accepted: "ok", rejected: "neutral" };

function Review({ s, onChanged }: { s: Suggestion; onChanged: () => void }) {
  const canReview = useCan("admin");
  const [status, setStatus] = useState<Suggestion["status"] | null>(null);
  const [slug, setSlug] = useState(s.modelSlug ?? "");
  const [note, setNote] = useState("");
  const save = async (done: string) => {
    await api.patch(`/hub/suggestions/${s.id}`, { status, ...(status === "accepted" && { modelSlug: slug.trim() }), ...(status !== "pending" && note.trim() && { note: note.trim() }) });
    return done;
  };
  const noteField = (
    <label className="dc-field">
      <span className="dc-label">Note (optional, only admins see it)</span>
      <textarea className="dc-textarea !min-h-[64px]" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
    </label>
  );
  const specs: Record<Suggestion["status"], ActionSpec> = {
    accepted: {
      title: "Accept the suggestion",
      intro: "Check the licence and add the model first. Accepting links this suggestion to it.",
      confirm: "Accept",
      reason: false,
      ready: /^[^/\s]+\/[^/\s]+$/.test(slug.trim()),
      fields: (
        <>
          <label className="dc-field">
            <span className="dc-label">Model, as owner/name</span>
            <input className="dc-input" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </label>
          {noteField}
        </>
      ),
      run: () => save("Accepted"),
    },
    rejected: { title: "Reject the suggestion", intro: s.url, confirm: "Reject", reason: false, fields: noteField, run: () => save("Rejected") },
    pending: { title: "Reopen the suggestion", intro: "It goes back to waiting for review.", confirm: "Reopen", reason: false, run: () => save("Reopened") },
  };
  const icon = "size-4 dc-t2";
  if (!canReview) return null;
  return (
    <>
      <MenuButton
        label={`Review ${s.host}`}
        items={[
          ...(s.status !== "accepted" ? [{ label: "Accept", icon: <Check aria-hidden="true" className={icon} />, onSelect: () => setStatus("accepted") }] : []),
          ...(s.status !== "rejected" ? [{ label: "Reject", icon: <X aria-hidden="true" className={icon} />, onSelect: () => setStatus("rejected") }] : []),
          ...(s.status !== "pending" ? [{ label: "Reopen", icon: <RotateCcw aria-hidden="true" className={icon} />, onSelect: () => setStatus("pending") }] : []),
        ]}
      />
      {status && <ActionDialog spec={specs[status]} onClose={() => setStatus(null)} onDone={onChanged} />}
    </>
  );
}

export function HubView() {
  const f = useFilters();
  const tab = currentTab(f, TABS);
  const canAdd = useCan("admin");
  return (
    <>
      <PageHeader
        title="Hub"
        sub="Links people suggested, and the models listed in the PerceptOS Hub."
        actions={
          canAdd && (
            <Link prefetch={false} href="/hub/new" className="dc-btn dc-btn-primary">
              <Plus aria-hidden="true" /> Add a model
            </Link>
          )
        }
      />
      <TabBar f={f} tabs={TABS} label="Section" />
      {tab === "suggestions" && (
        <>
          <FilterRow>
            <SelectFilter f={f} name="status" label="Status" options={[["accepted", "Accepted"], ["rejected", "Rejected"], ["all", "All"]]} any="Waiting" />
          </FilterRow>
          <ListTable<Suggestion>
            path={`/hub/suggestions${apiQuery(f)}`}
            f={f}
            title={(d) => count(d.total, "link")}
            head={["Link", "From", "Times", "Date", "Status", "Review"]}
            empty="Nothing to review"
            row={(s, reload) => [
              <div key="l" className="min-w-[220px] max-w-[420px] whitespace-normal py-2">
                <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2">
                  {s.url}
                </a>
                {(s.note || s.reviewNote) && <p className="mt-0.5 dc-small dc-t2">{[s.note, s.reviewNote && `Review: ${s.reviewNote}`].filter(Boolean).join(" · ")}</p>}
              </div>,
              s.user ? <UserLink key="u" user={s.user} /> : "Not signed in",
              num(s.count),
              <When key="t1" at={s.createdAt} as="date" />,
              <span key="s">
                <Badge tone={STATE[s.status]}>{s.status === "pending" ? "Waiting" : words(s.status)}</Badge> {s.modelSlug && <Link prefetch={false} className="dc-small underline" href={`/hub/models/${s.modelSlug}`}>{s.modelSlug}</Link>}
              </span>,
              <Review key="r" s={s} onChanged={reload} />,
            ]}
          />
        </>
      )}
      {tab === "models" && (
        <>
          <FilterRow>
            <TextFilter f={f} name="q" placeholder="Name, task or tag" />
            <SelectFilter f={f} name="status" label="Kind" options={[["hosted", "Hosted"], ["external", "External"], ["discovery-only", "Discovery only"]]} />
            <SelectFilter f={f} name="rating" label="Licence rating" options={["Green", "Amber", "Red"].map((r) => [r, r])} />
            <SelectFilter f={f} name="listed" label="Listed" options={[["true", "Listed"], ["false", "Hidden"]]} />
          </FilterRow>
          <ListTable<HubCard>
            path={`/hub/models${apiQuery(f, { sort: "newest" })}`}
            f={f}
            title={(d) => count(d.total, "model")}
            head={["Model", "Task", "Kind", "Licence", "Runs", "Listed", "Changed"]}
            empty="No models match"
            row={(m) => [
              <Link key="m" prefetch={false} href={`/hub/models/${m.slug}`} className="block py-1.5">
                <span className="font-medium">{m.title}</span>
                <span className="block dc-small dc-t2">{m.slug}</span>
              </Link>,
              words(m.task),
              words(m.status.replace("-", " ")),
              <span key="l">
                <Badge tone={RATING[m.licence.rating]}>{m.licence.rating}</Badge> {m.licence.weights}
              </span>,
              [m.runs.cloud && "Cloud", m.runs.onDevice && "On device"].filter(Boolean).join(", ") || null,
              m.listed ? "Yes" : <Badge key="h">Hidden</Badge>,
              <When key="t2" at={m.updatedAt} as="date" />,
            ]}
          />
        </>
      )}
    </>
  );
}
