import { Document, Page, Text, View } from "@react-pdf/renderer";
import { CONTENT_WIDTH_MM, COVER, FONT, GRID, PAGE, PALETTES, type Palette } from "./pdf/tokens";
import {
  DESC_MM, L, META_COL_MM, QTY_MM, SUB_MM, TOTALS_WIDTH_MM, UNIT_MM, coverTitlePt,
  type PlanBlock, type ProposalPlan,
} from "./plan";
import type { ProposalView } from "./view";

const mm = (n: number) => `${n}mm`;

interface Ctx {
  v: ProposalView;
  c: Palette;
}

const label = (color: string) =>
  ({ fontFamily: FONT.body, fontWeight: 600, fontSize: L.labelPt, color, textTransform: "uppercase", letterSpacing: 0.9 }) as const;

const sectionTitle = { fontFamily: FONT.display, fontWeight: 700, fontSize: L.sectionPt } as const;

function Cover({ v }: { v: ProposalView }) {
  const k = COVER;
  return (
    <Page
      size="A4"
      style={{
        backgroundColor: k.bg,
        color: k.text,
        fontFamily: FONT.body,
        paddingTop: mm(PAGE.marginTopMm),
        paddingBottom: mm(PAGE.marginBottomMm),
        paddingLeft: mm(PAGE.marginXMm),
        paddingRight: mm(PAGE.marginXMm),
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 10.5, fontWeight: 600 }}>{v.brand}</Text>
        <Text style={label(k.muted)}>{v.numberLabel}</Text>
      </View>
      <View style={{ marginTop: mm(5), height: 1.5, backgroundColor: k.copper }} />
      <View style={{ flexGrow: 1 }} />
      <Text style={{ ...label(k.muted), marginBottom: mm(6) }}>{v.s.proposal}</Text>
      <Text style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: coverTitlePt(v.title), lineHeight: 1.08, letterSpacing: -0.5 }}>
        {v.title}
      </Text>
      <View style={{ marginTop: mm(10), width: mm(28), height: 1.5, backgroundColor: k.copper }} />
      <Text style={{ ...label(k.muted), marginTop: mm(10), marginBottom: mm(2) }}>{v.cover.forLabel}</Text>
      <Text style={{ fontFamily: FONT.display, fontWeight: 600, fontSize: 20, lineHeight: 1.2 }}>{v.cover.client}</Text>
      <View style={{ marginTop: mm(40), borderTopWidth: 0.75, borderTopColor: k.copper, paddingTop: mm(3), flexDirection: "row", justifyContent: "space-between" }}>
        {v.cover.dates.map((d) => (
          <Text key={d} style={{ fontSize: L.smallPt, color: k.muted }}>
            {d}
          </Text>
        ))}
      </View>
    </Page>
  );
}

