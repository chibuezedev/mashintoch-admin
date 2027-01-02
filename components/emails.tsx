import { StateBadge } from "@/components/status";
import { Card, Empty, When } from "@/components/ui";
import { words } from "@/lib/labels";
import type { EmailRow } from "@/lib/types";

export function EmailList({ emails, title = "Emails sent" }: { emails: EmailRow[]; title?: string }) {
  return (
    <Card title={title} flush>
      {emails.length === 0 ? (
        <Empty compact title="No emails sent from here yet" />
      ) : (
        <ul className="divide-y divide-[var(--c-border)]">
          {emails.map((e) => (
            <li key={e.id}>
              <details className="px-4 py-3">
                <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="min-w-0 flex-1 truncate font-medium">{e.subject ?? words(e.type)}</span>
                  <StateBadge value={e.status} />
                  <span className="dc-small dc-t2"><When at={e.sentAt} /></span>
                </summary>
                <p className="mt-2 dc-small dc-t2">
                  To {e.to}
                  {e.by && <> · from {e.by}</>}
                  {e.error && <span className="text-[var(--c-danger)]"> · {e.error}</span>}
                </p>
                {e.body && <p className="mt-2 whitespace-pre-wrap break-words">{e.body}</p>}
              </details>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
