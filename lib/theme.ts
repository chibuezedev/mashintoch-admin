"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, THEME_KEY, type ThemeChoice } from "@/lib/theme-key";

export function setTheme(value: ThemeChoice) {
  document.documentElement.setAttribute("data-theme", value);
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {
    // Storage blocked: the choice applies to this page.
  }
}

const subscribe = (cb: () => void) => {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

export const useTheme = () =>
  useSyncExternalStore<ThemeChoice>(
    subscribe,
    () => (document.documentElement.getAttribute("data-theme") as ThemeChoice) ?? DEFAULT_THEME,
    () => DEFAULT_THEME,
  );
