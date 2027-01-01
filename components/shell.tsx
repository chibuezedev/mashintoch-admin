"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Boxes, ChartColumn, CreditCard, Inbox, LogOut, type LucideIcon, Megaphone, Menu, Mic, Monitor, Moon, ScanEye, ScrollText, Sun, Users } from "lucide-react";
import useSWR, { useSWRConfig } from "swr";
import { Mark } from "@/components/logo";
import { MenuButton } from "@/components/menu";
import { Reauth } from "@/components/reauth";
import { ErrorNote, Skeleton } from "@/components/ui";
import { api, ApiError, SIGNED_OUT } from "@/lib/api";
import { setTheme, useTheme } from "@/lib/theme";
import type { ThemeChoice } from "@/lib/theme-key";
import type { InboxCounts, Me } from "@/lib/types";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/users", label: "Users", icon: Users },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/perceptos", label: "PerceptOS", icon: ScanEye },
  { href: "/chatterly", label: "Chatterly", icon: Mic },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/hub", label: "Hub", icon: Boxes },
  { href: "/updates", label: "Updates", icon: Megaphone },
  { href: "/metrics", label: "Metrics", icon: ChartColumn },
  { href: "/health", label: "Health", icon: Activity },
  { href: "/audit", label: "Audit log", icon: ScrollText },
];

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
  const me = useSWR("/auth/me", (p: string) => api.get<Me>(p), { shouldRetryOnError: false, revalidateOnFocus: false });
  const signedIn = Boolean(me.data);
  const counts = useSWR(signedIn ? "/inbox/counts" : null, (p: string) => api.get<InboxCounts>(p), { revalidateOnFocus: false });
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

  const signOut = async () => {
    await api.post("/auth/logout").catch(() => undefined);
    await mutate(() => true, undefined, { revalidate: false });
    router.replace("/login");
  };

  const current = NAV.find((n) => pathname.startsWith(n.href));
  const admin = me.data?.admin;
  return (
    <>
      <aside className="dc-sidebar" data-open={open} aria-label="Admin">
        <div className="dc-switcher">
          <Link prefetch={false} href="/users" className="flex items-center gap-2 px-1.5" onClick={() => setOpen(false)}>
            <Mark className="size-5 shrink-0" />
            <span>
              <span className="block font-display text-[13px] font-bold">Mashintoch</span>
              <span className="block dc-small dc-t3">Admin</span>
            </span>
          </Link>
        </div>
        <nav className="dc-nav grid content-start gap-0.5" aria-label="Sections">
          {NAV.map((n) => (
            <Link key={n.href} prefetch={false} href={n.href} onClick={() => setOpen(false)} aria-current={current === n ? "page" : undefined} className="dc-nav-item">
              <n.icon aria-hidden="true" /> {n.label}
              {n.href === "/inbox" && Boolean(counts.data?.unread) && (
                <span className="dc-badge dc-badge-accent ml-auto" aria-label={`${counts.data!.unread} unread`}>
                  {counts.data!.unread}
                </span>
              )}
            </Link>
          ))}
        </nav>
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
            <ThemeMenu />
            {admin && (
              <MenuButton
                label={`Account: ${admin.email}`}
                trigger={(admin.name ?? admin.email)[0].toUpperCase()}
                triggerClassName="grid size-8 place-items-center rounded-full bg-[var(--c-surface-2)] text-[12px] font-semibold ring-1 ring-[var(--c-border)]"
                width={240}
                header={<p className="truncate px-2 pb-2 pt-1.5 dc-small dc-t2">{admin.email}</p>}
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
