"use client";

import { useEffect, useRef, useState } from "react";
import { PAGE } from "@/lib/pdf/tokens";
import type { ProposalPlan } from "@/lib/plan";
import type { ProposalView } from "@/lib/view";
import { CoverSheet, ProposalSheet } from "./ProposalSheet";

const PX_PER_MM = 96 / 25.4;
const SHEET_W = PAGE.widthMm * PX_PER_MM;
const SHEET_H = PAGE.heightMm * PX_PER_MM;

/** Mostra as folhas A4 em tamanho real quando cabem e reduzidas (sem reflow) quando a tela é estreita. */
export function Sheets({ view, plan, caption }: { view: ProposalView; plan: ProposalPlan; caption: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / SHEET_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="pv-sheets">
      {[null, ...plan.pages].map((_, n) => (
        <figure key={n} style={{ margin: 0 }}>
          <div className="pv-sheet" style={{ width: SHEET_W * scale, height: SHEET_H * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: SHEET_W, height: SHEET_H }}>
              {n === 0 ? <CoverSheet view={view} /> : <ProposalSheet view={view} plan={plan} pageIndex={n - 1} />}
            </div>
          </div>
          <figcaption className="pv-cap">
            {caption} {n + 1}/{plan.pages.length + 1}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
