"use client";

import { apiQuery, currentTab, FilterRow, SelectFilter, TabBar, TextFilter } from "@/components/filters";
import { ListTable, useApi, UserLink } from "@/components/list";
import { StateBadge } from "@/components/status";
import { TableCard } from "@/components/table";
import { count, ErrorNote, ListSkeleton, num, PageHeader, Stat, StatsSkeleton, When } from "@/components/ui";
import { duration, words } from "@/lib/labels";
import type { Person } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const TABS: ["episodes" | "shows" | "rehearsals" | "usage", string][] = [
  ["episodes", "Episodes"],
  ["shows", "Shows"],
  ["rehearsals", "Rehearsals"],
  ["usage", "Co-host and credits"],
];

interface Episode {
  id: string;
  title: string;
  show: string | null;
  user: Person | null;
  status: string;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  credits: number;
  cohostSeconds: number;
  createdAt: string;
}
interface Show {
  id: string;
  name: string;
  format: string;
  visibility: string;
  user: Person | null;
  episodes: number;
  ran: number;
  createdAt: string;
}
interface Rehearsal {
  id: string;
  user: Person | null;
  mode: string;
  status: string;
  durationSec: number;
  endReason: string | null;
  createdAt: string;
}
type Kinds = Record<"live_minute" | "cohost_speech" | "rehearse_minute" | "rehearse_speech" | "ai_production", { credits: number; quantity: number }>;
interface Usage {
  days: number;
  credits: number;
  kinds: Kinds;
  users: { user: Person | null; credits: number; kinds: Kinds }[];
}

const ran = (e: Episode) => (e.startedAt && e.endedAt ? duration((Date.parse(e.endedAt) - Date.parse(e.startedAt)) / 1000) : null);

function UsageTab({ path }: { path: string }) {
  const { data, error, mutate } = useApi<Usage>(path);
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <div className="grid gap-4"><StatsSkeleton /><ListSkeleton /></div>;
  const k = data.kinds;
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Credits used" value={num(data.credits)} />
        <Stat label="Live time" value={`${num(k.live_minute.quantity)} min`} />
        <Stat label="Co-host speaking" value={duration(k.cohost_speech.quantity + k.rehearse_speech.quantity)} foot="Studio and rehearsals" />
        <Stat label="Rehearsing" value={`${num(k.rehearse_minute.quantity)} min`} />
      </div>
      <TableCard
        title="By user"
        head={["User", "Credits", "Live", "Co-host, studio", "Rehearsing", "Co-host, rehearsals", "Recaps"]}
        empty="No credits used in this period"
        rows={data.users.map((u) => [
          <UserLink key="u" user={u.user} />,
          num(u.credits),
          `${num(u.kinds.live_minute.quantity)} min`,
          duration(u.kinds.cohost_speech.quantity),
          `${num(u.kinds.rehearse_minute.quantity)} min`,
          duration(u.kinds.rehearse_speech.quantity),
          num(u.kinds.ai_production.quantity),
        ])}
      />
    </div>
  );
}

export function ChatterlyView() {
  const f = useFilters();
  const tab = currentTab(f, TABS);
  const who = <TextFilter f={f} name="user" placeholder="User's email or ID" />;
  return (
    <>
      <PageHeader title="Chatterly" sub="Shows, episodes, rehearsals and co-host usage. What was said is never shown here." />
      <TabBar f={f} tabs={TABS} label="Section" />
      {tab === "episodes" && (
        <>
          <FilterRow>
            {who}
            <TextFilter f={f} name="q" placeholder="Title" />
            <SelectFilter f={f} name="status" label="Status" options={["draft", "scheduled", "live", "ended", "cancelled"].map((s) => [s, words(s)])} />
          </FilterRow>
          <ListTable<Episode>
            path={`/chatterly/episodes${apiQuery(f)}`}
            f={f}
            title={(d) => count(d.total, "episode")}
            head={["Episode", "Show", "Host", "Status", "When", "Ran for", "Co-host spoke", "Credits"]}
            empty="No episodes match"
            row={(e) => [e.title, e.show, <UserLink key="u" user={e.user} />, <StateBadge key="s" value={e.status} />, <When key="t1" at={e.startedAt ?? e.scheduledAt ?? e.createdAt} />, ran(e), e.cohostSeconds ? duration(e.cohostSeconds) : null, num(e.credits)]}
          />
        </>
      )}
      {tab === "shows" && (
        <>
          <FilterRow>
            {who}
            <TextFilter f={f} name="q" placeholder="Name" />
          </FilterRow>
          <ListTable<Show>
            path={`/chatterly/shows${apiQuery(f)}`}
            f={f}
            title={(d) => count(d.total, "show")}
            head={["Show", "Host", "Format", "Visibility", "Episodes", "Went live", "Created"]}
            empty="No shows match"
            row={(s) => [s.name, <UserLink key="u" user={s.user} />, words(s.format), words(s.visibility), num(s.episodes), num(s.ran), <When key="t2" at={s.createdAt} as="date" />]}
          />
        </>
      )}
      {tab === "rehearsals" && (
        <>
          <FilterRow>{who}</FilterRow>
          <ListTable<Rehearsal>
            path={`/chatterly/sessions${apiQuery(f)}`}
            f={f}
            title={(d) => count(d.total, "rehearse session")}
            head={["Started", "User", "Mode", "Status", "Length", "Ended because"]}
            empty="No sessions"
            row={(s) => [<When key="t3" at={s.createdAt} />, <UserLink key="u" user={s.user} />, words(s.mode), words(s.status), duration(s.durationSec), s.endReason && words(s.endReason)]}
          />
        </>
      )}
      {tab === "usage" && (
        <>
          <FilterRow>
            {who}
            <SelectFilter f={f} name="days" label="Period" options={[["7", "7 days"], ["90", "90 days"]]} any="30 days" />
          </FilterRow>
          <UsageTab path={`/chatterly/usage${apiQuery(f)}`} />
        </>
      )}
    </>
  );
}
