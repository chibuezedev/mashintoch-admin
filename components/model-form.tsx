"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "@/components/toast";
import { Callout, Card, ErrorNote, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useCan } from "@/lib/role";
import type { HubModel } from "@/lib/types";

// The fields of a Hub model. The API checks the licence rules
// (mashintoch-server/src/perceptos/hub.ts) and says what's wrong.

const TASKS = ["detect", "segment", "classify", "ocr", "face", "pose", "moderate", "depth", "embed"];
const FORMATS = ["onnx", "tflite", "task", "pt", "safetensors", "json", "yaml", "other"];
const EMPTY = {
  slug: "", title: "", summary: "", task: "detect", modality: "image", status: "discovery-only", registryId: "", runtime: "", params: "", tags: "", cardMd: "",
  weights: "", code: "", data: "", rating: "Green", reason: "", commercial: "check", licenceUrl: "",
  kind: "huggingface", url: "", repo: "", revision: "",
};
type Text = typeof EMPTY;
type FileRow = { name: string; url: string; sha256: string; sizeBytes: string; format: string };

const fromModel = (m: HubModel): Text => ({
  slug: m.slug, title: m.title, summary: m.summary, task: m.task, modality: m.modality, status: m.status, registryId: m.registryId ?? "", runtime: m.runtime ?? "",
  params: m.params === null ? "" : String(m.params), tags: m.tags.join(", "), cardMd: m.cardMd ?? "",
  weights: m.licence.weights, code: m.licence.code ?? "", data: m.licence.data ?? "", rating: m.licence.rating, reason: m.licence.reason, commercial: m.licence.commercial, licenceUrl: m.licence.url ?? "",
  kind: m.source.kind, url: m.source.url, repo: m.source.repo ?? "", revision: m.source.revision ?? "",
});

const whole = (v: string) => (v.trim() ? Number(v) : undefined);
// "" rather than leaving it out, so clearing a field on an edit clears it.
const clear = (v: string) => v.trim();

