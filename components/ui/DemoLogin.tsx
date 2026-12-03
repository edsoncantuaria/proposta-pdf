"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

export function DemoLogin({ accounts, password }: { accounts: { label: string; email: string }[]; password: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function go(email: string) {
    setBusy(email);
    setError(null);
    const r = await api("/api/auth/login", "POST", { email, password });
    setBusy(null);
    if (!r.ok) return setError(r.data.message ?? "Não foi possível entrar.");
    router.push("/painel");
    router.refresh();
  }
  return (
    <div className="demo-box">
      <p style={{ margin: "0 0 .5rem" }}><strong style={{ color: "var(--fg)" }}>Conta de demonstração.</strong> Dados fictícios; o dono pode restaurar o demo em Configurações.</p>
      <div className="row">
        {accounts.map((a) => (
          <button key={a.email} type="button" className="btn sm" disabled={busy !== null} onClick={() => go(a.email)}>{busy === a.email ? "Entrando…" : a.label}</button>
        ))}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}
