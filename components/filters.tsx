"use client";

import { SearchBox } from "@/components/search";
import { withZone } from "@/lib/time-zone";
import type { useFilters } from "@/lib/use-filters";

type Filters = ReturnType<typeof useFilters>;

export const FilterRow = ({ children }: { children: React.ReactNode }) => <div className="mb-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">{children}</div>;

export function SelectFilter({ f, name, label, options, any = "Any" }: { f: Filters; name: string; label: string; options: [string, string][]; any?: string }) {
  return (
    <label className="dc-field">
      <span className="dc-label">{label}</span>
      <select className="dc-select" value={f.get(name)} onChange={(e) => f.set({ [name]: e.target.value })}>
        <option value="">{any}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

// Remounts when the filter is cleared from elsewhere.
export const TextFilter = ({ f, name, placeholder }: { f: Filters; name: string; placeholder: string }) => (
  <SearchBox key={f.get(name) ? "set" : "empty"} value={f.get(name)} onChange={(v) => f.set({ [name]: v })} placeholder={placeholder} />
);

export const DateFilters = ({ f }: { f: Filters }) =>
  (["from", "to"] as const).map((k) => (
    <label key={k} className="dc-field">
      <span className="dc-label">{k === "from" ? "From" : "To"}</span>
      <input type="date" className="dc-input" value={f.get(k)} onChange={(e) => f.set({ [k]: e.target.value })} />
    </label>
  ));

export function TabBar<T extends string>({ f, tabs, label }: { f: Filters; tabs: [T, string][]; label: string }) {
  const current = currentTab(f, tabs);
  return (
    <div className="mb-4 max-w-full overflow-x-auto">
      <div className="dc-seg" role="group" aria-label={label}>
        {tabs.map(([value, text]) => (
          // Each tab starts with its own filters.
          <button key={value} type="button" aria-pressed={value === current} onClick={() => value !== current && f.replace({ tab: value === tabs[0][0] ? "" : value })}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export const currentTab = <T extends string>(f: Filters, tabs: [T, string][]): T => tabs.find(([t]) => t === f.get("tab"))?.[0] ?? tabs[0][0];

/** The URL's filters, as the API's query: everything but the tab. */
export const apiQuery = (f: Filters, extra: Record<string, string> = {}) => {
  const q = new URLSearchParams(f.search);
  q.delete("tab");
  for (const [k, v] of Object.entries(extra)) if (!q.has(k)) q.set(k, v);
  const s = withZone(q).toString();
  return s ? `?${s}` : "";
};
