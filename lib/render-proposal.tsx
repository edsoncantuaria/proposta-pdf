import { renderPdfBuffer } from "./pdf";
import { INTL_TAG, type Locale } from "./i18n";
import { planProposal } from "./plan";
import { ProposalDocument } from "./proposal-pdf";
import type { Proposal } from "./proposal";
import { buildView } from "./view";

export interface RenderedProposal {
  pdf: Buffer;
  /** Total de folhas, capa incluída. */
  pages: number;
  fileName: string;
}

/** Proposta validada → PDF A4. Único ponto de entrada de servidor para gerar o documento. */
export async function renderProposal(proposal: Proposal, locale: Locale): Promise<RenderedProposal> {
  const view = buildView(proposal, locale);
  const plan = planProposal(view);
  const title = `${view.numberLabel} - ${proposal.title}`;
  const pdf = await renderPdfBuffer(<ProposalDocument view={view} plan={plan} title={title} lang={INTL_TAG[locale]} />);
  const slug = proposal.number.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "proposta";
  return { pdf, pages: plan.pages.length + 1, fileName: `proposta-${slug}.pdf` };
}
