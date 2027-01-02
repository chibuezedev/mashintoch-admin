"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { ActionDialog, type ActionSpec } from "@/components/action";
import { useApi, UserLink } from "@/components/list";
import { MenuButton } from "@/components/menu";
import { TableCard } from "@/components/table";
import { Badge, Empty, ErrorNote, ListSkeleton, PageHeader, When } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { ROLE_CAN, ROLE_NAME } from "@/lib/labels";
import type { GivenRole, Team } from "@/lib/types";

const ROLES = Object.keys(ROLE_CAN) as GivenRole[];

function RoleField({ value, onChange }: { value: GivenRole; onChange: (r: GivenRole) => void }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="dc-label mb-1.5">Role</legend>
      {ROLES.map((r) => (
        <label key={r} className="flex items-start gap-2">
          <input type="radio" name="role" className="mt-1" checked={value === r} onChange={() => onChange(r)} />
          <span>
            <span className="font-medium">{ROLE_NAME[r]}</span>
            <span className="block dc-small dc-t2">{ROLE_CAN[r]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function InviteDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<GivenRole>("support");
  return (
    <ActionDialog
      onClose={onClose}
      onDone={onDone}
      spec={{
        title: "Invite someone",
        intro: "They get a link that works once, for 48 hours. They sign in with Google or a password.",
        confirm: "Send the invite",
        ready: Boolean(email.trim()),
        fields: (
          <>
            <label className="dc-field">
              <span className="dc-label">Email</span>
              <input className="dc-input" type="email" maxLength={254} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <RoleField value={role} onChange={setRole} />
          </>
        ),
        run: async (reason) => (await api.post("/team/invites", { email: email.trim(), role, reason }), `Invite sent to ${email.trim()}`),
      }}
    />
  );
}

function RoleDialog({ m, onClose, onDone }: { m: Team["members"][number]; onClose: () => void; onDone: () => void }) {
  const [role, setRole] = useState(m.role as GivenRole);
  return (
    <ActionDialog
      onClose={onClose}
      onDone={onDone}
      spec={{
        title: `Change ${m.user?.email ?? "their"} role`,
        intro: "They're signed out everywhere and get the new role when they sign in again.",
        confirm: "Change the role",
        ready: role !== m.role,
        fields: <RoleField value={role} onChange={setRole} />,
        run: async (reason) => (await api.patch(`/team/members/${m.id}`, { role, reason }), `Now ${ROLE_NAME[role].toLowerCase()}`),
      }}
    />
  );
}

export function TeamView() {
  const { data, error, mutate } = useApi<Team>("/team");
  const [inviting, setInviting] = useState(false);
  const [changing, setChanging] = useState<Team["members"][number] | null>(null);
  const [action, setAction] = useState<ActionSpec | null>(null);
  const reload = () => void mutate();
  const forbidden = error instanceof ApiError && error.status === 403;

  return (
    <>
      <PageHeader
        title="Team"
        sub="Who can use this portal, and as what. Only the owner sees this page."
        actions={
          data && (
            <button type="button" className="dc-btn dc-btn-primary" onClick={() => setInviting(true)}>
              <UserPlus aria-hidden="true" /> Invite
            </button>
          )
        }
      />
      {forbidden ? (
        <div className="dc-card">
          <Empty title="Only the owner can manage the team" />
        </div>
      ) : error ? (
        <ErrorNote error={error} onRetry={reload} />
      ) : !data ? (
        <ListSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <TableCard
            title="People"
            head={["Person", "Role", "Added", "By", "Actions"]}
            empty="Nobody yet"
            rows={data.members.map((m) => [
              <UserLink key="u" user={m.user} />,
              <Badge key="r" tone={m.role === "owner" ? "accent" : "neutral"}>{ROLE_NAME[m.role]}</Badge>,
              <When key="w" at={m.addedAt} as="date" />,
              m.addedBy,
              m.role === "owner" ? (
                <span key="x" className="dc-t3">Can&apos;t be removed</span>
              ) : (
                <MenuButton
                  key="x"
                  label={`Actions for ${m.user?.email ?? "this person"}`}
                  items={[
                    { label: "Change role", onSelect: () => setChanging(m) },
                    {
                      label: "Revoke access",
                      danger: true,
                      onSelect: () =>
                        setAction({
                          title: "Revoke access",
                          intro: `${m.user?.email ?? "This person"} is signed out everywhere and can't open this portal. Their Mashintoch account stays.`,
                          confirm: "Revoke access",
                          danger: true,
                          run: async (reason) => (await api.post(`/team/members/${m.id}/revoke`, { reason }), "Access revoked"),
                        }),
                    },
                  ]}
                />
              ),
            ])}
          />
          <TableCard
            title="Invites waiting"
            head={["Email", "Role", "Sent", "Expires", "Cancel"]}
            empty="No invites waiting"
            rows={data.invites.map((i) => [
              i.email,
              ROLE_NAME[i.role],
              <When key="s" at={i.createdAt} as="ago" />,
              i.expired ? <Badge key="e" tone="warn">Expired</Badge> : <When key="e" at={i.expiresAt} />,
              <button
                key="c"
                type="button"
                className="dc-btn dc-btn-ghost dc-btn-sm"
                onClick={() => setAction({ title: "Cancel the invite", intro: `The link sent to ${i.email} stops working.`, confirm: "Cancel the invite", danger: true, run: async (reason) => (await api.post(`/team/invites/${i.id}/cancel`, { reason }), "Invite cancelled") })}
              >
                Cancel
              </button>,
            ])}
          />
          <TableCard
            title="Signed in to this portal now"
            head={["Person", "Device", "IP", "Signed in", "Last active", "Ends by", "Sign out"]}
            empty="Nobody"
            rows={data.sessions.map((s) => [
              s.user?.email ?? null,
              [s.browser, s.os].filter(Boolean).join(" on ") || s.device,
              s.ip,
              <When key="i" at={s.signedInAt} />,
              <When key="l" at={s.lastSeenAt} as="ago" />,
              <When key="e" at={s.expiresAt} />,
              s.current ? (
                <Badge key="c">This one</Badge>
              ) : (
                <button
                  key="c"
                  type="button"
                  className="dc-btn dc-btn-ghost dc-btn-sm"
                  onClick={() => setAction({ title: "Sign out this session", intro: `${s.user?.email ?? "They"} can sign in again. To keep them out, revoke their access.`, confirm: "Sign out", danger: true, run: async (reason) => (await api.post(`/team/sessions/${s.id}/end`, { reason }), "Signed out") })}
                >
                  Sign out
                </button>
              ),
            ])}
          />
        </div>
      )}
      {inviting && <InviteDialog onClose={() => setInviting(false)} onDone={reload} />}
      {changing && <RoleDialog m={changing} onClose={() => setChanging(null)} onDone={reload} />}
      {action && <ActionDialog spec={action} onClose={() => setAction(null)} onDone={reload} />}
    </>
  );
}
