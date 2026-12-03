"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useToast } from "./Toaster";

/**
 * Botão que chama a API. `confirm` pede um segundo clique (4 s) em vez de window.confirm;
 * `undo` mostra "Desfazer" no aviso e chama a ação inversa.
 */
export function ActionButton({
  action, method = "POST", body, label, pendingLabel = "Aguarde…", confirm, successMessage, undo, redirectTo, className = "btn", refresh = true, title,
}: {
  action: string;
  method?: "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  label: string;
  pendingLabel?: string;
  confirm?: string;
  successMessage?: string;
  undo?: { action: string; method?: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; message?: string };
  redirectTo?: string;
  className?: string;
  refresh?: boolean;
  title?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function click() {
    if (confirm && !armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 4000);
      return;
    }
    setArmed(false);
    setBusy(true);
    const r = await api(action, method, body);
    setBusy(false);
    if (!r.ok) {
      toast({ kind: "err", message: r.data.message ?? "Não foi possível concluir." });
      return;
    }
    toast({
      message: successMessage ?? "Feito.",
      undo: undo
        ? async () => {
            const u = await api(undo.action, undo.method ?? "PATCH", undo.body);
            toast(u.ok ? { message: undo.message ?? "Ação desfeita." } : { kind: "err", message: u.data.message ?? "Não foi possível desfazer." });
            router.refresh();
          }
        : undefined,
    });
    if (redirectTo) router.push(redirectTo);
    if (refresh) router.refresh();
  }

  return (
    <button type="button" className={className} onClick={click} disabled={busy} aria-busy={busy} title={title}>
      {busy ? pendingLabel : armed ? confirm : label}
    </button>
  );
}
