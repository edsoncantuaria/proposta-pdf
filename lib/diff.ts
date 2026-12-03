import { computeTotals, effectiveItems, type Proposal, type ProposalItem } from "./proposal";

export interface DiffPart {
  type: "same" | "add" | "del";
  text: string;
}

/** Diff por palavras (LCS). Textos têm limite de tamanho no schema, então O(n·m) é barato. */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = before.split(/(\s+)/).filter(Boolean);
  const b = after.split(/(\s+)/).filter(Boolean);
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]!);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) push("del", a[i++]!);
    else push("add", b[j++]!);
  }
  while (i < a.length) push("del", a[i++]!);
  while (j < b.length) push("add", b[j++]!);
  return out;
}

export interface FieldChange {
  field: string;
  label: string;
  before: string;
  after: string;
  parts: DiffPart[];
}
export interface ItemChange {
  id: string;
  kind: "added" | "removed" | "changed";
  name: string;
  changes: { field: string; label: string; before: string; after: string }[];
}
export interface VersionDiff {
  identical: boolean;
  fields: FieldChange[];
  items: ItemChange[];
  terms: { added: string[]; removed: string[] };
  total: { before: number; after: number; delta: number };
}

const FIELDS: { field: string; label: string; read: (p: Proposal) => string }[] = [
  { field: "title", label: "Título", read: (p) => p.title },
  { field: "client", label: "Cliente", read: (p) => [p.client.name, p.client.contact, p.client.email].filter(Boolean).join(" · ") },
  { field: "intro", label: "Apresentação", read: (p) => p.intro },
  { field: "deadline", label: "Prazo", read: (p) => p.deadline },
  { field: "downPaymentPercent", label: "Entrada (%)", read: (p) => String(p.downPaymentPercent) },
  { field: "validDays", label: "Validade (dias)", read: (p) => String(p.validDays) },
  { field: "issuedOn", label: "Emissão", read: (p) => p.issuedOn },
  { field: "currency", label: "Moeda", read: (p) => p.currency },
];

const ITEM_FIELDS: { field: keyof ProposalItem; label: string; read: (i: ProposalItem) => string }[] = [
  { field: "description", label: "Descrição", read: (i) => i.description },
  { field: "details", label: "Detalhe", read: (i) => i.details },
  { field: "quantity", label: "Quantidade", read: (i) => String(i.quantity) },
  { field: "unitPrice", label: "Preço unitário", read: (i) => i.unitPrice.toFixed(2) },
  { field: "optional", label: "Opcional", read: (i) => (i.optional ? "sim" : "não") },
];

const key = (i: ProposalItem, idx: number) => i.id ?? `#${idx}`;

export function diffProposals(a: Proposal, b: Proposal): VersionDiff {
  const fields: FieldChange[] = [];
  for (const f of FIELDS) {
    const before = f.read(a);
    const after = f.read(b);
    if (before !== after) fields.push({ field: f.field, label: f.label, before, after, parts: wordDiff(before, after) });
  }

  const mapA = new Map(a.items.map((i, n) => [key(i, n), i]));
  const mapB = new Map(b.items.map((i, n) => [key(i, n), i]));
  const items: ItemChange[] = [];
  for (const [id, item] of mapB) {
    const old = mapA.get(id);
    if (!old) {
      items.push({ id, kind: "added", name: item.description, changes: [] });
      continue;
    }
    const changes = ITEM_FIELDS.flatMap((f) => (f.read(old) !== f.read(item) ? [{ field: f.field, label: f.label, before: f.read(old), after: f.read(item) }] : []));
    if (changes.length) items.push({ id, kind: "changed", name: item.description, changes });
  }
  for (const [id, item] of mapA) if (!mapB.has(id)) items.push({ id, kind: "removed", name: item.description, changes: [] });

  const termsA = new Set(a.terms);
  const termsB = new Set(b.terms);
  const terms = { added: b.terms.filter((t) => !termsA.has(t)), removed: a.terms.filter((t) => !termsB.has(t)) };

  const before = computeTotals(effectiveItems(a.items, null), a.downPaymentPercent).totalCents;
  const after = computeTotals(effectiveItems(b.items, null), b.downPaymentPercent).totalCents;
  const identical = !fields.length && !items.length && !terms.added.length && !terms.removed.length;
  return { identical, fields, items, terms, total: { before, after, delta: after - before } };
}
