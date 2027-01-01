import type { Metadata } from "next";
import { EditModel } from "./edit-model";

export const metadata: Metadata = { title: "Edit a model" };

export default async function Page({ params }: { params: Promise<{ owner: string; name: string }> }) {
  const { owner, name } = await params;
  return <EditModel path={`/hub/models/${owner}/${name}`} />;
}
