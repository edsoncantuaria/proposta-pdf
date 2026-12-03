import { getAcceptance, type Acceptance } from "./public";
import { loadVersion, getRow, type ProposalRow } from "./proposals";
import type { User } from "./auth";
import { renderProposal } from "@/lib/render-proposal";
import { effectiveItems, type Proposal } from "@/lib/proposal";
import { docStrings } from "@/lib/i18n";

/** Conteúdo como o cliente aceitou: só os opcionais escolhidos, marcados, e a linha do termo de aceite. */
export function acceptedContent(content: Proposal, a: Acceptance): Proposal {
  const selected = new Set(JSON.parse(a.selected_ids) as string[]);
  const tag = docStrings("pt").acceptedTag;
  const items = effectiveItems(content.items, selected).map((i) => (i.optional ? { ...i, optional: false, details: [i.details, tag].filter(Boolean).join(" · ") } : i));
  const stamp = `Aceite eletrônico de ${a.signer_name} em ${a.created_at.slice(0, 19).replace("T", " ")} UTC, IP ${a.ip_trunc}. SHA-256: ${a.doc_hash}`;
  return { ...content, items, terms: [...content.terms.slice(0, 11), stamp] };
}

export async function renderRowPdf(row: ProposalRow, version: number) {
  const content = loadVersion(row.id, version);
  const a = getAcceptance(row.id);
  const final = a && a.decision === "aceita" && a.version === version ? acceptedContent(content, a) : content;
  return renderProposal(final, "pt");
}

export const renderProposalPdf = (u: User, id: number, version?: number) => {
  const row = getRow(u, id);
  return renderRowPdf(row, version ?? row.current_version);
};