export function ModelForm({ model, onSaved }: { model?: HubModel; onSaved?: () => void }) {
  const router = useRouter();
  const canSave = useCan("admin");
  const [t, setT] = useState<Text>(model ? fromModel(model) : EMPTY);
  const [flags, setFlags] = useState({ gated: model?.licence.gated ?? false, cloud: model?.runs.cloud ?? false, onDevice: model?.runs.onDevice ?? false, listed: model?.listed ?? true });
  const [files, setFiles] = useState<FileRow[]>(model?.files.map((x) => ({ ...x, sizeBytes: x.sizeBytes === undefined ? "" : String(x.sizeBytes) })) ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const set = (k: keyof Text) => (e: { target: { value: string } }) => setT((old) => ({ ...old, [k]: e.target.value }));
  const field = (k: keyof Text, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="dc-field">
      <span className="dc-label">{label}</span>
      <input className="dc-input" value={t[k]} onChange={set(k)} {...props} />
    </label>
  );
  const choose = (k: keyof Text, label: string, options: string[]) => (
    <label className="dc-field">
      <span className="dc-label">{label}</span>
      <select className="dc-select" value={t[k]} onChange={set(k)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
  const flag = (k: keyof typeof flags, label: string) => (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={flags[k]} onChange={(e) => setFlags((old) => ({ ...old, [k]: e.target.checked }))} /> {label}
    </label>
  );
  const setFile = (i: number, k: keyof FileRow, v: string) => setFiles((old) => old.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = {
      ...(!model && { slug: t.slug.trim() }),
      title: t.title, summary: t.summary, task: t.task, modality: t.modality, status: t.status, registryId: clear(t.registryId), runtime: clear(t.runtime), params: whole(t.params) ?? null,
      tags: t.tags.split(",").map((x) => x.trim()).filter(Boolean), cardMd: clear(t.cardMd), listed: flags.listed,
      licence: { weights: t.weights, code: clear(t.code), data: clear(t.data), rating: t.rating, reason: t.reason, commercial: t.commercial, gated: flags.gated, url: t.licenceUrl.trim() || null },
      source: { kind: t.kind, url: t.url.trim(), repo: clear(t.repo), revision: clear(t.revision) },
      runs: { cloud: flags.cloud, onDevice: flags.onDevice },
      files: t.status === "discovery-only" ? [] : files.map((x) => ({ name: x.name.trim(), url: x.url.trim(), sha256: x.sha256.trim(), sizeBytes: whole(x.sizeBytes), format: x.format })),
    };
    try {
      if (model) {
        await api.patch(`/hub/models/${model.slug}`, body);
        toast("Saved");
        onSaved?.();
      } else {
        const made = await api.post<{ model: HubModel }>("/hub/models", body);
        toast("Model added");
        router.replace(`/hub/models/${made.model.slug}`);
      }
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  };

  const grid = "grid grid-cols-1 gap-3.5 sm:grid-cols-2";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Link prefetch={false} href="/hub?tab=models" className="mb-3 inline-flex items-center gap-1.5 dc-small dc-t2 hover:text-[var(--c-text)]">
        <ArrowLeft aria-hidden="true" className="size-3.5" /> Models
      </Link>
      <PageHeader title={model ? model.title : "Add a model"} sub={model ? `${model.slug}${model.updatedBy ? `, last changed by ${model.updatedBy}` : ""}` : "It shows in the public Hub as soon as it's saved, unless you turn off Listed."} />
      <div className="grid max-w-[860px] grid-cols-1 gap-4">
        <Card title="Model">
          <div className={grid}>
            {!model && field("slug", "Address, as owner/name", { required: true, placeholder: "acme/tiny-detect" })}
            {field("title", "Title", { required: true, maxLength: 120 })}
            {choose("task", "Task", TASKS)}
            {choose("modality", "Works on", ["image", "video", "document", "3d", "text"])}
            {field("params", "Parameters", { inputMode: "numeric", placeholder: "3000000" })}
            {field("tags", "Tags, separated by commas")}
            {field("runtime", "Runtime")}
            {field("registryId", "Registry ID (our own models)")}
            <label className="dc-field sm:col-span-2">
              <span className="dc-label">Summary</span>
              <textarea className="dc-textarea !min-h-[64px]" required maxLength={500} value={t.summary} onChange={set("summary")} />
            </label>
            <label className="dc-field sm:col-span-2">
              <span className="dc-label">Model card, in Markdown</span>
              <textarea className="dc-textarea" maxLength={50000} value={t.cardMd} onChange={set("cardMd")} />
            </label>
            {flag("listed", "Listed in the Hub")}
          </div>
        </Card>
        <Card title="Licence">
          <div className="grid gap-3.5">
            <Callout>Red or gated models can only be discovery only: a link, with no files and nothing to run. Cloud never runs Red.</Callout>
            <div className={grid}>
              {field("weights", "Weights licence", { required: true, placeholder: "Apache-2.0" })}
              {choose("rating", "Rating", ["Green", "Amber", "Red"])}
              {choose("commercial", "Commercial use", ["yes", "check", "no"])}
              {field("licenceUrl", "Link to the licence", { type: "url" })}
              {field("code", "Code licence")}
              {field("data", "Training data")}
              <label className="dc-field sm:col-span-2">
                <span className="dc-label">Why this rating</span>
                <textarea className="dc-textarea !min-h-[64px]" required maxLength={500} value={t.reason} onChange={set("reason")} />
              </label>
              {flag("gated", "Gated: the source asks people to accept terms")}
            </div>
          </div>
        </Card>
        <Card title="Source and files">
          <div className="grid gap-3.5">
            <div className={grid}>
              {choose("kind", "From", ["perceptos", "huggingface", "kaggle", "github", "url"])}
              {field("url", "Source link", { required: true, type: "url" })}
              {field("repo", "Repository")}
              {field("revision", "Revision or commit")}
              {choose("status", "Kind", ["hosted", "external", "discovery-only"])}
              <div className="flex items-end gap-5 pb-2">
                {flag("cloud", "Runs in Cloud")}
                {flag("onDevice", "Runs on device")}
              </div>
            </div>
            {t.status === "discovery-only" ? (
              <p className="dc-t2">A discovery-only model has no files.</p>
            ) : (
              <>
                {files.map((x, i) => (
                  <fieldset key={i} className="grid grid-cols-1 gap-3 rounded-[var(--r-md)] border p-3 sm:grid-cols-2">
                    <legend className="px-1 dc-label">File {i + 1}</legend>
                    {(
                      [
                        ["name", "Name"],
                        ["url", "Link, pinned to a commit or version"],
                        ["sha256", "SHA-256"],
                        ["sizeBytes", "Size in bytes"],
                      ] as const
                    ).map(([k, label]) => (
                      <label key={k} className="dc-field">
                        <span className="dc-label">{label}</span>
                        <input className="dc-input" required={k !== "sizeBytes"} value={x[k]} onChange={(e) => setFile(i, k, e.target.value)} />
                      </label>
                    ))}
                    <label className="dc-field">
                      <span className="dc-label">Format</span>
                      <select className="dc-select" value={x.format} onChange={(e) => setFile(i, "format", e.target.value)}>
                        {FORMATS.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="dc-btn dc-btn-ghost self-end justify-self-start" onClick={() => setFiles((old) => old.filter((_, j) => j !== i))}>
                      <Trash2 aria-hidden="true" /> Remove
                    </button>
                  </fieldset>
                ))}
                <button type="button" className="dc-btn dc-btn-secondary justify-self-start" onClick={() => setFiles((old) => [...old, { name: "", url: "", sha256: "", sizeBytes: "", format: "onnx" }])}>
                  <Plus aria-hidden="true" /> Add a file
                </button>
              </>
            )}
          </div>
        </Card>
        {error !== null && <ErrorNote error={error} />}
        <button type="submit" disabled={busy || !canSave} className="dc-btn dc-btn-primary justify-self-start">
          {busy && <Loader2 aria-hidden="true" className="animate-spin" />} {model ? "Save" : "Add the model"}
        </button>
      </div>
    </form>
  );
}
