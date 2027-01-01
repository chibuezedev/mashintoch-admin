import type { Metadata } from "next";
import { Suspense } from "react";
import { HealthView } from "./health-view";

export const metadata: Metadata = { title: "Health" };

export default function Page() {
  return (
    <Suspense>
      <HealthView />
    </Suspense>
  );
}
