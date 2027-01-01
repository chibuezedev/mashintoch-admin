"use client";

import Link from "next/link";
import useSWR from "swr";
import { Pager } from "@/components/pager";
import { TableCard } from "@/components/table";
import { ErrorNote, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Page, Person } from "@/lib/types";
import type { useFilters } from "@/lib/use-filters";

export const useApi = <T,>(path: string) => useSWR(path, (p: string) => api.get<T>(p), { keepPreviousData: true, revalidateOnFocus: false, shouldRetryOnError: false });

export const UserLink = ({ user }: { user: Person | null }) =>
  user ? (
    <Link prefetch={false} href={`/users/${user.id}`} className="underline-offset-2 hover:underline">
      {user.email}
    </Link>
  ) : (
    <span className="dc-t3">Deleted user</span>
  );

/** A page of rows from the API, with loading, errors and paging. */
export function ListTable<T, P extends Page<T> = Page<T>>({ path, f, title, head, row, empty }: { path: string; f: ReturnType<typeof useFilters>; title: (d: P) => string; head: string[]; row: (item: T, reload: () => void) => React.ReactNode[]; empty: string }) {
  const { data, error, mutate } = useApi<P>(path);
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <Skeleton className="h-80" />;
  return (
    <>
      <TableCard title={title(data)} head={head} rows={data.items.map((i) => row(i, () => void mutate()))} empty={empty} />
      <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => f.set({ page: p > 1 ? String(p) : undefined })} />
    </>
  );
}
