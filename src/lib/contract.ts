import { dateFmt } from "./i18n";
import { tx } from "./i18n-extra";
import { formatTaxId } from "./br";
import { calculateData, formatMoney } from "./money";
import type { DocProps } from "./pdf/ProposalDocument";
import type { Locale } from "./types";

export type ContractClause = { title: string; paragraphs: string[]; bullets: string[]; rows: { label: string; value: string }[] };
export type ContractModel = {
  title: string;
  intro: string;
  parties: { role: string; name: string; document: string; address: string }[];
  clauses: ContractClause[];
  closing: string;
};

const dict = {
  "pt-BR": {
    title: "Contrato de prestação de serviços",
    contractor: "Contratada", contracting: "Contratante",
    intro: (n: number, v: number, title: string, date: string) => `Este contrato formaliza a proposta nº ${n} (versão ${v}), “${title}”, aceita eletronicamente em ${date}, e passa a reger a prestação de serviços entre as partes abaixo.`,
    object: "Objeto", outOfScope: "Fora do escopo", duties: "Responsabilidades do contratante", schedule: "Prazo e etapas",
    price: "Preço e forma de pagamento", total: "Valor total", entry: "Entrada", installments: (n: number) => `${n} parcelas`,
    taxIncluded: "Impostos incluídos no valor total.", taxAdded: "Impostos acrescidos ao valor dos serviços, já considerados no total.",
    general: "Condições gerais", esign: "Assinatura eletrônica",
    closing: "Contrato gerado a partir da proposta aceita; não substitui a orientação de um advogado. As partes devem revisar o texto antes de assinar.",
  },
  en: {
    title: "Services agreement",
    contractor: "Contractor", contracting: "Client",
    intro: (n: number, v: number, title: string, date: string) => `This agreement formalizes proposal no. ${n} (version ${v}), “${title}”, accepted electronically on ${date}, and governs the provision of services between the parties below.`,
    object: "Scope of services", outOfScope: "Out of scope", duties: "Client responsibilities", schedule: "Schedule and phases",
    price: "Price and payment", total: "Total amount", entry: "Down payment", installments: (n: number) => `${n} installments`,
    taxIncluded: "Taxes included in the total amount.", taxAdded: "Taxes added to the service fees and already included in the total.",
    general: "General terms", esign: "Electronic signature",
    closing: "Agreement generated from the accepted proposal; it does not replace legal advice. The parties should review the text before signing.",
  },
} as const;

const lines = (text: string): string[] => text.split("\n").map((l) => l.trim()).filter(Boolean);
const blank = (): Omit<ContractClause, "title"> => ({ paragraphs: [], bullets: [], rows: [] });

/** Monta o contrato a partir da proposta aceita: só reorganiza o que as partes já aceitaram, sem inventar condições. */
export function buildContract(p: DocProps): ContractModel {
  const L: Locale = p.data.lang;
  const d = dict[L];
  const money = (c: number) => formatMoney(c, L, p.data.currency ?? "BRL");
  const calc = calculateData(p.data);
  const snapI = p.data.snapshot?.issuer;
  const prof = p.issuerProfile;
  const accepted = p.signatures?.find((g) => g.role === "client")?.signedAt ?? p.signatures?.[0]?.signedAt ?? null;
  const taxId = (raw: string) => (raw ? formatTaxId(raw) : "");

  const clauses: ContractClause[] = [];
  const add = (title: string, body: Partial<Omit<ContractClause, "title">>) => clauses.push({ title, ...blank(), ...body });

  add(d.object, { paragraphs: lines(p.data.scope), bullets: lines(p.data.deliverables) });
  if (lines(p.data.outOfScope).length) add(d.outOfScope, { bullets: lines(p.data.outOfScope) });
  if (lines(p.data.assumptions).length) add(d.duties, { bullets: lines(p.data.assumptions) });
  if (p.data.phases.length) {
    add(d.schedule, { bullets: p.data.phases.map((ph) => [ph.name, ph.duration && `(${ph.duration})`, ph.description && `— ${ph.description}`].filter(Boolean).join(" ")) });
  }

  const rows: { label: string; value: string }[] = [{ label: d.total, value: money(calc.totalCents) }];
  if (calc.entryCents > 0) rows.push({ label: d.entry, value: money(calc.entryCents) });
  if (calc.installments.length > 1) rows.push({ label: d.installments(calc.installments.length), value: calc.installments.map(money).join(" · ") });
  const payParagraphs = [...lines(p.data.paymentNote)];
  if (p.data.tax.bp > 0) payParagraphs.push(p.data.tax.mode === "included" ? d.taxIncluded : d.taxAdded);
  add(d.price, { rows, paragraphs: payParagraphs });

  for (const cl of p.data.clauses) add(cl.title, { paragraphs: lines(cl.body) });
  if (lines(p.data.terms).length) add(d.general, { paragraphs: lines(p.data.terms) });
  add(d.esign, { paragraphs: [tx(L).pdf_esignText] });

  return {
    title: d.title,
    intro: d.intro(p.number, p.version, p.data.title, accepted ? dateFmt(L, accepted, true) : "—"),
    parties: [
      {
        role: d.contractor,
        name: snapI?.legalName || prof?.legalName || p.issuerName,
        document: taxId(snapI?.document || prof?.document || ""),
        address: snapI?.address ?? prof?.address ?? "",
      },
      {
        role: d.contracting,
        name: [p.clientName, p.clientCompany].filter(Boolean).join(" · "),
        document: taxId(p.data.snapshot?.client.document || p.clientDocument || ""),
        address: "",
      },
    ],
    clauses,
    closing: d.closing,
  };
}
