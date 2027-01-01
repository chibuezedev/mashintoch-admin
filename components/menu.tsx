"use client";

import type React from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";

export type MenuItem = {
  label: React.ReactNode;
  icon?: React.ReactNode;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
  // Set for a choice (menuitemradio); undefined for a plain action.
  checked?: boolean;
};

const GAP = 6;
const EDGE = 8;

/**
 * A menu button whose menu is portalled above everything (tables, cards,
 * overflow), placed at the trigger and flipped up near the bottom of the
 * screen. Arrow keys, Home/End, Escape and Tab work as in the ARIA pattern.
 */
export function MenuButton({
  label,
  items,
  header,
  trigger,
  triggerClassName = "dc-btn dc-btn-ghost dc-btn-sm dc-btn-icon",
  width = 170,
}: {
  label: string;
  items: MenuItem[];
  header?: React.ReactNode;
  trigger?: React.ReactNode;
  triggerClassName?: string;
  width?: number;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const focusOn = useRef<"first" | "last">("first");

  const close = useCallback((refocus = false) => {
    setOpen(false);
    setPos(null);
    if (refocus) btn.current?.focus();
  }, []);

  const place = useCallback(() => {
    const b = btn.current?.getBoundingClientRect();
    const m = menu.current;
    if (!b || !m) return;
    const h = m.offsetHeight;
    const w = m.offsetWidth;
    const below = window.innerHeight - b.bottom - GAP - EDGE;
    const up = h > below && b.top - GAP - EDGE > below;
    const top = up ? Math.max(EDGE, b.top - GAP - h) : Math.min(b.bottom + GAP, window.innerHeight - EDGE - h);
    const left = Math.min(Math.max(EDGE, b.right - w), window.innerWidth - EDGE - w);
    setPos({ top, left, up });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  // Focus once placed: a hidden menu can't take focus.
  const placed = pos !== null;
  useEffect(() => {
    if (!placed) return;
    const items = menu.current?.querySelectorAll<HTMLElement>("[role^='menuitem']");
    items?.[focusOn.current === "first" ? 0 : items.length - 1]?.focus();
  }, [placed]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !btn.current?.contains(t)) close();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place, close]);

  const openWith = (at: "first" | "last") => {
    focusOn.current = at;
    setRoot(btn.current?.closest<HTMLElement>(".dc") ?? document.body);
    setOpen(true);
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const list = [...(menu.current?.querySelectorAll<HTMLElement>("[role^='menuitem']") ?? [])];
    const i = list.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => {
      e.preventDefault();
      list[(n + list.length) % list.length]?.focus();
    };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      close(true);
    }
  };

  const select = (it: MenuItem) => {
    close(true);
    it.onSelect?.();
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className={triggerClassName}
        onClick={() => (open ? close() : openWith("first"))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openWith(e.key === "ArrowDown" ? "first" : "last");
          }
        }}
      >
        {trigger ?? <MoreHorizontal aria-hidden="true" />}
      </button>
      {open &&
        root &&
        createPortal(
          <div
            ref={menu}
            id={id}
            role="menu"
            aria-label={label}
            className="dc-menu"
            data-side={pos?.up ? "top" : "bottom"}
            style={{ position: "fixed", zIndex: 75, top: pos?.top ?? 0, left: pos?.left ?? 0, width, minWidth: 0, visibility: pos ? "visible" : "hidden" }}
            onKeyDown={onMenuKey}
            onClick={(e) => e.stopPropagation()}
          >
            {header}
            {items.map((it, k) => {
              const role = it.checked === undefined ? "menuitem" : "menuitemradio";
              const cls = `dc-menu-item ${it.danger ? "text-[var(--c-danger)]" : ""}`;
              const body = (
                <>
                  {it.icon}
                  {it.label}
                </>
              );
              return it.href ? (
                <Link key={k} prefetch={false} href={it.href} role={role} tabIndex={-1} className={cls} onClick={() => select(it)}>
                  {body}
                </Link>
              ) : (
                <button key={k} type="button" role={role} aria-checked={it.checked} data-active={it.checked || undefined} tabIndex={-1} className={cls} onClick={() => select(it)}>
                  {body}
                </button>
              );
            })}
          </div>,
          root,
        )}
    </>
  );
}
