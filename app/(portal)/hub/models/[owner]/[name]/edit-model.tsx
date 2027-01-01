"use client";

import { useApi } from "@/components/list";
import { ModelForm } from "@/components/model-form";
import { ErrorNote, Skeleton } from "@/components/ui";
import type { HubModel } from "@/lib/types";

export function EditModel({ path }: { path: string }) {
  const { data, error, mutate } = useApi<{ model: HubModel }>(path);
  if (error) return <ErrorNote error={error} onRetry={() => void mutate()} />;
  if (!data) return <Skeleton className="h-96" />;
  return <ModelForm key={data.model.updatedAt} model={data.model} onSaved={() => void mutate()} />;
}
