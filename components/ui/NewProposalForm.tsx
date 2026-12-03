"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import { useToast } from "./Toaster";

interface Opt { id: number; name: string }

/** Cliente + modelo + tabela de preço → cria o rascunho e abre o editor. */
export function NewProposalForm({ clients, templates, tables, preset }: { clients: Opt[]; templates: (Opt & { description: string })[]; tables: Opt[]; preset?: number }) {
  const router = useRouter();
  const toast = useToast();
  const [clientId, setClientId] = useState(preset ? String(preset) : "");
  const [templateId, setTemplateId] = useState("");
  const [priceTableId, setPriceTableId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tpl = templates.find((t) => String(t.id) === templateId);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId) return setError("Escolha o cliente da proposta.");
    setBusy(true);
    setError(null);
    const r = await api<{ id: number }>("/api/proposals", "POST", { clientId: Number(clientId), templateId: templateId ? Number(templateId) : null, priceTableId: priceTableId ? Number(priceTableId) : null });
    setBusy(false);
    if (!r.ok) return setError(r.data.message ?? "Não foi possível criar a proposta.");
    toast({ message: "Rascunho criado. Ajuste os itens e salve." });
    router.push(`/painel/propostas/${r.data.id}/editar`);
  }

  return (
    <form onSubmit={create} noValidate className="stack" style={{ maxWidth: "34rem" }}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="field">
        <label htmlFor="n-c">Cliente</label>
        <select id="n-c" value={clientId} onChange={(e) => setClientId(e.target.value)} aria-invalid={error && !clientId ? true : undefined}>
          <option value="">Escolha…</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="n-t">Modelo</label>
        <select id="n-t" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
          <option value="">Em branco</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <span className="hint">{tpl ? tpl.description : "Em branco: um item para preencher; título e validade padrão."}</span>
      </div>
      <div className="field">
        <label htmlFor="n-p">Tabela de preço</label>
        <select id="n-p" value={priceTableId} onChange={(e) => setPriceTableId(e.target.value)}>
          <option value="">Padrão (preço base)</option>
          {tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <span className="hint">Define o preço dos itens que você puxar do catálogo no editor.</span>
      </div>
      <div className="row"><button className="btn primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? "Criando…" : "Criar rascunho"}</button></div>
    </form>
  );
}
