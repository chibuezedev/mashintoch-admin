// The browser may talk to the Mashintoch API and Google sign-in, nothing else.
const api = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "").origin;
  } catch {
    return "";
  }
})();
const dev = process.env.NODE_ENV !== "production";
if (!api && !dev) throw new Error("NEXT_PUBLIC_API_URL must be set to the API's origin, e.g. https://api.mashintoch.com");

const GOOGLE = "https://accounts.google.com";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE}${dev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE}`,
  // A mailbox email's frame inherits this. Its own policy blocks images until
  // someone presses "Load images" (components/mail-html.tsx).
  "img-src 'self' data: https:",
  "font-src 'self'",
  `connect-src 'self' ${api} ${GOOGLE}${dev ? " ws:" : ""}`,
  `frame-src ${GOOGLE}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Google's sign-in window reports back to this one.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [{ source: "/", destination: "/overview", permanent: false }];
  },
};

export default config;
