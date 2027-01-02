"use client";

import { useState } from "react";
import { ExternalLink, Mail, Undo2 } from "lucide-react";
import { ActionDialog, type ActionSpec } from "@/components/action";
import { MenuButton, type MenuItem } from "@/components/menu";
import { api } from "@/lib/api";
import { useCan } from "@/lib/role";
import type { PaymentRow } from "@/lib/types";

/** What can be done with one payment: see it in Paystack, record a refund, send the receipt again. */
export function PaymentActions({ p, onChanged }: { p: PaymentRow; onChanged: () => void }) {
  const [action, setAction] = useState<ActionSpec | null>(null);
  const canManage = useCan("admin");
  const path = `/billing/payments/${p.product}/${encodeURIComponent(p.reference)}`;
  const icon = "size-4 dc-t2";
  const items: MenuItem[] = [
    ...(p.paystackUrl ? [{ label: "Open in Paystack", icon: <ExternalLink aria-hidden="true" className={icon} />, onSelect: () => window.open(p.paystackUrl!, "_blank", "noopener,noreferrer") }] : []),
    ...(canManage && p.receipt
      ? [
          {
            label: "Send the receipt again",
            icon: <Mail aria-hidden="true" className={icon} />,
            onSelect: () =>
              setAction({ title: "Send the receipt again", intro: `Receipt ${p.receipt!.number} for ${p.display} goes to the customer's email.`, confirm: "Send", reason: false, run: async () => (await api.post(`${path}/receipt`), "Receipt sent") }),
          },
        ]
      : []),
    ...(canManage && p.status === "success"
      ? [
          {
            label: "Mark refunded",
            icon: <Undo2 aria-hidden="true" className="size-4" />,
            danger: true,
            onSelect: () =>
              setAction({
                title: `Mark ${p.display} refunded`,
                intro: "Refund it in Paystack first. This only records it here: no money moves, and their plan and credits stay as they are.",
                confirm: "Mark refunded",
                danger: true,
                run: async (reason) => (await api.post(`${path}/refunded`, { reason }), "Marked refunded"),
              }),
          },
        ]
      : []),
  ];
  return (
    <>
      {items.length > 0 && <MenuButton label={`Actions for ${p.reference}`} items={items} width={210} />}
      {action && <ActionDialog spec={action} onClose={() => setAction(null)} onDone={onChanged} />}
    </>
  );
}
