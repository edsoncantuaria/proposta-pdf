import Link from "next/link";
import { Plus } from "lucide-react";
import { ProposalsList } from "@/components/ProposalsList";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { listProposals } from "@/lib/service/proposals";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).proposalsTitle };
}

export default async function Proposals() {
  const s = await requireSession();
  const t = tr(s.locale);
  const items = listProposals(getDb(), s.workspaceId);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <h1>{t.proposalsTitle}</h1>
        <Link href="/propostas/nova" className="btn btn-primary"><Plus aria-hidden="true" />{t.newProposal}</Link>
      </div>
      <ProposalsList items={items} locale={s.locale} />
    </div>
  );
}
