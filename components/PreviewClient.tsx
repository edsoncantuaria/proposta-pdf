"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { exampleProposal } from "@/lib/example";
import { downloadPdf } from "@/lib/download";
import type { Locale, UiStrings } from "@/lib/i18n";
import { planProposal } from "@/lib/plan";
import { useRecent } from "@/lib/store";
import { buildView } from "@/lib/view";
import { Sheets } from "./Sheets";

export function PreviewClient({
  locale,
  ui,
  id,
  example,
}: {
  locale: Locale;
  ui: UiStrings;
  id: string | null;
  example: boolean;
}) {
  const recent = useRecent();
  const entry = id ? recent.find((e) => e.id === id) : undefined;
  const proposal = useMemo(() => (example ? exampleProposal(locale) : (entry?.proposal ?? null)), [example, locale, entry]);
  const rendered = useMemo(() => {
    if (!proposal) return null;
    const view = buildView(proposal, locale);
    return { view, plan: planProposal(view) };
  }, [proposal, locale]);

  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!proposal || !rendered) {
    return (
      <section className="empty" aria-live="polite">
        <h1>{ui.previewTitle}</h1>
        <p className="muted">{ui.notFound}</p>
        <p style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
          <Link className="btn" href={`/${locale}`}>
            {ui.back}
          </Link>
          <Link className="btn" href={`/${locale}/preview?exemplo`}>
            {ui.openExample}
          </Link>
        </p>
      </section>
    );
  }

  const onDownload = async () => {
    setBusy(true);
    setFailed(false);
    const result = await downloadPdf(proposal, locale);
    setFailed(result !== null);
    setBusy(false);
  };

  return (
    <>
      <div className="pv-head">
        <h1>{ui.previewTitle}</h1>
        <div className="bar" style={{ margin: 0 }}>
          <Link className="btn" href={`/${locale}`}>
            {ui.back}
          </Link>
          <button type="button" className="btn primary" onClick={onDownload} disabled={busy}>
            {busy ? ui.downloading : ui.download}
          </button>
        </div>
      </div>
      {failed && (
        <p className="alert" role="alert">
          {ui.pdfFailed}
        </p>
      )}
      <div className="pv-stage">
        <Sheets view={rendered.view} plan={rendered.plan} caption={ui.pageOf} />
      </div>
    </>
  );
}
