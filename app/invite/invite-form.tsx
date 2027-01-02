"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import useSWR from "swr";
import { Mark } from "@/components/logo";
import { ErrorNote, Skeleton, When } from "@/components/ui";
import { api } from "@/lib/api";
import { GOOGLE_ENABLED, renderGoogleButton } from "@/lib/google";
import { ROLE_CAN, ROLE_NAME } from "@/lib/labels";
import type { Invite, Me } from "@/lib/types";

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

// The token is after the #, so it's never in a request for this page.
export function InviteForm() {
  const router = useRouter();
  const token = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => null);
  const { data: invite, error: bad } = useSWR(token ? ["invite", token] : null, () => api.post<Invite>("/auth/invite", { token }), { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false });
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const google = useRef<HTMLDivElement>(null);

  const accept = async (proof: { password: string } | { idToken: string }) => {
    setBusy(true);
    setError(null);
    try {
      await api.post<Me>("/auth/invite/accept", { token, ...proof });
      router.replace("/overview");
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  const latest = useRef(accept);
  useEffect(() => {
    latest.current = accept;
  });
  const ready = Boolean(invite);
  useEffect(() => {
    const el = google.current;
    if (!GOOGLE_ENABLED || !el || !ready) return;
    let dispose: (() => void) | undefined;
    let gone = false;
    renderGoogleButton(el, { onIdToken: (idToken) => void latest.current({ idToken }), onError: setError }, { text: "continue_with", width: el.clientWidth })
      .then((d) => (gone ? d() : (dispose = d)))
      .catch((e) => !gone && setError(e));
    return () => {
      gone = true;
      dispose?.();
    };
  }, [ready]);

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-[360px]">
        <div className="mb-6 flex items-center gap-2.5">
          <Mark className="size-6" />
          <span className="font-display text-[15px] font-bold">Mashintoch Admin</span>
        </div>
        <div className="dc-card p-5">
          <h1 className="dc-title">Join the team</h1>
          {token === "" ? (
            <p className="dc-t2 mt-2">This link is incomplete. Open it again from the invite email.</p>
          ) : bad ? (
            <div className="mt-4">
              <ErrorNote error={bad} />
            </div>
          ) : !invite ? (
            <Skeleton className="mt-4 h-40" />
          ) : (
            <>
              <p className="dc-t2 mt-1">
                {invite.invitedBy} invited {invite.email} as {ROLE_NAME[invite.role].toLowerCase()}. {ROLE_CAN[invite.role]}
              </p>
              <form
                className="mt-5 grid gap-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void accept({ password });
                }}
              >
                <input type="email" autoComplete="username" value={invite.email} readOnly hidden />
                <label className="dc-field">
                  <span className="dc-label">{invite.hasPassword ? "Your Mashintoch password" : "Choose a password"}</span>
                  <input className="dc-input" type="password" required minLength={invite.hasPassword ? undefined : invite.newPasswordMin} autoComplete={invite.hasPassword ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
                  {!invite.hasPassword && <span className="dc-small dc-t2">At least {invite.newPasswordMin} characters.</span>}
                </label>
                {error !== null && <ErrorNote error={error} />}
                <button type="submit" disabled={busy || !password} className="dc-btn dc-btn-primary">
                  {busy && <Loader2 aria-hidden="true" className="animate-spin" />} Join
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
              <p className="mt-4 dc-small dc-t3">
                The link works once, until <When at={invite.expiresAt} />.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
