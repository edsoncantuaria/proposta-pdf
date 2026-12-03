"use client";
import { useEffect, useRef, useState } from "react";
import type { DocProps } from "@/lib/pdf/ProposalDocument";
import { tr } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

/** Gera o PDF no navegador com o mesmo componente do servidor e desenha as páginas (pdf.js) em canvas. */
export async function buildPdf(doc: DocProps): Promise<Blob> {
  const [{ pdf }, mod] = await Promise.all([import("@react-pdf/renderer"), import("@/lib/pdf/ProposalDocument")]);
  mod.registerFonts("/fonts");
  return pdf(<mod.ProposalDocument {...doc} />).toBlob();
}

export function PdfPreview({ doc, locale, onBlob }: { doc: DocProps; locale: Locale; onBlob?: (b: Blob, pages: number) => void }) {
  const t = tr(locale);
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pages, setPages] = useState(0);
  const run = useRef(0);
  const key = JSON.stringify(doc);

  useEffect(() => {
    const my = ++run.current;
    setState((s) => (s === "ready" ? s : "loading"));
    const timer = setTimeout(async () => {
      try {
        const blob = await buildPdf(JSON.parse(key));
        if (my !== run.current) return;
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loaded = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        const frag = document.createDocumentFragment();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let i = 1; i <= loaded.numPages; i++) {
          const page = await loaded.getPage(i);
          const viewport = page.getViewport({ scale: (560 * dpr) / page.getViewport({ scale: 1 }).width });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width; canvas.height = viewport.height;
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", t.pageOf(i, loaded.numPages));
          await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
          frag.appendChild(canvas);
          if (my !== run.current) return;
        }
        box.current?.replaceChildren(frag);
        setPages(loaded.numPages);
        setState("ready");
        onBlob?.(blob, loaded.numPages);
      } catch (e) {
        console.error(e);
        if (my === run.current) setState("error");
      }
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div className="stage" aria-busy={state === "loading"}>
      <div className="hint" aria-live="polite">{state === "loading" ? t.previewLoading : state === "error" ? t.previewError : t.pagesCount(pages)}</div>
      <div ref={box} className="pages" data-testid="pdf-pages" />
      {state === "loading" && !pages && <div className="skel" style={{ width: "100%", maxWidth: 560, aspectRatio: "210 / 297" }} />}
    </div>
  );
}
