import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewProposalForm } from "@/components/ui/NewProposalForm";
import { listTemplates, listPriceTables } from "@/lib/server/catalog";
import { listClients } from "@/lib/server/clients";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Nova proposta" };

export default async function NewProposalPage({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const clients = listClients(user, { pageSize: 100 }).items;
  return (
    <>
      <div className="page-head"><div><h1>Nova proposta</h1><p>Escolha o cliente e, se quiser, um modelo. Você edita tudo no passo seguinte.</p></div></div>
      {clients.length === 0 ? (
        <EmptyState title="Cadastre um cliente primeiro" action={<Link className="btn primary" href="/painel/clientes">Cadastrar cliente</Link>}>A proposta nasce ligada a um cliente: ele fornece nome, contato e e-mail de envio.</EmptyState>
      ) : (
        <NewProposalForm clients={clients.map((c) => ({ id: c.id, name: c.name }))} templates={listTemplates().map((t) => ({ id: t.id, name: t.name, description: t.description }))} tables={listPriceTables().map((t) => ({ id: t.id, name: t.name }))} preset={sp.cliente ? Number(sp.cliente) : undefined} />
      )}
    </>
  );
}
