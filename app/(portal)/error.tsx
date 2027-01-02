"use client";

import { ErrorNote, PageHeader } from "@/components/ui";

export default function PortalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <PageHeader title="This page couldn't be shown" sub="The rest of the portal still works." />
      <ErrorNote error={error} onRetry={reset} />
    </>
  );
}
