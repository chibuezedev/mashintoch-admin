"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Filters live in the URL, so Back works and a view can be bookmarked.
// Changing anything but the page goes back to page 1.
export function useFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    if (!("page" in changes)) next.delete("page");
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v);
      else next.delete(k);
    const s = next.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };
  // Only these, dropping the rest.
  const replace = (only: Record<string, string>) => {
    const s = new URLSearchParams(Object.entries(only).filter(([, v]) => v)).toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };
  return { replace, get: (k: string) => params.get(k) ?? "", set, search: params.toString(), clear: () => router.replace(pathname, { scroll: false }) };
}
