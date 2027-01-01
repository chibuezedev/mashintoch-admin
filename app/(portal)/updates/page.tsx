import type { Metadata } from "next";
import { Suspense } from "react";
import { UpdatesView } from "./updates-view";

export const metadata: Metadata = { title: "Updates" };

export default function Page() {
  return (
    <Suspense>
      <UpdatesView />
    </Suspense>
  );
}
