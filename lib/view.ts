import { docStrings, type DocStrings, type Locale } from "./i18n";
import type { PaletteName } from "./pdf/tokens";
import { addDays, computeTotals, effectiveItems, formatDate, formatMoney, toCents, type Proposal } from "./proposal";

export interface MetaColumn {
  label: string;
  lines: string[];
}

export interface ViewRow {
  description: string;
  details: string;
  quantity: string;
  unit: string;
  subtotal: string;
}

/** Tudo que o documento exibe, já formatado. PDF e preview leem daqui, então não divergem em texto. */
export interface ProposalView {
  s: DocStrings;
  palette: PaletteName;
  brand: string;
  numberLabel: string;
  title: string;
  cover: { forLabel: string; client: string; dates: string[] };
  meta: MetaColumn[];
  intro: string;
  rows: ViewRow[];
  total: { label: string; value: string };
  down: { label: string; value: string } | null;
  balance: { label: string; value: string } | null;
  deadline: string;
  terms: string[];
  closing: string;
  footerLabel: string;
}

export function buildView(p: Proposal, locale: Locale): ProposalView {
  const s = docStrings(locale);
  // Opcionais ficam listados, mas fora do total (a menos que já tenham sido escolhidos e o flag removido).
  const t = computeTotals(effectiveItems(p.items, null), p.downPaymentPercent);
  const money = (cents: number) => formatMoney(cents, p.currency, locale);
  const down = p.downPaymentPercent > 0;

  const issuerLines = [p.issuer.name, p.issuer.email, p.issuer.phone, p.issuer.taxId].filter(Boolean);
  const clientLines = [p.client.name, p.client.contact, p.client.email].filter(Boolean);

  return {
    s,
    palette: p.palette,
    brand: p.issuer.name,
    numberLabel: `${s.proposal} ${s.number} ${p.number}`,
    title: p.title,
    cover: {
      forLabel: s.forClient,
      client: p.client.name,
      dates: [
        `${s.issuedOn} ${formatDate(p.issuedOn, locale)}`,
        `${s.validUntil} ${formatDate(addDays(p.issuedOn, p.validDays), locale)}`,
      ],
    },
    meta: [
      { label: s.from, lines: issuerLines },
      { label: s.to, lines: clientLines },
      {
        label: s.dates,
        lines: [
          `${s.issuedOn} ${formatDate(p.issuedOn, locale)}`,
          `${s.validUntil} ${formatDate(addDays(p.issuedOn, p.validDays), locale)}`,
        ],
      },
    ],
    intro: p.intro,
    rows: p.items.map((item) => ({
      description: item.description,
      details: item.optional ? [item.details, s.optionalTag].filter(Boolean).join(" · ") : item.details,
      quantity: String(item.quantity),
      unit: money(toCents(item.unitPrice)),
      subtotal: money(toCents(item.unitPrice) * item.quantity),
    })),
    total: { label: s.total, value: money(t.totalCents) },
    down: down ? { label: `${s.downPayment} ${p.downPaymentPercent}%`, value: money(t.downPaymentCents) } : null,
    balance: down ? { label: s.balance, value: money(t.balanceCents) } : null,
    deadline: p.deadline,
    terms: p.terms,
    closing: `${s.closing} ${p.issuer.email}.`,
    footerLabel: `${p.issuer.name} · ${p.number}`,
  };
}
