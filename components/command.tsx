"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CreditCard, Inbox, KeyRound, type LucideIcon, Search, User } from "lucide-react";
import useSWR from "swr";
import { Dialog, ErrorNote, fmtDate, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { PRODUCT_NAME, SOURCE_NAME, words } from "@/lib/labels";
import type { SearchResults } from "@/lib/types";

export interface Destination {
  href: string;
  label: string;
  icon: LucideIcon;
}
interface Hit extends Destination {
  key: string;
  group: string;
  sub?: string;
}

// A whole API key pasted here never leaves the page: its first and last
// characters are enough to find it.
const safe = (term: string) => (/^mash_\w{12,}$/.test(term) ? `${term.slice(0, term.startsWith("mash_pk_") ? 12 : 8)}_${term.slice(-4)}` : term);

const hits = (r: SearchResults): Hit[] => [
  ...r.users.map((u) => ({ key: `u${u.id}`, group: "Users", label: u.name ?? u.email, sub: u.name ? u.email : undefined, href: `/users/${u.id}`, icon: User })),
  ...r.payments.map((p) => ({ key: `p${p.reference}`, group: "Payments", label: `${p.display}, ${words(p.status).toLowerCase()}`, sub: [p.user?.email, PRODUCT_NAME[p.product], fmtDate(p.createdAt), p.reference].filter(Boolean).join(" · "), href: `/billing?q=${encodeURIComponent(p.reference)}`, icon: CreditCard })),
  ...r.keys.map((k) => ({ key: `k${k.id}`, group: "API keys", label: k.name ?? "API key", sub: [`${k.prefix}…${k.lastFour}`, words(k.status), k.user?.email].filter(Boolean).join(" · "), href: k.user ? `/users/${k.user.id}?tab=perceptos` : "/perceptos", icon: KeyRound })),
  ...r.inbox.map((m) => ({ key: `i${m.source}${m.id}`, group: "Inbox", label: m.title ?? m.name ?? m.email ?? "No subject", sub: [m.name ?? m.email, SOURCE_NAME[m.source], fmtDate(m.createdAt)].filter(Boolean).join(" · "), href: `/inbox?source=${m.source}&open=${m.source}:${m.id}`, icon: Inbox })),
];

function Palette({ pages, onClose }: { pages: Destination[]; onClose: () => void }) {
  const router = useRouter();
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setTerm(safe(text.trim())), 250);
    return () => clearTimeout(t);
  }, [text]);
  const asking = term.length >= 2;
  const { data, error, isLoading } = useSWR(asking ? `/search?q=${encodeURIComponent(term)}` : null, (p: string) => api.get<SearchResults>(p), { revalidateOnFocus: false, keepPreviousData: true, shouldRetryOnError: false });

  const typed = text.trim().toLowerCase();
  const found: Hit[] = [
    ...pages.filter((p) => p.label.toLowerCase().includes(typed)).map((p) => ({ ...p, key: p.href, group: "Go to" })),
    ...(asking && typed.length >= 2 && data ? hits(data) : []),
  ];
  const current = Math.min(at, found.length - 1);
  const settled = safe(text.trim()) === term && !isLoading;

  const go = (hit: Hit | undefined) => {
    if (!hit) return;
    onClose();
    router.push(hit.href);
  };
  const move = (to: number) => {
    setAt(to);
    list.current?.querySelector(`[data-i="${to}"]`)?.scrollIntoView({ block: "nearest" });
  };
  return (
    <Dialog title="Search" wide onClose={onClose}>
      <input
        data-autofocus
        type="text"
        role="combobox"
        aria-expanded={found.length > 0}
        aria-controls={listId}
        aria-activedescendant={found[current] ? `${listId}-${current}` : undefined}
        aria-label="Search users, payments, API keys and the inbox"
        placeholder="Users, payments, API keys, inbox, pages"
        autoComplete="off"
        className="dc-input"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setAt(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (found.length) move((current + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            // While a search runs, the list still shows the one before.
            if (settled || found[current]?.group === "Go to") go(found[current]);
          }
        }}
      />
      <div ref={list} id={listId} role="listbox" aria-label="Results" aria-busy={!settled} className="-mx-2 mt-3 max-h-[50vh] overflow-y-auto">
        {found.map((h, i) => (
          <div key={h.key}>
            {h.group !== found[i - 1]?.group && <p className="dc-label px-2 pb-1 pt-2">{h.group}</p>}
            <button id={`${listId}-${i}`} data-i={i} type="button" role="option" aria-selected={i === current} tabIndex={-1} className="dc-menu-item !h-auto min-h-9 py-1.5" data-active={i === current || undefined} onMouseMove={() => i !== at && setAt(i)} onClick={() => go(h)}>
              <h.icon aria-hidden="true" className="size-4 shrink-0 dc-t2" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{h.label}</span>
                {h.sub && <span className="block truncate dc-small dc-t2">{h.sub}</span>}
              </span>
            </button>
          </div>
        ))}
      </div>
      {error !== undefined && asking && <ErrorNote error={error} />}
      {typed.length >= 2 && !settled && !data && <Skeleton className="mt-2 h-9" />}
      {typed.length >= 2 && settled && !error && found.length === 0 && <p className="py-3 text-center dc-t2">Nothing matches. Try an email, a payment reference, or a key&apos;s last 4.</p>}
    </Dialog>
  );
}

export function SearchButton({ pages }: { pages: Destination[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // Not on top of another dialog, which may hold something unsaved.
        setOpen((was) => !was && !document.querySelector("[role=dialog]"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button type="button" className="dc-btn dc-btn-secondary" aria-label="Search" aria-keyshortcuts="Control+K Meta+K" onClick={() => setOpen(true)}>
        <Search aria-hidden="true" />
        <span className="max-sm:hidden">Search</span>
        <kbd className="dc-kbd max-sm:hidden">Ctrl K</kbd>
      </button>
      {/* Out of the top bar, whose blur would trap the backdrop inside it. */}
      {open && createPortal(<Palette pages={pages} onClose={() => setOpen(false)} />, document.querySelector(".dc") ?? document.body)}
    </>
  );
}
