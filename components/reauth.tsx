"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, ErrorNote } from "@/components/ui";
import { api, setConfirmIdentity } from "@/lib/api";
import { GOOGLE_ENABLED, renderGoogleButton } from "@/lib/google";

/** "Confirm it's you", shown whenever the API asks for it (lib/api.ts). */
export function Reauth() {
  const [ask, setAsk] = useState<((ok: boolean) => void) | null>(null);
  useEffect(() => {
    // Actions that arrive while it's open share the one answer.
    let open: Promise<boolean> | null = null;
    setConfirmIdentity(() => {
      open ??= new Promise<boolean>((resolve) => setAsk(() => resolve)).finally(() => {
        open = null;
        setAsk(null);
      });
      return open;
    });
    return () => setConfirmIdentity(null);
  }, []);
  return ask && <ReauthDialog done={ask} />;
}

function ReauthDialog({ done }: { done: (ok: boolean) => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const google = useRef<HTMLDivElement>(null);

  const check = async (body: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await api.post("/auth/reauth", body);
      done(true);
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  const latest = useRef(check);
  useEffect(() => {
    latest.current = check;
  });
  useEffect(() => {
    const el = google.current;
    if (!GOOGLE_ENABLED || !el) return;
    let dispose: (() => void) | undefined;
    let gone = false;
    renderGoogleButton(el, { onIdToken: (idToken) => void latest.current({ idToken }), onError: setError }, { text: "continue_with", width: el.clientWidth })
      .then((d) => (gone ? d() : (dispose = d)))
      .catch((e) => !gone && setError(e));
    return () => {
      gone = true;
      dispose?.();
    };
  }, []);

  return (
    <Dialog title="Confirm it's you" onClose={() => done(false)} locked={busy}>
      <form
        className="grid gap-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          void check({ password });
        }}
      >
        <p className="dc-t2">This changes someone&apos;s account or money. Once confirmed, you won&apos;t be asked again for 10 minutes.</p>
        <label className="dc-field">
          <span className="dc-label">Your password</span>
          <input data-autofocus className="dc-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error !== null && <ErrorNote error={error} />}
        <button type="submit" disabled={busy || !password} className="dc-btn dc-btn-primary">
          {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Confirm
        </button>
        {GOOGLE_ENABLED && <div ref={google} className="flex h-11 items-center justify-center overflow-hidden" />}
      </form>
    </Dialog>
  );
}
