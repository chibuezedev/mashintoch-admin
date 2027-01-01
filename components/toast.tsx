"use client";

import { useSyncExternalStore } from "react";
import { Check, CircleAlert, Info, X } from "lucide-react";

// A tiny toast store: toast("Key copied") from anywhere, <Toaster /> once.

type Kind = "success" | "error" | "info";
type Toast = { id: number; message: string; kind: Kind; undo?: () => void };

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function toast(message: string, kind: Kind = "success", undo?: () => void) {
  const id = ++seq;
  toasts = [...toasts.slice(-2), { id, message, kind, undo }];
  emit();
  window.setTimeout(() => dismiss(id), kind === "error" || undo ? 6000 : 3500);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const EMPTY: Toast[] = [];

const ICON = { success: Check, error: CircleAlert, info: Info };

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {list.map((t) => {
        const Icon = ICON[t.kind];
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className="dc-toast toast-in pointer-events-auto"
          >
            <Icon aria-hidden="true" className={`size-4 shrink-0 ${t.kind === "error" ? "text-[var(--c-danger)]" : t.kind === "success" ? "text-[var(--c-ok)]" : "text-[var(--c-info)]"}`} />
            <p className="flex-1">{t.message}</p>
            {t.undo && (
              <button
                type="button"
                onClick={() => {
                  t.undo?.();
                  dismiss(t.id);
                }}
                className="dc-btn dc-btn-ghost dc-btn-sm"
              >
                Undo
              </button>
            )}
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="dc-btn dc-btn-ghost dc-btn-sm dc-btn-icon">
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
