import type { CSSProperties, ReactNode } from "react";
import { CONTENT_WIDTH_MM, COVER, FONT, GRID, PAGE, PALETTES, type Palette } from "@/lib/pdf/tokens";
import {
  DESC_MM, L, META_COL_MM, QTY_MM, SUB_MM, TOTALS_WIDTH_MM, UNIT_MM, coverTitlePt,
  type PlanBlock, type ProposalPlan,
} from "@/lib/plan";
import type { ProposalView } from "@/lib/view";

/**
 * Preview HTML da proposta. Usa a mesma geometria (lib/plan.ts) e o mesmo `ProposalView` do PDF:
 * a capa é a folha 1 e cada folha do plano vira uma folha A4 aqui e uma <Page> lá.
 */

const mm = (n: number) => `${n}mm`;
const pt = (n: number) => `${n}pt`;
const body = `"${FONT.body}", system-ui, sans-serif`;
const display = `"${FONT.display}", "${FONT.body}", sans-serif`;

function label(color: string): CSSProperties {
  return { fontFamily: body, fontWeight: 600, fontSize: pt(L.labelPt), color, textTransform: "uppercase", letterSpacing: "0.9pt", lineHeight: 1.2 };
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 style={{ margin: 0, height: mm(L.sectionTitleMm), fontFamily: display, fontSize: pt(L.sectionPt), fontWeight: 700, lineHeight: 1.2 }}>
      {children}
    </h2>
  );
}

const sheetBase = (bg: string, color: string): CSSProperties => ({
  position: "relative",
  boxSizing: "border-box",
  width: mm(PAGE.widthMm),
  height: mm(PAGE.heightMm),
  padding: `${mm(PAGE.marginTopMm)} ${mm(PAGE.marginXMm)} ${mm(PAGE.marginBottomMm)}`,
  overflow: "hidden",
  background: bg,
  color,
  fontFamily: body,
  fontSize: pt(L.bodyPt),
});

