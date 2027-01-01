"use client";

import { useEffect, useRef, useState } from "react";

/** A search box that applies itself shortly after typing stops. */
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [text, setText] = useState(value);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const apply = (v: string, wait: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onChange(v.trim()), wait);
  };
  return (
    <input
      type="search"
      className="dc-input"
      aria-label={placeholder}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        apply(e.target.value, 350);
      }}
      onKeyDown={(e) => e.key === "Enter" && apply(text, 0)}
    />
  );
}
