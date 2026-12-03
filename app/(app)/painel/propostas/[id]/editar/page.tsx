import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProposalEditor } from "@/components/ProposalEditor";
import { aiAvailable } from "@/lib/server/ai";
import { listCatalog, listPriceTables, priceFor } from "@/lib/server/catalog";
import { AppError } from "@/lib/server/core";
import { get } from "@/lib/server/db";
import { getRow, loadVersion } from "@/lib/server/proposals";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Editar proposta" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  let row;
  try {
    row = getRow(user, id);
  } catch (e) {
    if (e instanceof AppError) notFound();
    throw e;
  }
  if (row.status === "aceita" || row.status === "recusada") {
    return (
      <section className="state">
        <h2>Esta proposta foi encerrada</h2>
        <p>O cliente já respondeu e a versão aceita não pode mais mudar. Para negociar de novo, duplique a proposta na tela anterior.</p>
        <Link className="btn primary" href={`/painel/propostas/${id}`}>Voltar à proposta</Link>
      </section>
    );
  }
  const content = loadVersion(id, row.current_version);
  const locked = !!get<{ locked: number }>("SELECT locked FROM proposal_versions WHERE proposal_id = ? AND version = ?", id, row.current_version)?.locked;
  const catalog = listCatalog({ pageSize: 100 }).items.map((c) => ({ id: c.id, sku: c.sku, name: c.name, description: c.description, unit: c.unit, priceCents: priceFor(row.price_table_id, c.id) }));
  const tableName = row.price_table_id ? (listPriceTables().find((t) => t.id === row.price_table_id)?.name ?? "Padrão") : "Padrão";
  return (
    <>
      <div className="page-head"><div><p className="eyebrow"><Link href={`/painel/propostas/${id}`}>{row.number}</Link></p><h1>Editar proposta</h1><p>{row.title}</p></div></div>
      <ProposalEditor proposalId={id} initial={content} catalog={catalog} tableName={tableName} locked={locked} version={row.current_version} aiAvailable={aiAvailable()} />
    </>
  );
}
