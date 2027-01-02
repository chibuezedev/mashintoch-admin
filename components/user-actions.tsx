"use client";

import { useState } from "react";
import { Ban, Coins, LogOut, MailCheck, MoreHorizontal, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { ActionDialog, type ActionSpec } from "@/components/action";
import { MenuButton, type MenuItem } from "@/components/menu";
import { api } from "@/lib/api";
import { planName } from "@/lib/labels";
import { useCan } from "@/lib/role";
import { Badge, fmtTime, num, When } from "@/components/ui";
import type { UserDetail } from "@/lib/types";

const icon = "size-4 dc-t2";

/** The account menu on a user's page: suspend, sign out, delete, verify. */
export function AccountMenu({ u, onChanged }: { u: UserDetail; onChanged: () => void }) {
  const [action, setAction] = useState<ActionSpec | null>(null);
  const p = u.profile;
  const canManage = useCan("admin");
  const canEmail = useCan("support");
  const onTeam = p.admin || p.adminRole !== null;
  const path = `/users/${p.id}`;
  const post = (to: string, done: string) => async (reason: string) => {
    await api.post(path + to, { reason });
    return done;
  };
  const subscribed = u.perceptos.account?.billedBy === "paystack" || (u.chatterly.account && u.chatterly.account.plan !== "Free");
  const all: (MenuItem & { needs?: "support" })[] = [
    ...(canEmail && !p.verified && p.status === "PENDING"
      ? [{ needs: "support" as const, label: "Resend verification", icon: <MailCheck aria-hidden="true" className={icon} />, onSelect: () => setAction({ title: "Resend the verification email", intro: `A new code goes to ${p.email}. It replaces the old one${p.signInMethods.password ? "" : " and lets them set a password"}.`, confirm: "Send", reason: false, run: post("/resend-verification", "Verification email sent") }) }]
      : []),
    { label: "Sign out everywhere", icon: <LogOut aria-hidden="true" className={icon} />, onSelect: () => setAction({ title: "Sign out everywhere", intro: "Ends every session on every device. They can sign in again. API keys keep working.", confirm: "Sign them out", danger: true, run: post("/sign-out", "Signed out everywhere") }) },
    ...(p.status === "SUSPENDED"
      ? [{ label: "Unsuspend", icon: <RotateCcw aria-hidden="true" className={icon} />, onSelect: () => setAction({ title: "Unsuspend the account", intro: "They can sign in again and their API keys work again.", confirm: "Unsuspend", run: post("/unsuspend", "Unsuspended") }) }]
      : onTeam
        ? []
        : [
            {
              label: "Suspend",
              icon: <Ban aria-hidden="true" className="size-4" />,
              danger: true,
              onSelect: () =>
                setAction({
                  title: "Suspend the account",
                  intro: (
                    <>
                      They&apos;re signed out and can&apos;t sign in, and their API keys stop working. Nothing is deleted, and they aren&apos;t told.
                      {subscribed && <strong className="mt-2 block text-[var(--c-text)]">They have a paid plan. Suspending doesn&apos;t stop the charges.</strong>}
                    </>
                  ),
                  confirm: "Suspend",
                  danger: true,
                  run: post("/suspend", "Suspended"),
                }),
            },
          ]),
    ...(p.pendingDeletion
      ? [{ label: "Cancel the deletion", icon: <Undo2 aria-hidden="true" className={icon} />, onSelect: () => setAction({ title: "Cancel the deletion", intro: `The account stays. It was going to be deleted on ${fmtTime(p.pendingDeletion!.scheduledFor)}. They get an email.`, confirm: "Keep the account", run: post("/deletion/cancel", "Deletion cancelled") }) }]
      : onTeam
        ? []
        : [
            {
              label: "Delete the account",
              icon: <Trash2 aria-hidden="true" className="size-4" />,
              danger: true,
              onSelect: () =>
                setAction({
                  title: "Delete the account",
                  intro: "In 7 days, everything in Chatterly and PerceptOS is deleted and any subscription is stopped. They get an email now, and can sign in and cancel until then. So can you.",
                  confirm: "Schedule the deletion",
                  danger: true,
                  run: post("/deletion", "Deletion scheduled"),
                }),
            },
          ]),
  ];
  const items = all.filter((i) => canManage || i.needs === "support");
  if (!items.length) return null;
  return (
    <>
      <MenuButton label="Account actions" trigger={<MoreHorizontal aria-hidden="true" />} triggerClassName="dc-btn dc-btn-secondary dc-btn-icon" items={items} width={210} />
      {action && <ActionDialog spec={action} onClose={() => setAction(null)} onDone={onChanged} />}
    </>
  );
}

const PLAN_IDS = ["free", "starter", "pro", "business", "enterprise"];

function CreditsDialog({ u, onClose, onDone }: { u: UserDetail; onClose: () => void; onDone: () => void }) {
  const [give, setGive] = useState(true);
  const [amount, setAmount] = useState("");
  const credits = Number(amount);
  const ok = Number.isInteger(credits) && credits > 0;
  const left = u.perceptos.account?.creditsLeft;
  return (
    <ActionDialog
      onClose={onClose}
      onDone={onDone}
      spec={{
        title: "Adjust credits",
        intro: `They last until the end of this period.${left === undefined ? "" : ` There are ${num(left)} left now.`}${give ? " They see credits you give back in their activity." : ""}`,
        confirm: give ? "Give credits" : "Take credits",
        danger: !give,
        ready: ok,
        fields: (
          <div className="grid grid-cols-2 gap-3">
            <label className="dc-field">
              <span className="dc-label">What to do</span>
              <select className="dc-select" value={give ? "give" : "take"} onChange={(e) => setGive(e.target.value === "give")}>
                <option value="give">Give back</option>
                <option value="take">Take away</option>
              </select>
            </label>
            <label className="dc-field">
              <span className="dc-label">Credits</span>
              <input className="dc-input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
          </div>
        ),
        run: async (reason) => {
          const a = await api.post<{ creditsLeft: number }>(`/users/${u.profile.id}/perceptos/credits`, { credits: give ? credits : -credits, reason });
          return `Done. ${num(a.creditsLeft)} credits left`;
        },
      }}
    />
  );
}

function PlanDialog({ u, onClose, onDone }: { u: UserDetail; onClose: () => void; onDone: () => void }) {
  const a = u.perceptos.account;
  const current = a?.planId ?? "free";
  const billed = a?.billedBy === "paystack" && current !== "free";
  const [plan, setPlan] = useState(current);
  const [credits, setCredits] = useState("");
  const [stop, setStop] = useState(false);
  const custom = plan === "enterprise" && credits.trim() ? Number(credits) : undefined;
  const atEnd = billed && plan === "free" && !stop;
  const intro = !billed
    ? "It changes at once and nobody is charged. A plan set here renews each calendar month until you change it."
    : atEnd
      ? `Paystack stops charging now. They keep the plan they paid for, then go to Free.`
      : "Their Paystack subscription is stopped, and the new plan starts at once without a charge.";
  return (
    <ActionDialog
      onClose={onClose}
      onDone={onDone}
      spec={{
        title: "Change the PerceptOS plan",
        intro,
        confirm: atEnd ? "Cancel at the end of the period" : "Change the plan",
        danger: billed,
        ready: (plan !== current || custom !== undefined) && (!billed || plan === "free" || stop) && (custom === undefined || (Number.isInteger(custom) && custom > 0)),
        fields: (
          <>
            <label className="dc-field">
              <span className="dc-label">Plan</span>
              <select className="dc-select" value={plan} onChange={(e) => setPlan(e.target.value)}>
                {PLAN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {planName(id)}
                    {id === current ? " (now)" : ""}
                  </option>
                ))}
              </select>
            </label>
            {plan === "enterprise" && (
              <label className="dc-field">
                <span className="dc-label">Credits a month (empty: 1,000,000)</span>
                <input className="dc-input" inputMode="numeric" value={credits} onChange={(e) => setCredits(e.target.value)} />
              </label>
            )}
            {billed && plan !== current && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={stop} onChange={(e) => setStop(e.target.checked)} />
                {plan === "free" ? "End the paid plan now, not at the end of the period" : "Stop their Paystack subscription"}
              </label>
            )}
          </>
        ),
        run: async (reason) => {
          const done = await api.post<{ plan: string; endsAt: string | null }>(`/users/${u.profile.id}/perceptos/plan`, { plan, reason, ...(custom !== undefined && { monthlyCredits: custom }), ...(stop && { endBilling: true }) });
          return done.endsAt ? `Cancelled. ${done.plan} ends ${fmtTime(done.endsAt)}` : `Now on ${done.plan}`;
        },
      }}
    />
  );
}

