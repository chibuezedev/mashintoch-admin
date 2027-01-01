import type { Metadata } from "next";
import { Suspense } from "react";
import { NewModel } from "./new-model";

export const metadata: Metadata = { title: "Add a model" };

export default function Page() {
  return (
    <Suspense>
      <NewModel />
    </Suspense>
  );
}