export function CoverSheet({ view }: { view: ProposalView }) {
  const k = COVER;
  return (
    <article aria-label={`${view.s.proposal}: ${view.title}`} style={{ ...sheetBase(k.bg, k.text), display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: pt(10.5), fontWeight: 600 }}>{view.brand}</span>
        <span style={label(k.muted)}>{view.numberLabel}</span>
      </div>
      <div style={{ marginTop: mm(5), height: "1.5pt", background: k.copper }} />
      <div style={{ flexGrow: 1 }} />
      <div style={{ ...label(k.muted), marginBottom: mm(6) }}>{view.s.proposal}</div>
      <h1 style={{ margin: 0, fontFamily: display, fontWeight: 800, fontSize: pt(coverTitlePt(view.title)), lineHeight: 1.08, letterSpacing: "-0.5pt", overflowWrap: "anywhere" }}>
        {view.title}
      </h1>
      <div style={{ marginTop: mm(10), width: mm(28), height: "1.5pt", background: k.copper }} />
      <div style={{ ...label(k.muted), marginTop: mm(10), marginBottom: mm(2) }}>{view.cover.forLabel}</div>
      <div style={{ fontFamily: display, fontWeight: 600, fontSize: pt(20), lineHeight: 1.2, overflowWrap: "anywhere" }}>{view.cover.client}</div>
      <div
        style={{
          marginTop: mm(40),
          borderTop: `0.75pt solid ${k.copper}`,
          paddingTop: mm(3),
          display: "flex",
          justifyContent: "space-between",
          fontSize: pt(L.smallPt),
          color: k.muted,
        }}
      >
        {view.cover.dates.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </article>
  );
}

function BlockView({ block, v, c }: { block: PlanBlock; v: ProposalView; c: Palette }) {
  const p = (extra: CSSProperties): CSSProperties => ({
    margin: 0,
    fontSize: pt(L.bodyPt),
    lineHeight: L.bodyLh,
    overflowWrap: "anywhere",
    ...extra,
  });
  const gut = mm(GRID.gutterMm);
  switch (block.kind) {
    case "head":
      return (
        <div>
          <div style={{ height: "0.75pt", background: c.copper, marginBottom: mm(L.headRuleMm - 0.3) }} />
          <div style={{ display: "flex", marginBottom: mm(L.gapMm) }}>
            {v.meta.map((col, i) => (
              <div key={col.label} style={{ width: mm(META_COL_MM), flex: "none", marginRight: i < L.metaCols - 1 ? gut : 0 }}>
                <div style={{ ...label(c.accent), height: mm(L.metaLabelMm) }}>{col.label}</div>
                {col.lines.map((line, j) => (
                  <div key={j} style={p({ fontWeight: j === 0 ? 700 : 400 })}>
                    {line}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    case "intro":
      return <p style={p({ marginBottom: mm(L.gapMm), whiteSpace: "pre-line" })}>{v.intro}</p>;
    case "itemsHead":
      return (
        <div>
          {block.withTitle && <SectionTitle>{v.s.scopeTitle}</SectionTitle>}
          <div
            style={{
              height: mm(L.tableHeadMm),
              display: "flex",
              alignItems: "flex-end",
              paddingBottom: mm(1.6),
              borderBottom: `1pt solid ${c.copper}`,
              boxSizing: "border-box",
            }}
          >
            <span style={{ ...label(c.muted), width: mm(DESC_MM), flex: "none" }}>{v.s.colDescription}</span>
            <span style={{ ...label(c.muted), width: mm(QTY_MM), flex: "none", textAlign: "right", paddingRight: gut, boxSizing: "border-box" }}>{v.s.colQty}</span>
            <span style={{ ...label(c.muted), width: mm(UNIT_MM), flex: "none", textAlign: "right", paddingRight: gut, boxSizing: "border-box" }}>{v.s.colUnit}</span>
            <span style={{ ...label(c.muted), width: mm(SUB_MM), flex: "none", textAlign: "right" }}>{v.s.colSubtotal}</span>
          </div>
        </div>
      );
    case "row": {
      const r = v.rows[block.index]!;
      const num = (w: number, pad: boolean): CSSProperties => ({
        fontWeight: 500, fontSize: pt(L.numPt), lineHeight: L.bodyLh, textAlign: "right", flex: "none",
        width: mm(w), paddingRight: pad ? gut : 0, boxSizing: "border-box",
      });
      return (
        <div style={{ display: "flex", padding: `${mm(L.rowPadMm)} 0`, borderBottom: `0.5pt solid ${c.rule}` }}>
          <div style={{ width: mm(DESC_MM), flex: "none", paddingRight: gut, boxSizing: "border-box" }}>
            <div style={p({ fontWeight: 600 })}>{r.description}</div>
            {r.details && <div style={p({ fontSize: pt(L.smallPt), lineHeight: L.smallLh, color: c.muted })}>{r.details}</div>}
          </div>
          <div style={num(QTY_MM, true)}>{r.quantity}</div>
          <div style={num(UNIT_MM, true)}>{r.unit}</div>
          <div style={num(SUB_MM, false)}>{r.subtotal}</div>
        </div>
      );
    }
    case "totals": {
      const line = (k: string, text: string, value: string, big = false) => (
        <div key={k} style={{ height: mm(L.totalsRowMm), display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: pt(L.bodyPt), fontWeight: big ? 700 : 400, color: big ? c.text : c.muted }}>{text}</span>
          <span
            style={{
              fontFamily: big ? display : body,
              fontSize: pt(big ? L.totalPt : L.numPt),
              fontWeight: big ? 700 : 500,
              color: big ? c.accent : c.text,
            }}
          >
            {value}
          </span>
        </div>
      );
      return (
        <div style={{ marginTop: mm(4), marginBottom: mm(L.gapMm), marginLeft: "auto", width: mm(TOTALS_WIDTH_MM) }}>
          {line("t", v.total.label, v.total.value, true)}
          {v.down && line("d", v.down.label, v.down.value)}
          {v.balance && line("b", v.balance.label, v.balance.value)}
        </div>
      );
    }
    case "deadline":
      return (
        <div style={{ marginBottom: mm(L.gapMm) }}>
          <SectionTitle>{v.s.deadlineTitle}</SectionTitle>
          <p style={p({ whiteSpace: "pre-line" })}>{v.deadline}</p>
        </div>
      );
    case "term":
      return (
        <div>
          {block.withTitle && <SectionTitle>{v.s.termsTitle}</SectionTitle>}
          <div style={{ display: "flex", marginBottom: mm(L.termGapMm) }}>
            <span style={{ fontFamily: display, fontWeight: 700, width: mm(L.termNumMm), flex: "none", fontSize: pt(L.numPt), lineHeight: L.bodyLh, color: c.accent }}>
              {block.index + 1}
            </span>
            <span style={p({ width: mm(CONTENT_WIDTH_MM - L.termNumMm) })}>{v.terms[block.index]}</span>
          </div>
        </div>
      );
    case "closing":
      return (
        <div style={{ marginTop: mm(L.closingGapMm), paddingTop: mm(1) }}>
          <p style={p({ fontSize: pt(L.smallPt), lineHeight: L.smallLh, color: c.muted })}>{v.closing}</p>
        </div>
      );
  }
}

/** Folha de conteúdo `pageIndex` do plano (a folha física é `pageIndex + 2`, depois da capa). */
export function ProposalSheet({ view, plan, pageIndex }: { view: ProposalView; plan: ProposalPlan; pageIndex: number }) {
  const c = PALETTES[view.palette];
  const blocks = plan.pages[pageIndex]!;
  const total = plan.pages.length + 1;
  const strip: CSSProperties = { position: "absolute", left: mm(PAGE.marginXMm), right: mm(PAGE.marginXMm), display: "flex", justifyContent: "space-between" };
  return (
    <article aria-label={`${view.s.page} ${pageIndex + 2} ${view.s.of} ${total}`} style={sheetBase(c.bg, c.text)}>
      <div style={{ ...strip, top: mm(11) }}>
        <span style={{ fontSize: pt(L.runningPt), fontWeight: 600 }}>{view.brand}</span>
        <span style={label(c.muted)}>{view.numberLabel}</span>
      </div>
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} v={view} c={c} />
      ))}
      <div style={{ ...strip, bottom: mm(9), borderTop: `0.5pt solid ${c.rule}`, paddingTop: mm(2) }}>
        <span style={{ fontSize: pt(L.smallPt), color: c.muted }}>{view.footerLabel}</span>
        <span style={{ fontSize: pt(L.smallPt), fontWeight: 600, color: c.muted }}>
          {view.s.page} {pageIndex + 2} {view.s.of} {total}
        </span>
      </div>
    </article>
  );
}
