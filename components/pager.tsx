import { ChevronLeft, ChevronRight } from "lucide-react";
import { num } from "@/components/ui";

export function Pager({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
  if (!total) return null;
  const last = Math.max(1, Math.ceil(total / limit));
  return (
    <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-3">
      <p className="dc-small dc-t2" aria-live="polite">
        {`${num((page - 1) * limit + 1)}–${num(Math.min(total, page * limit))} of ${num(total)}`}
      </p>
      {last > 1 && (
        <div className="flex gap-2">
          <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            <ChevronLeft aria-hidden="true" /> Newer
          </button>
          <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" disabled={page >= last} onClick={() => onPage(page + 1)}>
            Older <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
