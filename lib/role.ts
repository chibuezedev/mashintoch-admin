"use client";

import useSWR from "swr";
import { api } from "@/lib/api";
import type { Me, Role } from "@/lib/types";

const ORDER: Role[] = ["viewer", "support", "admin", "owner"];

/** Who is signed in. Loaded once by the shell. */
export const useMe = () => useSWR("/auth/me", (p: string) => api.get<Me>(p), { shouldRetryOnError: false, revalidateOnFocus: false, revalidateIfStale: false });

/** Hides what the API would refuse. The API decides; this only keeps the page honest. */
export function useCan(role: Role) {
  const mine = useMe().data?.admin.role;
  return mine !== undefined && ORDER.indexOf(mine) >= ORDER.indexOf(role);
}
