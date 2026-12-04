import { ProposalEditor } from "@/components/ProposalEditor";
import { getDb } from "@/lib/db";
import { requireSession, serverBase } from "@/lib/http";
import { getProfile, getTemplate, listCatalog } from "@/lib/service/library";
import type { ProposalView } from "@/lib/service/proposals";
import { tu } from "@/lib/i18n-ui";

export async function generateMetadata() {
  return { title: tu((await requireSession()).locale).templateEdit };
}

export default async function EditTemplate({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;
  const db = getDb();
  const tpl = getTemplate(db, s.workspaceId, id);
  // o editor trabalha sobre uma "proposta"; aqui ela é só o contêiner do modelo (nada disso vai ao banco de propostas)
  const proposal: ProposalView = {
    id: tpl.id, number: 0, createdAt: tpl.createdAt, client: null,
    versions: [],
    latest: { id: tpl.id, version: 1, status: "rascunho", data: tpl.data, totalCents: 0, selectedOptionals: [], token: null, docHash: null, declineReason: null, createdAt: tpl.createdAt, updatedAt: tpl.createdAt, sentAt: null, expiresAt: null, viewedAt: null, respondedAt: null },
    viewCount: 0, lastViewedAt: null,
  };
  return (
    <ProposalEditor
      proposal={proposal} events={[]} comments={[]} clients={[]} catalog={listCatalog(db, s.workspaceId)} locale={s.locale}
      issuer={{ name: s.workspaceName, email: s.issuerEmail }} profile={getProfile(db, s.workspaceId)} base={await serverBase()} signatures={[]}
      template={{ id: tpl.id, name: tpl.name }}
    />
  );
}
