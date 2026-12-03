import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PublicActions } from "@/components/PublicActions";
import { Mark } from "@/components/Logo";
import { getDb } from "@/lib/db";
import { clientIp, getSession } from "@/lib/http";
import { dateFmt, tr } from "@/lib/i18n";
import { calculate, formatMoney, formatQty } from "@/lib/money";
import { hit } from "@/lib/ratelimit";
import { limits } from "@/lib/ratelimit";
import { hashIp } from "@/lib/crypto";
import { countsAsView } from "@/lib/status";
import { openPublic } from "@/lib/service/proposals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Proposta", robots: { index: false, follow: false } };

export default async function PublicProposal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();
  const ip = await clientIp();
  if (!hit(`public:${ip}`, limits.publicLink(), 60_000)) notFound();

  const session = await getSession();
  const ua = (await headers()).get("user-agent");
  let owner = false;
  if (session) {
    owner = !!db.prepare("SELECT 1 FROM versions v JOIN proposals p ON p.id=v.proposal_id WHERE v.token=? AND p.workspace_id=?").get(token, session.workspaceId);
  }
  const view = openPublic(db, token, { countView: !owner && countsAsView("GET", ua), ipHash: hashIp(ip) });

  if (view.kind === "missing") {
    const t = tr("pt-BR");
    const te = tr("en");
    return (
      <main id="main" className="center">
        <div className="narrow" style={{ textAlign: "center", justifyItems: "center" }}>
          <Mark size={44} />
          <h1>{t.notFoundTitle}</h1>
          <p className="muted">{t.notFoundBody}</p>
          <p className="muted" lang="en">{te.notFoundBody}</p>
        </div>
      </main>
    );
  }

  const { version: v } = view;
  const L = v.data.lang;
  const t = tr(L);
  const snap = v.data.snapshot!;
  const calc = calculate({ items: v.data.items, discount: v.data.discount, tax: v.data.tax, installments: v.data.installments, entry: v.data.entry });
  const money = (c: number) => formatMoney(c, L);

  const status =
    view.acceptance ? <div className="banner ok" role="status">{t.stAccepted(view.acceptance.name, dateFmt(L, view.acceptance.at, true))}</div>
    : view.superseded ? <div className="banner" role="status">{t.stSuperseded}</div>
    : v.status === "recusada" ? <div className="banner" role="status">{t.stDeclined}</div>
    : v.status === "expirada" ? <div className="banner" role="status">{t.stExpired}</div>
    : null;

  return (
    <main id="main" className="public" lang={L}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="row" style={{ gap: 8 }}><Mark size={24} /><b>{snap.issuer.name}</b></span>
        <span className="hint">{t.publicProposal(view.proposalNumber)} · {t.version} {v.version}</span>
      </div>

      {status}

      <header className="cover">
        <h1>{v.data.title}</h1>
        <p style={{ opacity: 0.8 }}>{t.publicFor(snap.client.name)}{snap.client.company ? ` · ${snap.client.company}` : ""}</p>
        <div className="facts">
          <div><small>{t.totalLabel}</small><b className="y num">{money(calc.totalCents)}</b></div>
          <div><small>{t.valid}</small><b className="num">{dateFmt(L, v.expiresAt)}</b></div>
        </div>
      </header>

      {v.data.scope.trim() && <section className="card stack"><h2>{t.scopeTitle}</h2>{v.data.scope.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</section>}

      <section className="card stack" aria-labelledby="its">
        <h2 id="its">{t.itemsTitle}</h2>
        <table>
          <thead><tr><th scope="col">{t.pdf_item}</th><th scope="col" className="n">{t.pdf_qty}</th><th scope="col" className="n">{t.pdf_amount}</th></tr></thead>
          <tbody>
            {v.data.items.map((it, i) => (
              <tr key={i}>
                <td><b>{it.name}</b>{it.description && <div className="hint">{it.description}</div>}</td>
                <td className="n">{formatQty(it.qtyH)}{it.unit ? ` ${it.unit}` : ""}</td>
                <td className="n">{money(calc.lines[i].totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="totals num">
          <div><span>{t.subtotalLabel}</span><span>{money(calc.subtotalCents)}</span></div>
          {calc.discountCents > 0 && <div><span>{t.pdf_discount}</span><span>− {money(calc.discountCents)}</span></div>}
          {calc.taxCents > 0 && <div><span>{v.data.tax.mode === "added" ? t.pdf_tax : t.pdf_taxIncl}</span><span>{money(calc.taxCents)}</span></div>}
          <div className="grand"><span>{t.totalLabel}</span><span>{money(calc.totalCents)}</span></div>
        </div>
      </section>

      {(v.data.installments > 1 || calc.entryCents > 0) && (
        <section className="card stack"><h2>{t.paymentTitle}</h2>
          <ul className="timeline">
            {calc.entryCents > 0 && <li><span>{t.pdf_entry}</span><span className="num">{money(calc.entryCents)}</span></li>}
            {calc.installments.map((c, i) => <li key={i}><span>{i + 1}/{calc.installments.length}</span><span className="num">{money(c)}</span></li>)}
          </ul>
        </section>
      )}

      {v.data.terms.trim() && <section className="card stack"><h2>{t.termsTitle}</h2>{v.data.terms.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</section>}

      <PublicActions
        token={token} locale={L} canRespond={view.canRespond}
        doc={{ data: v.data, number: view.proposalNumber, version: v.version, clientName: snap.client.name, clientCompany: snap.client.company, issuerName: snap.issuer.name, issuerEmail: snap.issuer.email, expiresAt: v.expiresAt, link: null, acceptance: view.acceptance ? { name: view.acceptance.name, at: view.acceptance.at, hash: v.docHash ?? "" } : null }}
      />
      {v.docHash && <p className="hint" style={{ overflowWrap: "anywhere" }}>{t.pdf_doc}: {v.docHash}</p>}
    </main>
  );
}