function Block({ block, v, c }: Ctx & { block: PlanBlock }) {
  const num = { fontFamily: FONT.body, fontWeight: 500, fontSize: L.numPt, lineHeight: L.bodyLh, textAlign: "right" } as const;
  switch (block.kind) {
    case "head":
      return (
        <View>
          <View style={{ height: 0.75, backgroundColor: c.copper, marginBottom: mm(L.headRuleMm - 0.3) }} />
          <View style={{ flexDirection: "row", marginBottom: mm(L.gapMm) }}>
            {v.meta.map((col, i) => (
              <View key={col.label} style={{ width: mm(META_COL_MM), marginRight: mm(i < L.metaCols - 1 ? GRID.gutterMm : 0) }}>
                <Text style={{ ...label(c.accent), height: mm(L.metaLabelMm) }}>{col.label}</Text>
                {col.lines.map((line, j) => (
                  <Text key={j} style={{ fontSize: L.bodyPt, lineHeight: L.bodyLh, fontWeight: j === 0 ? 700 : 400 }}>
                    {line}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </View>
      );
    case "intro":
      return <Text style={{ fontSize: L.bodyPt, lineHeight: L.bodyLh, marginBottom: mm(L.gapMm) }}>{v.intro}</Text>;
    case "itemsHead":
      return (
        <View>
          {block.withTitle && (
            <View style={{ height: mm(L.sectionTitleMm) }}>
              <Text style={sectionTitle}>{v.s.scopeTitle}</Text>
            </View>
          )}
          <View
            style={{
              height: mm(L.tableHeadMm),
              flexDirection: "row",
              alignItems: "flex-end",
              paddingBottom: mm(1.6),
              borderBottomWidth: 1,
              borderBottomColor: c.copper,
            }}
          >
            <Text style={{ ...label(c.muted), width: mm(DESC_MM) }}>{v.s.colDescription}</Text>
            <Text style={{ ...label(c.muted), width: mm(QTY_MM), textAlign: "right", paddingRight: mm(GRID.gutterMm) }}>{v.s.colQty}</Text>
            <Text style={{ ...label(c.muted), width: mm(UNIT_MM), textAlign: "right", paddingRight: mm(GRID.gutterMm) }}>{v.s.colUnit}</Text>
            <Text style={{ ...label(c.muted), width: mm(SUB_MM), textAlign: "right" }}>{v.s.colSubtotal}</Text>
          </View>
        </View>
      );
    case "row": {
      const r = v.rows[block.index]!;
      const gut = { paddingRight: mm(GRID.gutterMm) };
      return (
        <View
          style={{
            flexDirection: "row",
            paddingTop: mm(L.rowPadMm),
            paddingBottom: mm(L.rowPadMm),
            borderBottomWidth: 0.5,
            borderBottomColor: c.rule,
          }}
        >
          <View style={{ width: mm(DESC_MM), paddingRight: mm(GRID.gutterMm) }}>
            <Text style={{ fontSize: L.bodyPt, lineHeight: L.bodyLh, fontWeight: 600 }}>{r.description}</Text>
            {r.details ? <Text style={{ fontSize: L.smallPt, lineHeight: L.smallLh, color: c.muted }}>{r.details}</Text> : null}
          </View>
          <Text style={{ ...num, ...gut, width: mm(QTY_MM) }}>{r.quantity}</Text>
          <Text style={{ ...num, ...gut, width: mm(UNIT_MM) }}>{r.unit}</Text>
          <Text style={{ ...num, width: mm(SUB_MM) }}>{r.subtotal}</Text>
        </View>
      );
    }
    case "totals": {
      const line = (k: string, text: string, value: string, big = false) => (
        <View key={k} style={{ height: mm(L.totalsRowMm), flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: L.bodyPt, fontWeight: big ? 700 : 400, color: big ? c.text : c.muted }}>{text}</Text>
          <Text
            style={{
              fontFamily: big ? FONT.display : FONT.body,
              fontSize: big ? L.totalPt : L.numPt,
              fontWeight: big ? 700 : 500,
              color: big ? c.accent : c.text,
            }}
          >
            {value}
          </Text>
        </View>
      );
      return (
        <View style={{ marginTop: mm(4), marginBottom: mm(L.gapMm), alignSelf: "flex-end", width: mm(TOTALS_WIDTH_MM) }}>
          {line("t", v.total.label, v.total.value, true)}
          {v.down && line("d", v.down.label, v.down.value)}
          {v.balance && line("b", v.balance.label, v.balance.value)}
        </View>
      );
    }
    case "deadline":
      return (
        <View style={{ marginBottom: mm(L.gapMm) }}>
          <View style={{ height: mm(L.sectionTitleMm) }}>
            <Text style={sectionTitle}>{v.s.deadlineTitle}</Text>
          </View>
          <Text style={{ fontSize: L.bodyPt, lineHeight: L.bodyLh }}>{v.deadline}</Text>
        </View>
      );
    case "term":
      return (
        <View>
          {block.withTitle && (
            <View style={{ height: mm(L.sectionTitleMm) }}>
              <Text style={sectionTitle}>{v.s.termsTitle}</Text>
            </View>
          )}
          <View style={{ flexDirection: "row", marginBottom: mm(L.termGapMm) }}>
            <Text style={{ width: mm(L.termNumMm), fontFamily: FONT.display, fontWeight: 700, fontSize: L.numPt, lineHeight: L.bodyLh, color: c.accent }}>
              {block.index + 1}
            </Text>
            <Text style={{ width: mm(CONTENT_WIDTH_MM - L.termNumMm), fontSize: L.bodyPt, lineHeight: L.bodyLh }}>{v.terms[block.index]}</Text>
          </View>
        </View>
      );
    case "closing":
      return (
        <View style={{ marginTop: mm(L.closingGapMm), paddingTop: mm(1) }}>
          <Text style={{ fontSize: L.smallPt, lineHeight: L.smallLh, color: c.muted }}>{v.closing}</Text>
        </View>
      );
  }
}

/** Documento A4: capa + uma <Page> por folha do `plan`. */
export function ProposalDocument({ view, plan, title, lang }: { view: ProposalView; plan: ProposalPlan; title: string; lang: string }) {
  const c = PALETTES[view.palette];
  const total = plan.pages.length + 1;
  const strip = (extra: object) =>
    ({
      position: "absolute",
      left: mm(PAGE.marginXMm),
      right: mm(PAGE.marginXMm),
      flexDirection: "row",
      justifyContent: "space-between",
      ...extra,
    }) as const;
  return (
    <Document title={title} author={view.brand} language={lang} creator="proposta-pdf" producer="proposta-pdf">
      <Cover v={view} />
      {plan.pages.map((blocks, pageIndex) => (
        <Page
          key={pageIndex}
          size="A4"
          style={{
            backgroundColor: c.bg,
            color: c.text,
            fontFamily: FONT.body,
            fontWeight: 400,
            fontSize: L.bodyPt,
            paddingTop: mm(PAGE.marginTopMm),
            paddingBottom: mm(PAGE.marginBottomMm),
            paddingLeft: mm(PAGE.marginXMm),
            paddingRight: mm(PAGE.marginXMm),
          }}
        >
          <View fixed style={strip({ top: mm(11) })}>
            <Text style={{ fontSize: L.runningPt, fontWeight: 600 }}>{view.brand}</Text>
            <Text style={{ ...label(c.muted) }}>{view.numberLabel}</Text>
          </View>
          {blocks.map((block, i) => (
            <Block key={i} block={block} v={view} c={c} />
          ))}
          <View fixed style={strip({ bottom: mm(9), borderTopWidth: 0.5, borderTopColor: c.rule, paddingTop: mm(2) })}>
            <Text style={{ fontSize: L.smallPt, color: c.muted }}>{view.footerLabel}</Text>
            <Text style={{ fontSize: L.smallPt, fontWeight: 600, color: c.muted }}>
              {view.s.page} {pageIndex + 2} {view.s.of} {total}
            </Text>
          </View>
        </Page>
      ))}
    </Document>
  );
}
