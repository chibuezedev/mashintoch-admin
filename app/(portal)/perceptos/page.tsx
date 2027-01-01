import type { Metadata } from "next";
import { Suspense } from "react";
import { PerceptosView } from "./perceptos-view";

export const metadata: Metadata = { title: "PerceptOS" };

export default function Page() {
  return (
    <Suspense>
      <PerceptosView />
    </Suspense>
  );
}
