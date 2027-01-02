"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { useApi } from "@/components/list";
import { Facts } from "@/components/table";
import { toast } from "@/components/toast";
import { Callout, Card, ErrorNote, ListSkeleton, PageHeader } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useCan } from "@/lib/role";
import { timeZone } from "@/lib/time-zone";
import type { AlertKind, Settings } from "@/lib/types";

const ALERTS: [AlertKind, string, string][] = [
  ["signup", "New signup", "Signups in the same minute share one email."],
  ["failedPayment", "Failed payment", "Live payments only, from both products."],
  ["serviceDown", "Service down", "After 5 minutes down, and again when it's back."],
  ["digest", "Daily digest", "Yesterday's signups, revenue and failed payments, and what's waiting."],
];

export function SettingsView() {
  const { data, error, mutate } = useApi<Settings>("/settings");
  const canChange = useCan("admin");
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<string>) => {
    setBusy(true);
    try {
      toast(await fn());
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy(false);
  };
  const save = (change: object) =>
    act(async () => {
      await mutate(await api.patch<Settings>("/settings", change), { revalidate: false });
      return "Saved";
    });
  const here = timeZone();
  return (
    <>
      <PageHeader title="Settings" sub="What the portal emails you about, and the mailbox." />
      {error ? (
        <ErrorNote error={error} onRetry={() => void mutate()} />
      ) : !data ? (
        <ListSkeleton rows={5} />
      ) : (
        <div className="grid max-w-[760px] grid-cols-1 gap-4">
          <Card
            title="Email alerts"
            action={
              canChange && (
                <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" disabled={busy} onClick={() => void act(async () => `Test sent to ${(await api.post<{ to: string }>("/settings/test")).to}`)}>
                  {busy ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />} Send a test
                </button>
              )
            }
          >
            <div className="grid gap-4">
              <p className="dc-t2">They go to {data.to}.</p>
              {ALERTS.map(([kind, label, sub]) => (
                <div key={kind} className="flex items-start gap-3">
                  <button type="button" role="switch" aria-checked={data.alerts[kind]} aria-labelledby={`alert-${kind}`} aria-describedby={`alert-${kind}-about`} className="dc-switch mt-0.5" disabled={busy || !canChange} onClick={() => void save({ alerts: { [kind]: !data.alerts[kind] } })} />
                  <div>
                    <p id={`alert-${kind}`} className="font-medium">{label}</p>
                    <p id={`alert-${kind}-about`} className="dc-small dc-t2">{sub}</p>
                  </div>
                </div>
              ))}
              <div className="grid items-end gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
                <label className="dc-field">
                  <span className="dc-label">Send the digest at</span>
                  <select className="dc-select" value={data.digestHour} disabled={busy || !canChange || !data.alerts.digest} onChange={(e) => void save({ digestHour: Number(e.target.value) })}>
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>{`${String(h).padStart(2, "0")}:00`}</option>
                    ))}
                  </select>
                </label>
                <p className="dc-small dc-t2">
                  In {data.timeZone.replace(/_/g, " ")} time.{" "}
                  {data.timeZone !== here && canChange && (
                    <button type="button" className="underline underline-offset-2" disabled={busy} onClick={() => void save({ timeZone: here })}>
                      Use this browser&apos;s, {here.replace(/_/g, " ")}
                    </button>
                  )}
                </p>
              </div>
              <Callout tone="neutral">If the API itself goes down, it can&apos;t email you. An outside uptime check covers that.</Callout>
            </div>
          </Card>
          <Card title="Mailbox">
            <div className="grid gap-4">
              {!data.mailbox.configured && <Callout tone="warn">The mailbox isn&apos;t set up yet, so forwarded email is refused. docs/INBOUND_MAIL.md in the server has the steps.</Callout>}
              <Facts
                items={[
                  ["Receiving", data.mailbox.configured ? "Ready" : "Not set up"],
                  ["Kept for", `${data.mailbox.retentionDays} days`],
                ]}
              />
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
