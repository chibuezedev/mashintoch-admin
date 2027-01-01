import type React from "react";
import { Card, Empty } from "@/components/ui";

/** A titled table, or a line saying there's nothing in it. */
export function TableCard({ title, head, rows, empty, action }: { title: string; head: string[]; rows: React.ReactNode[][]; empty: string; action?: React.ReactNode }) {
  return (
    <Card title={title} action={action} flush>
      {rows.length === 0 ? (
        <Empty compact title={empty} />
      ) : (
        <div className="dc-table-wrap">
          <table className="dc-table">
            <thead>
              <tr>
                {head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, i) => (
                <tr key={i}>
                  {cells.map((c, j) => (
                    <td key={j}>{c ?? <span className="dc-t3">–</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-3.5 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="dc-label">{label}</dt>
          <dd className="break-words">{value ?? <span className="dc-t3">–</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
