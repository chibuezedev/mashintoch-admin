import type { Metadata } from "next";
import { TemplatesView } from "./templates-view";

export const metadata: Metadata = { title: "Email templates" };

export default function Page() {
  return <TemplatesView />;
}
