"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/action";
import { api } from "@/lib/api";
import { PRODUCT_NAME } from "@/lib/labels";
import type { Product } from "@/lib/types";

const PRODUCTS = Object.keys(PRODUCT_NAME) as Product[];

export function CreateUser({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  return (
    <ActionDialog
      onClose={onClose}
      onDone={() => undefined}
      spec={{
        title: "Add a user",
        intro: "They get an email to confirm their address and set a password. The account can't be used until they do.",
        confirm: "Add and send the email",
        reason: false,
        ready: Boolean(name.trim() && email.trim() && products.length),
        fields: (
          <>
            <label className="dc-field">
              <span className="dc-label">Name</span>
              <input className="dc-input" maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="dc-field">
              <span className="dc-label">Email</span>
              <input className="dc-input" type="email" maxLength={254} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <fieldset>
              <legend className="dc-label mb-1.5">Products</legend>
              <div className="flex flex-wrap gap-4">
                {PRODUCTS.map((p) => (
                  <label key={p} className="flex items-center gap-2">
                    <input type="checkbox" checked={products.includes(p)} onChange={(e) => setProducts(e.target.checked ? [...products, p] : products.filter((x) => x !== p))} />
                    {PRODUCT_NAME[p]}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ),
        run: async () => {
          const made = await api.post<{ id: string; sent: boolean }>("/users", { name: name.trim(), email: email.trim(), products });
          onDone(made.id);
          return made.sent ? `Added. The email went to ${email.trim()}` : "Added, but the email couldn't be sent. Resend it from their page.";
        },
      }}
    />
  );
}