/** Credits, plan and video beta, on the PerceptOS tab. */
export function PerceptosActions({ u, onChanged }: { u: UserDetail; onChanged: () => void }) {
  const [open, setOpen] = useState<"credits" | "plan" | "video" | null>(null);
  const canManage = useCan("admin");
  const on = u.perceptos.account?.videoBeta === true;
  const close = () => setOpen(null);
  const button = (k: typeof open, label: string) => (
    <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => setOpen(k)}>
      {k === "credits" && <Coins aria-hidden="true" />} {label}
    </button>
  );
  if (!canManage) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {button("credits", "Adjust credits")}
      {button("plan", "Change plan")}
      {button("video", on ? "Turn off video beta" : "Turn on video beta")}
      {open === "credits" && <CreditsDialog u={u} onClose={close} onDone={onChanged} />}
      {open === "plan" && <PlanDialog u={u} onClose={close} onDone={onChanged} />}
      {open === "video" && (
        <ActionDialog
          onClose={close}
          onDone={onChanged}
          spec={{
            title: on ? "Turn off video beta" : "Turn on video beta",
            intro: on ? "New video jobs are refused. Ones already running finish." : "They can run video jobs, within their plan's limits.",
            confirm: on ? "Turn off" : "Turn on",
            danger: on,
            run: async (reason) => {
              await api.post(`/users/${u.profile.id}/perceptos/video-beta`, { enabled: !on, reason });
              return `Video beta is ${on ? "off" : "on"}`;
            },
          }}
        />
      )}
    </div>
  );
}

export function KeyRevoke({ k, onChanged }: { k: UserDetail["perceptos"]["keys"][number]; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const canManage = useCan("admin");
  if (k.status === "REVOKED") return k.revokedAt ? <Badge><When at={k.revokedAt} /></Badge> : null;
  if (!canManage) return null;
  return (
    <>
      <button type="button" className="dc-btn dc-btn-ghost dc-btn-sm" onClick={() => setOpen(true)}>
        Revoke
      </button>
      {open && (
        <ActionDialog
          onClose={() => setOpen(false)}
          onDone={onChanged}
          spec={{
            title: `Revoke the key "${k.name}"`,
            intro: `${k.prefix}…${k.lastFour} stops working and can't be brought back. They'll see that support revoked it.`,
            confirm: "Revoke",
            danger: true,
            run: async (reason) => {
              const r = await api.post<{ invalidation: string }>(`/perceptos/keys/${k.id}/revoke`, { reason });
              return r.invalidation === "failed" ? "Revoked. It may still work for up to 60 seconds" : "Revoked";
            },
          }}
        />
      )}
    </>
  );
}
