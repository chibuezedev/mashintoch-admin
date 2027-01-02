import { Badge, type Tone, When } from "@/components/ui";
import { words } from "@/lib/labels";

export function StatusBadges({ status, verified, admin, pendingDeletion }: { status: string; verified: boolean; admin: boolean; pendingDeletion?: string | null }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {status === "SUSPENDED" || status === "DEACTIVATED" || status === "DELETED" ? (
        <Badge tone="danger">{words(status)}</Badge>
      ) : verified ? (
        <Badge tone="ok">Verified</Badge>
      ) : (
        <Badge tone="warn">Not verified</Badge>
      )}
      {admin && <Badge tone="info">Admin</Badge>}
      {pendingDeletion && <Badge tone="danger">Deletes <When at={pendingDeletion} as="date" /></Badge>}
    </span>
  );
}

const TONES: Record<string, Tone> = { success: "ok", sent: "ok", live: "ok", ACTIVE: "ok", failed: "danger", mismatch: "danger", REVOKED: "neutral", refunded: "warn", pending: "warn" };
export const StateBadge = ({ value }: { value: string | null | undefined }) => (value ? <Badge tone={TONES[value] ?? "neutral"}>{words(value)}</Badge> : <span className="dc-t3">–</span>);
