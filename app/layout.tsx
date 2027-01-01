import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/toast";
import { DEFAULT_THEME, HEAD_SCRIPT } from "@/lib/theme-key";
import "./globals.css";
import "./console.css";

const unbounded = localFont({
  src: [
    { path: "./fonts/unbounded/unbounded-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/unbounded/unbounded-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-unbounded",
});
const onest = localFont({
  src: [
    { path: "./fonts/onest/onest-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/onest/onest-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/onest/onest-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-onest",
});

export const metadata: Metadata = {
  title: { default: "Mashintoch Admin", template: "%s · Mashintoch Admin" },
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/favicon.svg", type: "image/svg+xml" }] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={DEFAULT_THEME} className={`${unbounded.variable} ${onest.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body>
        <div className="dc">
          {children}
          <Toaster />
        </div>
      </body>
    </html>
  );
}
