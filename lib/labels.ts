import type { InboxSource, Product } from "@/lib/types";

export const PRODUCT_NAME: Record<Product, string> = { chatterly: "Chatterly", perceptos: "PerceptOS" };
export const planName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);
export const PLANS: [string, string][] = [
  ...["free", "creator", "pro", "studio"].map((p): [string, string] => [`chatterly:${p}`, `Chatterly ${planName(p)}`]),
  ...["free", "starter", "pro", "business", "enterprise"].map((p): [string, string] => [`perceptos:${p}`, `PerceptOS ${planName(p)}`]),
];
export const SOURCE_NAME: Record<InboxSource, string> = { contact: "Messages", newsletter: "Waitlist and newsletter", hub: "Hub suggestions", guests: "Show guests" };
// "show_created" -> "Show created"
export const words = (s: string) => planName(s.replace(/[._]/g, " ").toLowerCase());
