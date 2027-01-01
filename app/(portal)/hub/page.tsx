import type { Metadata } from "next";
import { Suspense } from "react";
import { HubView } from "./hub-view";

export const metadata: Metadata = { title: "Hub" };

export default function Page() {
  return (
    <Suspense>
      <HubView />
    </Suspense>
  );
}
