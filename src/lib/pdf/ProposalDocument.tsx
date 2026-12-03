import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { calculate, formatMoney, formatQty } from "@/lib/money";
import { dateFmt, tr } from "@/lib/i18n";
import type { StoredData } from "@/lib/types";
import { palettes } from "./tokens";

export type DocProps = {
  data: StoredData;
  number: number;
  version: number;
  clientName: string;
  clientCompany?: string;
  issuerName: string;
  issuerEmail?: string;
  expiresAt?: string | null;
  link?: string | null;
  acceptance?: { name: string; at: string; hash: string } | null;
  /** Prévia de rascunho: sem data de validade real. */
  draft?: boolean;
};

let registered = false;
/** Registra Hanken Grotesk (TTF/WOFF estático; o react-pdf não lê variável nem WOFF2). */
export function registerFonts(base: string): void {
  if (registered) return;
  registered = true;
  Font.register({
    family: "Hanken Grotesk",
    fonts: [400, 600, 700, 800].map((w) => ({ src: `${base}/hanken-grotesk-latin-${w}-normal.woff`, fontWeight: w as 400 | 600 | 700 | 800 })),
  });
  Font.registerHyphenationCallback((w) => [w]); // não quebra palavra no meio
}

export function ProposalDocument(p: DocProps) {
  const L = p.data.lang;
  const t = tr(L);
  const c = palettes[p.data.palette];
  const calc = calculate({ items: p.data.items, discount: p.data.discount, tax: p.data.tax, installments: p.data.installments, entry: p.data.entry });
  const money = (v: number) => formatMoney(v, L);
  const validity = p.draft || !p.expiresAt ? `${p.data.validityDays} ${L === "en" ? "days" : "dias"}` : dateFmt(L, p.expiresAt);

  const s = StyleSheet.create({
    page: { backgroundColor: c.page, color: c.ink, fontFamily: "Hanken Grotesk", fontSize: 10, paddingTop: 54, paddingBottom: 64, paddingHorizontal: 54 },
    cover: { backgroundColor: c.cover, color: c.coverInk, fontFamily: "Hanken Grotesk", padding: 54, justifyContent: "space-between" },
    brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    brand: { fontSize: 11, fontWeight: 700 },
    badge: { width: 22, height: 22, borderRadius: 6, backgroundColor: c.accent },
    kind: { fontSize: 10, opacity: 0.7 },
    title: { fontSize: 40, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1 },
    forLine: { fontSize: 15, marginTop: 14, opacity: 0.8 },
    facts: { flexDirection: "row", borderTopWidth: 1, borderTopColor: p.data.palette === "tinta" ? "#3A3426" : c.line, paddingTop: 16 },
    fact: { flexGrow: 1, flexBasis: 0 },
    factLabel: { fontSize: 9, opacity: 0.65, marginBottom: 2 },
    factValue: { fontSize: 16, fontWeight: 700 },
    factAccent: { fontSize: 16, fontWeight: 800, color: p.data.palette === "tinta" ? c.accent : c.ink },
    h2: { fontSize: 15, fontWeight: 800, letterSpacing: -0.3, marginTop: 22, marginBottom: 8 },
    body: { fontSize: 10.5, lineHeight: 1.45 },
    thead: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: c.ink, paddingBottom: 5, fontSize: 9, fontWeight: 700, color: c.muted },
    row: { flexDirection: "row", paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: c.line },
    colName: { flexGrow: 1, flexBasis: 0, paddingRight: 8 },
    colQty: { width: 44, textAlign: "right" },
    colUnit: { width: 76, textAlign: "right" },
    colAmt: { width: 82, textAlign: "right" },
    desc: { fontSize: 9, color: c.muted, marginTop: 1, lineHeight: 1.35 },
    totals: { marginTop: 12, alignSelf: "flex-end", width: 230 },
    tline: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
    tbig: { flexDirection: "row", justifyContent: "space-between", marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: c.ink, fontSize: 14, fontWeight: 800 },
    foot: { position: "absolute", left: 54, right: 54, bottom: 30, flexDirection: "row", justifyContent: "space-between", fontSize: 8.5, color: c.muted, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 },
    box: { borderWidth: 1, borderColor: c.line, borderRadius: 8, padding: 12, marginTop: 6 },
    mono: { fontSize: 8, color: c.muted },
  });

  const footer = (
    <View fixed style={s.foot}>
      <Text>{p.issuerName}{p.issuerEmail ? ` · ${p.issuerEmail}` : ""}</Text>
      <Text>{`${t.pdf_number} ${p.number} · ${t.pdf_version} ${p.version}`}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );

  const paragraphs = (text: string) => text.split(/\n{2,}/).filter(Boolean).map((para, i) => <Text key={i} style={[s.body, { marginBottom: 6 }]}>{para}</Text>);

  return (
    <Document title={`${p.data.title} · ${p.issuerName}`} author={p.issuerName} language={L} subject={t.pdf_proposal}>
      <Page size="A4" style={s.cover}>
        <View style={s.brandRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={s.badge} />
            <Text style={s.brand}>{p.issuerName}</Text>
          </View>
          <Text style={s.kind}>{t.pdf_proposal} · {p.number}</Text>
        </View>
        <View>
          <Text style={s.title}>{p.data.title}</Text>
          <Text style={s.forLine}>{t.pdf_for} {p.clientName}{p.clientCompany ? ` · ${p.clientCompany}` : ""}</Text>
        </View>
        <View style={s.facts}>
          <View style={s.fact}><Text style={s.factLabel}>{t.pdf_total}</Text><Text style={s.factAccent}>{money(calc.totalCents)}</Text></View>
          <View style={s.fact}><Text style={s.factLabel}>{t.pdf_valid}</Text><Text style={s.factValue}>{validity}</Text></View>
          <View style={s.fact}><Text style={s.factLabel}>{t.pdf_number}</Text><Text style={s.factValue}>{p.number} · {t.pdf_version} {p.version}</Text></View>
        </View>
      </Page>

      <Page size="A4" style={s.page} wrap>
        {footer}
        {p.data.scope.trim() ? (<View><Text style={[s.h2, { marginTop: 0 }]}>{t.pdf_scope}</Text>{paragraphs(p.data.scope)}</View>) : null}

        <Text style={[s.h2, p.data.scope.trim() ? {} : { marginTop: 0 }]} minPresenceAhead={80}>{t.pdf_items}</Text>
        <View style={s.thead} fixed>
          <Text style={s.colName}>{t.pdf_item}</Text><Text style={s.colQty}>{t.pdf_qty}</Text><Text style={s.colUnit}>{t.pdf_unit}</Text><Text style={s.colAmt}>{t.pdf_amount}</Text>
        </View>
        {p.data.items.map((it, i) => (
          <View key={i} style={s.row} wrap={false}>
            <View style={s.colName}>
              <Text style={{ fontWeight: 600 }}>{it.name}</Text>
              {it.description ? <Text style={s.desc}>{it.description}</Text> : null}
            </View>
            <Text style={s.colQty}>{formatQty(it.qtyH)}{it.unit ? ` ${it.unit}` : ""}</Text>
            <Text style={s.colUnit}>{money(it.priceCents)}</Text>
            <Text style={s.colAmt}>{money(calc.lines[i].totalCents)}</Text>
          </View>
        ))}

        <View style={s.totals} wrap={false}>
          <View style={s.tline}><Text>{t.pdf_subtotal}</Text><Text>{money(calc.subtotalCents)}</Text></View>
          {calc.discountCents > 0 ? (
            <View style={s.tline}><Text>{t.pdf_discount}{p.data.discount.type === "pct" ? ` (${(p.data.discount.bp / 100).toString().replace(".", L === "en" ? "." : ",")}%)` : ""}</Text><Text>− {money(calc.discountCents)}</Text></View>
          ) : null}
          {calc.taxCents > 0 ? (
            <View style={s.tline}><Text>{p.data.tax.mode === "added" ? t.pdf_tax : t.pdf_taxIncl} ({(p.data.tax.bp / 100).toString().replace(".", L === "en" ? "." : ",")}%)</Text><Text>{p.data.tax.mode === "added" ? "+ " : ""}{money(calc.taxCents)}</Text></View>
          ) : null}
          <View style={s.tbig}><Text>{t.pdf_totalLine}</Text><Text>{money(calc.totalCents)}</Text></View>
        </View>

        {(p.data.installments > 1 || calc.entryCents > 0) ? (
          <View wrap={false}>
            <Text style={s.h2}>{t.pdf_payment}</Text>
            {calc.entryCents > 0 ? <View style={s.tline}><Text>{t.pdf_entry}</Text><Text>{money(calc.entryCents)}</Text></View> : null}
            {calc.installments.map((v, i) => (
              <View key={i} style={s.tline}><Text>{i + 1}/{calc.installments.length}</Text><Text>{money(v)}</Text></View>
            ))}
          </View>
        ) : null}

        {p.data.terms.trim() ? (<View><Text style={s.h2} minPresenceAhead={60}>{t.pdf_terms}</Text>{paragraphs(p.data.terms)}</View>) : null}

        <View wrap={false}>
          <Text style={s.h2}>{t.pdf_accept}</Text>
          <View style={s.box}>
            {p.acceptance ? (
              <View>
                <Text style={{ fontWeight: 700 }}>{t.pdf_acceptedBy} {p.acceptance.name} {t.pdf_on} {dateFmt(L, p.acceptance.at, true)}</Text>
                <Text style={s.mono}>{t.pdf_doc}: {p.acceptance.hash}</Text>
              </View>
            ) : (
              <View>
                <Text>{t.pdf_acceptHow}</Text>
                {p.link ? <Text style={[s.mono, { marginTop: 4 }]}>{p.link}</Text> : null}
              </View>
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}
