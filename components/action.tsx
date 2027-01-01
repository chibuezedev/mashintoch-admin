"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "@/components/toast";
import { Dialog, ErrorNote } from "@/components/ui";

export interface ActionSpec {
  title: string;
  /** What will happen, in plain words. */
  intro: React.ReactNode;
  confirm: string;
  danger?: boolean;
  /** Ask why. The API requires it wherever this is on. */
  reason?: boolean;
  /** Extra inputs, above the reason. */
  fields?: React.ReactNode;
  ready?: boolean;
  run: (reason: string) => Promise<string>;
}

/** Confirms one action, with a reason for the audit log. `run` answers what to say when it's done. */
export function ActionDialog({ spec, onClose, onDone }: { spec: ActionSpec; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const needsReason = spec.reason !== false;
  const ready = !busy && spec.ready !== false && (!needsReason || reason.trim().length >= 3);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      toast(await spec.run(reason.trim()));
      onDone();
      onClose();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  return (
    <Dialog title={spec.title} onClose={onClose} locked={busy}>
      <form
        className="grid gap-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) void submit();
        }}
      >
        <div className="dc-t2">{spec.intro}</div>
        {spec.fields}
        {needsReason && (
          <label className="dc-field">
            <span className="dc-label">Reason, for the audit log</span>
            <textarea className="dc-textarea !min-h-[64px]" maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        {error !== null && <ErrorNote error={error} />}
        <div className="flex justify-end gap-2">
          <button type="button" className="dc-btn dc-btn-secondary" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`dc-btn ${spec.danger ? "dc-btn-danger" : "dc-btn-primary"}`} disabled={!ready}>
            {busy && <Loader2 aria-hidden="true" className="animate-spin" />} {spec.confirm}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
