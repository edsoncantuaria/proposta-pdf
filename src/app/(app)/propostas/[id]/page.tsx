import { ProposalEditor } from "@/components/ProposalEditor";
import { getDb } from "@/lib/db";
import { requireSession, serverBase } from "@/lib/http";
import { listCatalog, listClients } from "@/lib/service/library";
import { AppError } from "@/lib/service/errors";
import { getAcceptance, getProposal, listComments, listEvents } from "@/lib/service/proposals";
import { notFound } from "next/navigation";

export const metadata = { title: "Proposta" };

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;
  const db = getDb();
  let proposal;
  try { proposal = getProposal(db, s.workspaceId, id); } catch (e) { if (e instanceof AppError && e.status === 404) notFound(); throw e; }
  return (
    <ProposalEditor
      key={`${proposal.id}:${proposal.latest.id}:${proposal.latest.status}`}
      proposal={proposal}
      events={listEvents(db, s.workspaceId, id)}
      comments={listComments(db, s.workspaceId, id)}
      clients={listClients(db, s.workspaceId).map(({ id, name, company, email }) => ({ id, name, company, email }))}
      catalog={listCatalog(db, s.workspaceId)}
      locale={s.locale}
      issuer={{ name: s.workspaceName, email: s.issuerEmail }}
      base={await serverBase()}
      acceptance={getAcceptance(db, proposal.latest.id)}
    />
  );
}
