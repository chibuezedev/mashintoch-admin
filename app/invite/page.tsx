import type { Metadata } from "next";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Invite" };

export default function Page() {
  return <InviteForm />;
}
