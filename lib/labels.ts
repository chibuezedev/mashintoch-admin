import type { InboxSource, Product, Role } from "@/lib/types";

export const PRODUCT_NAME: Record<Product, string> = { chatterly: "Chatterly", perceptos: "PerceptOS" };
export const planName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);
export const PLANS: [string, string][] = [
  ...["free", "creator", "pro", "studio"].map((p): [string, string] => [`chatterly:${p}`, `Chatterly ${planName(p)}`]),
  ...["free", "starter", "pro", "business", "enterprise"].map((p): [string, string] => [`perceptos:${p}`, `PerceptOS ${planName(p)}`]),
];
export const SOURCE_NAME: Record<InboxSource, string> = { mail: "Mailbox", contact: "Messages", newsletter: "Waitlist and newsletter", hub: "Hub suggestions", guests: "Show guests" };
export const ROLE_NAME: Record<Role, string> = { owner: "Owner", admin: "Admin", support: "Support", viewer: "Viewer" };
export const ROLE_CAN: Record<Exclude<Role, "owner">, string> = {
  admin: "Everything except the Team page.",
  support: "Reads everything, and replies to and emails users. No credits, billing, deletes or roles.",
  viewer: "Reads everything, changes nothing.",
};
// "show_created" -> "Show created"
// Old records can lack any field, so every formatter takes a missing value.
export const words = (s: string | null | undefined) => (s ? planName(s.replace(/[._]/g, " ").toLowerCase()) : "–");
export const ENDPOINTS = ["detect", "classify", "segment", "pose", "face", "ocr", "moderate", "depth", "pipeline", "video", "data_basic_scan", "data_deep_scan", "annotate", "pii_scan"];
export const duration = (s: number | null | undefined) => (s == null ? "–" : s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`);
// Minor units: cents or kobo.
export const money = (minor: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);
