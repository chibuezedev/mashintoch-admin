"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Mark } from "@/components/logo";
import { ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";
import { GOOGLE_ENABLED, renderGoogleButton } from "@/lib/google";
import type { Me } from "@/lib/types";

// Only a path on this site.
const nextPath = () => {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "/overview";
};

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const google = useRef<HTMLDivElement>(null);

  const signIn = async (path: string, body: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await api.post<Me>(path, body);
      router.replace(nextPath());
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  const latest = useRef(signIn);
  useEffect(() => {
    latest.current = signIn;
  });

  useEffect(() => {
    const el = google.current;
    if (!GOOGLE_ENABLED || !el) return;
    let dispose: (() => void) | undefined;
    let gone = false;
    renderGoogleButton(el, { onIdToken: (idToken) => void latest.current("/auth/google", { idToken }), onError: setError }, { text: "signin_with", width: el.clientWidth })
      .then((d) => (gone ? d() : (dispose = d)))
      .catch((e) => !gone && setError(e));
    return () => {
      gone = true;
      dispose?.();
    };
  }, []);

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 flex items-center gap-2.5">
          <Mark className="size-6" />
          <span className="font-display text-[15px] font-bold">Mashintoch Admin</span>
        </div>
        <div className="dc-card p-5">
          <h1 className="dc-title">Sign in</h1>
          <p className="dc-t2 mt-1">With your Mashintoch account. Only people on the team can sign in.</p>
          <form
            className="mt-5 grid gap-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              void signIn("/auth/login", { email: email.trim(), password });
            }}
          >
            <label className="dc-field">
              <span className="dc-label">Email</span>
              <input className="dc-input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="dc-field">
              <span className="dc-label">Password</span>
              <input className="dc-input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error !== null && <ErrorNote error={error} />}
            <button type="submit" disabled={busy} className="dc-btn dc-btn-primary">
              {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Sign in
            </button>
          </form>
          {GOOGLE_ENABLED && (
            <>
              <div className="my-4 flex items-center gap-3 dc-small dc-t3">
                <span className="h-px flex-1 bg-[var(--c-border)]" /> or <span className="h-px flex-1 bg-[var(--c-border)]" />
              </div>
              <div ref={google} className="flex h-11 items-center justify-center overflow-hidden" />
            </>
          )}
        </div>
        <p className="mt-4 dc-small dc-t3">You&apos;re signed out after 30 minutes without activity, and after 8 hours at most.</p>
      </div>
    </main>
  );
}
