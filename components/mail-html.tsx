"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Callout, Segmented } from "@/components/ui";

const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]}'])/g;

/** Plain text, with its web links clickable. */
export const Linked = ({ text }: { text: string }) => (
  <p className="whitespace-pre-wrap break-words text-[15px]">
    {text.split(LINK).map((part, i) =>
      i % 2 ? (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2">
          {part}
        </a>
      ) : (
        part
      ),
    )}
  </p>
);

// The API has cleaned the HTML already. This is the second wall: no scripts,
// no forms, no access to the portal, and no images until asked, since loading
// one tells the sender it was opened.
const frame = (html: string, images: boolean) =>
  `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:${images ? " https:" : ""}"><meta name="referrer" content="no-referrer"><base target="_blank"><style>body{margin:16px;font:15px/1.5 system-ui,sans-serif;color:#1a1f18;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${html}`;

export function MailBody({ html, text }: { html: string | null; text: string | null }) {
  const [images, setImages] = useState(false);
  const [view, setView] = useState<"email" | "text">("email");
  if (!html) return text ? <Linked text={text} /> : <p className="dc-t2">This email has no text.</p>;
  const blocked = !images && /<img[^>]+src="https:/i.test(html);
  return (
    <div className="grid gap-3">
      {text && (
        <div>
          <Segmented label="Show as" value={view} onChange={setView} options={[{ value: "email", label: "Email" }, { value: "text", label: "Plain text" }]} />
        </div>
      )}
      {view === "text" && text ? (
        <Linked text={text} />
      ) : (
        <>
          {blocked && (
            <Callout
              tone="neutral"
              action={
                <button type="button" className="dc-btn dc-btn-secondary dc-btn-sm" onClick={() => setImages(true)}>
                  <ImageOff aria-hidden="true" /> Load images
                </button>
              }
            >
              Images are blocked. Loading them tells the sender you opened this.
            </Callout>
          )}
          <iframe key={String(images)} title="Email" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={frame(html, images)} className="h-[55vh] min-h-[280px] w-full resize-y rounded-[var(--r-md)] border border-[var(--c-border)] bg-white" />
        </>
      )}
    </div>
  );
}
