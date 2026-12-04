import { ProposalEditor } from "@/components/ProposalEditor";
import { getDb } from "@/lib/db";
import { requireSession, serverBase } from "@/lib/http";
import { getProfile, listCatalog, listClients } from "@/lib/service/library";
import { listSignatures } from "@/lib/service/signatures";
import { totpEnabled } from "@/lib/service/totp";
import { getExternalSignature } from "@/lib/service/external";
import { listChargesForProposal } from "@/lib/service/charges";
import { listAttachments } from "@/lib/service/attachments";
import { providerConfigured } from "@/lib/boleto-provider";
import { AppError } from "@/lib/service/errors";
import { getProposal, latestVersionDiff, listComments, listEvents } from "@/lib/service/proposals";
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
      clients={listClients(db, s.workspaceId).map(({ id, name, company, email, document }) => ({ id, name, company, email, document }))}
      catalog={listCatalog(db, s.workspaceId)}
      locale={s.locale}
      issuer={{ name: s.workspaceName, email: s.issuerEmail }}
      profile={getProfile(db, s.workspaceId)}
      base={await serverBase()}
      signatures={listSignatures(db, proposal.latest.id)}
      totp={totpEnabled(db, s.userId)}
      external={getExternalSignature(db, proposal.latest.id)}
      charges={listChargesForProposal(db, s.workspaceId, id)}
      attachments={listAttachments(db, s.workspaceId, id)}
      providerReady={providerConfigured()}
      versionDiff={latestVersionDiff(db, s.workspaceId, id)}
    />
  );
}
