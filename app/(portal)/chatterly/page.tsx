import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatterlyView } from "./chatterly-view";

export const metadata: Metadata = { title: "Chatterly" };

export default function Page() {
  return (
    <Suspense>
      <ChatterlyView />
    </Suspense>
  );
}
