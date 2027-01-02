"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Boxes, ChartColumn, ChevronDown, CreditCard, House, Inbox, LogOut, type LucideIcon, Mails, Megaphone, Menu, Mic, Monitor, Moon, ScanEye, ScrollText, Settings, ShieldCheck, Sun, Users } from "lucide-react";
import useSWR, { useSWRConfig } from "swr";
import { type Destination, SearchButton } from "@/components/command";
import { Mark } from "@/components/logo";
import { MenuButton } from "@/components/menu";
import { Reauth } from "@/components/reauth";
import { ErrorNote, Skeleton } from "@/components/ui";
import { api, ApiError, SIGNED_OUT } from "@/lib/api";
import { ROLE_NAME } from "@/lib/labels";
import { toggleGroup, useClosedGroups } from "@/lib/nav-state";
import { useMe } from "@/lib/role";
import { setTheme, useTheme } from "@/lib/theme";
import type { ThemeChoice } from "@/lib/theme-key";
import type { Role } from "@/lib/types";

type Counts = { inbox: number; failedRenewals: number };
interface Item extends Destination {
  role?: Role;
  count?: { of: keyof Counts; label: string };
}
const GROUPS: { name?: string; items: Item[] }[] = [
  {
    items: [
      { href: "/overview", label: "Overview", icon: House },
      { href: "/metrics", label: "Metrics", icon: ChartColumn },
    ],
  },
  {
    name: "People",
    items: [
      { href: "/users", label: "Users", icon: Users },
      { href: "/inbox", label: "Inbox", icon: Inbox, count: { of: "inbox", label: "unread" } },
    ],
  },
  {
    name: "Products",
    items: [
      { href: "/perceptos", label: "PerceptOS", icon: ScanEye },
      { href: "/chatterly", label: "Chatterly", icon: Mic },
      { href: "/hub", label: "Hub", icon: Boxes },
    ],
  },
  { name: "Money", items: [{ href: "/billing", label: "Billing", icon: CreditCard, count: { of: "failedRenewals", label: "failed renewals" } }] },
  {
    name: "Outreach",
    items: [
      { href: "/updates", label: "Updates", icon: Megaphone },
      { href: "/templates", label: "Email templates", icon: Mails },
    ],
  },
  {
    name: "System",
    items: [
      { href: "/health", label: "Health", icon: Activity },
      { href: "/audit", label: "Audit log", icon: ScrollText },
      { href: "/team", label: "Team", icon: ShieldCheck, role: "owner" },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const Count = ({ n, label }: { n: number; label: string }) =>
  n > 0 && (
    <span className="dc-badge dc-badge-accent ml-auto" aria-label={`${n} ${label}`}>
      {n}
    </span>
  );

function Nav({ groups, current, counts, onGo }: { groups: typeof GROUPS; current: Item | undefined; counts: Counts | undefined; onGo: () => void }) {
  const closed = useClosedGroups();
  return (
    <nav className="dc-nav" aria-label="Sections">
      {groups.map((g) => {
        const shut = g.name !== undefined && closed.includes(g.name);
        // A closed group still shows the page you're on, and its counts.
        const items = shut ? g.items.filter((n) => n === current) : g.items;
        const hidden = g.items.filter((n) => !items.includes(n)).reduce((sum, n) => sum + (n.count ? (counts?.[n.count.of] ?? 0) : 0), 0);
        return (
          <div key={g.name ?? ""} className={g.name && "dc-nav-group"}>
            {g.name && (
              <button type="button" className="dc-nav-heading" aria-expanded={!shut} onClick={() => toggleGroup(g.name!)}>
                {g.name}
                <Count n={hidden} label="waiting" />
                <ChevronDown aria-hidden="true" />
              </button>
            )}
            <div className="grid gap-0.5">
              {items.map((n) => (
                <Link key={n.href} prefetch={false} href={n.href} onClick={onGo} aria-current={current === n ? "page" : undefined} className="dc-nav-item">
                  <n.icon aria-hidden="true" /> {n.label}
                  {n.count && <Count n={counts?.[n.count.of] ?? 0} label={n.count.label} />}
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

const THEMES: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function ThemeMenu() {
  const theme = useTheme();
  const Icon = THEMES.find((t) => t.value === theme)?.icon ?? Sun;
  return (
    <MenuButton
      label={`Theme: ${theme}`}
      trigger={<Icon aria-hidden="true" />}
      triggerClassName="dc-btn dc-btn-ghost dc-btn-icon"
      width={160}
      items={THEMES.map((t) => ({ label: t.label, icon: <t.icon aria-hidden="true" className="size-4 dc-t2" />, checked: theme === t.value, onSelect: () => setTheme(t.value) }))}
    />
  );
}

// No page holds any data: the API refuses every request without an admin
// session, and this sends people without one to sign in.
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [open, setOpen] = useState(false);
  const me = useMe();
  const signedIn = Boolean(me.data);
  const counts = useSWR(signedIn ? "/counts" : null, (p: string) => api.get<Counts>(p), { focusThrottleInterval: 60_000, shouldRetryOnError: false });
  const refused = me.error instanceof ApiError && (me.error.status === 401 || me.error.status === 403);

  useEffect(() => {
    const leave = () => {
      // Nothing seen in this session stays in memory for the next one.
      void mutate(() => true, undefined, { revalidate: false });
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    };
    if (refused) leave();
    window.addEventListener(SIGNED_OUT, leave);
    return () => window.removeEventListener(SIGNED_OUT, leave);
  }, [refused, mutate, router]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const signOut = async () => {
    await api.post("/auth/logout").catch(() => undefined);
    await mutate(() => true, undefined, { revalidate: false });
    router.replace("/login");
  };

  const admin = me.data?.admin;
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((n) => !n.role || n.role === admin?.role) }));
  const pages = groups.flatMap((g) => g.items);
  const current = pages.find((n) => pathname.startsWith(n.href));
  return (
    <>
      <aside className="dc-sidebar" data-open={open} aria-label="Admin">
        <div className="dc-switcher">
          <Link prefetch={false} href="/overview" className="flex items-center gap-2 px-1.5" onClick={() => setOpen(false)}>
            <Mark className="size-5 shrink-0" />
            <span>
              <span className="block font-display text-[13px] font-bold">Mashintoch</span>
              <span className="block dc-small dc-t3">Admin</span>
            </span>
          </Link>
        </div>
        <Nav groups={groups} current={current} counts={counts.data} onGo={() => setOpen(false)} />
      </aside>
      {open && <div className="dc-backdrop !z-[35] min-[861px]:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className="dc-main">
        <header className="dc-topbar">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" className="dc-btn dc-btn-ghost dc-btn-icon min-[861px]:hidden" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}>
              <Menu aria-hidden="true" />
            </button>
            <span className="truncate text-[13px] font-medium">{current?.label}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {signedIn && <SearchButton pages={pages} />}
            <ThemeMenu />
            {admin && (
              <MenuButton
                label={`Account: ${admin.email}`}
                trigger={(admin.name ?? admin.email)[0].toUpperCase()}
                triggerClassName="grid size-8 place-items-center rounded-full bg-[var(--c-surface-2)] text-[12px] font-semibold ring-1 ring-[var(--c-border)]"
                width={240}
                header={<p className="truncate px-2 pb-2 pt-1.5 dc-small dc-t2">{admin.email}<span className="block dc-t3">{ROLE_NAME[admin.role]}</span></p>}
                items={[{ label: "Sign out", icon: <LogOut aria-hidden="true" className="size-4 dc-t2" />, onSelect: () => void signOut() }]}
              />
            )}
          </div>
        </header>
        <main className="dc-content">
          {signedIn ? (
            children
          ) : me.error && !refused ? (
            <ErrorNote error={me.error} onRetry={() => void me.mutate()} />
          ) : (
            <div className="grid gap-3" aria-label="Loading">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-64" />
            </div>
          )}
        </main>
      </div>
      <Reauth />
    </>
  );
}
