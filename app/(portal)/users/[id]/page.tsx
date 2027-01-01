import type { Metadata } from "next";
import { UserView } from "./user-view";

// No name or email in the title: it would stay in the browser's history.
export const metadata: Metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  return <UserView id={(await params).id} />;
}
