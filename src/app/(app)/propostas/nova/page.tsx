import { AiDraft } from "@/components/AiDraft";
import { aiEnabled } from "@/lib/service/ai";
import { NewProposalForm } from "@/components/NewProposalForm";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { listClients, listTemplates } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).newTitle };
}

export default async function NewProposal({ searchParams }: { searchParams: Promise<{ modelo?: string }> }) {
  const s = await requireSession();
  const t = tr(s.locale);
  const db = getDb();
  const { modelo } = await searchParams;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <h1>{t.newTitle}</h1>
      {aiEnabled() && <AiDraft locale={s.locale} clients={listClients(db, s.workspaceId).map(({ id, name }) => ({ id, name }))} />}
      <NewProposalForm locale={s.locale} initialTemplate={modelo} templates={listTemplates(db, s.workspaceId).map(({ id, name }) => ({ id, name }))} clients={listClients(db, s.workspaceId).map(({ id, name }) => ({ id, name }))} />
    </div>
  );
}
