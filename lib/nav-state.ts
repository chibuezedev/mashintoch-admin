"use client";

import { useSyncExternalStore } from "react";

const KEY = "admin-nav-closed";
const NONE: string[] = [];
const listeners = new Set<() => void>();
let closed: string[] | null = null;

const read = () => {
  if (closed) return closed;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    closed = Array.isArray(saved) ? saved.filter((x) => typeof x === "string") : NONE;
  } catch {
    closed = NONE;
  }
  return closed;
};

export function toggleGroup(name: string) {
  const now = read();
  closed = now.includes(name) ? now.filter((n) => n !== name) : [...now, name];
  try {
    localStorage.setItem(KEY, JSON.stringify(closed));
  } catch {
    // Storage blocked: it lasts until the page is closed.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The sidebar groups this browser has collapsed. */
export const useClosedGroups = () => useSyncExternalStore(subscribe, read, () => NONE);
