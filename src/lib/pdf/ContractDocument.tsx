import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { dateFmt, tr } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { formatTaxId } from "@/lib/br";
import { buildContract } from "@/lib/contract";
import type { DocProps } from "./ProposalDocument";

const ink = "#1A1A1A";
const muted = "#5B5B5B";
const line = "#D6D6D6";

const s = StyleSheet.create({
  page: { fontFamily: "Hanken Grotesk", fontSize: 10.5, color: ink, paddingTop: 56, paddingBottom: 64, paddingHorizontal: 60 },
  title: { fontSize: 20, fontWeight: 800, letterSpacing: -0.4, marginBottom: 10 },
  intro: { color: muted, marginBottom: 14, lineHeight: 1.2 },
  body: { lineHeight: 1.2 },
  party: { borderTopWidth: 1, borderTopColor: line, paddingVertical: 7 },
  mono: { fontSize: 8.5, color: muted },
  h2: { fontSize: 12.5, fontWeight: 800, marginTop: 16, marginBottom: 5 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  foot: { position: "absolute", left: 60, right: 60, bottom: 30, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: muted, borderTopWidth: 1, borderTopColor: line, paddingTop: 6 },
  sig: { flexGrow: 1, flexBasis: 0, borderWidth: 1, borderColor: line, borderRadius: 6, padding: 10 },
});

/** Contrato de prestação de serviços gerado da proposta aceita (mesmas fontes e assinaturas da proposta). */
export function ContractDocument(p: DocProps) {
  const L = p.data.lang;
  const x = tx(L);
  const m = buildContract(p);
  const sigFor = (role: "issuer" | "client") => p.signatures?.find((g) => g.role === role);
  const anySig = p.signatures?.[0];

  return (
    <Document title={`${m.title} · ${p.data.title}`} author={p.issuerName} language={L} subject={tr(L).pdf_proposal}>
      <Page size="A4" style={s.page}>
        <View style={s.foot} fixed>
          <Text>{m.title} · {p.issuerName} · #{p.number}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
        </View>
        <View>
        <Text style={s.title}>{m.title}</Text>
        <Text style={s.intro}>{m.intro}</Text>

        {m.parties.map((party) => (
          <View key={party.role} style={s.party} wrap={false}>
            <Text style={s.mono}>{party.role.toUpperCase()}</Text>
            <Text style={{ fontWeight: 700 }}>{party.name}</Text>
            {party.document ? <Text style={s.mono}>{party.document}</Text> : null}
            {party.address ? <Text style={s.mono}>{party.address}</Text> : null}
          </View>
        ))}

        {m.clauses.map((cl, i) => (
          <View key={i}>
            <Text style={s.h2} minPresenceAhead={100}>{i + 1}. {cl.title}</Text>
            {cl.rows.map((r, k) => (
              <View key={k} style={s.row} wrap={false}><Text>{r.label}</Text><Text style={{ fontWeight: 700 }}>{r.value}</Text></View>
            ))}
            {cl.paragraphs.map((t, k) => <Text key={k} style={[s.body, { marginBottom: 3 }]}>{t}</Text>)}
            {cl.bullets.map((t, k) => (
              <View key={k} style={s.bullet} wrap={false}><Text style={{ width: 12 }}>•</Text><Text style={[s.body, { flex: 1 }]}>{t}</Text></View>
            ))}
          </View>
        ))}

        <View wrap={false} style={{ marginTop: 18 }}>
          <Text style={s.h2}>{x.pdf_signatures}</Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {(["issuer", "client"] as const).map((role) => {
              const g = sigFor(role);
              const party = m.parties[role === "issuer" ? 0 : 1];
              return (
                <View key={role} style={s.sig}>
                  <Text style={s.mono}>{party.role.toUpperCase()}</Text>
                  <Text style={{ fontWeight: 700 }}>{g?.name ?? party.name}</Text>
                  {g ? <Text style={s.mono}>{formatTaxId(g.document)}</Text> : party.document ? <Text style={s.mono}>{party.document}</Text> : null}
                  {g ? (
                    <View style={{ marginTop: 5 }}>
                      <Text style={s.mono}>{x.pdf_signedAt} {dateFmt(L, g.signedAt, true)}</Text>
                      <Text style={s.mono}>{x.pdf_code}: {g.code}</Text>
                    </View>
                  ) : <Text style={[s.mono, { marginTop: 5 }]}>{x.pdf_pending}</Text>}
                </View>
              );
            })}
          </View>
          {anySig ? (
            <View style={{ marginTop: 8 }}>
              <Text style={s.mono}>{x.pdf_hash}: {anySig.docHash}</Text>
              {p.verifyBase ? <Text style={s.mono}>{x.pdf_verify} {p.verifyBase}/verificar/{(sigFor("client") ?? anySig).code}</Text> : null}
            </View>
          ) : null}
        </View>

        <Text style={[s.mono, { marginTop: 10 }]}>{m.closing}</Text>
        </View>
      </Page>
    </Document>
  );
}
