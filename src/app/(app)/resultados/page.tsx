import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { results } from "@/lib/service/insights";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).resultsTitle };
}

export default async function Results() {
  const s = await requireSession();
  const t = tr(s.locale);
  const r = results(getDb(), s.workspaceId);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <h1>{t.resultsTitle}</h1>
      <section className="card card-xl stack" style={{ gap: 8 }} aria-labelledby="r90">
        <h2 id="r90" className="muted" style={{ fontSize: 14, fontWeight: 700 }}>{t.last90}</h2>
        {r.sent === 0 ? <p className="muted">{t.noData}</p> : (
          <>
            <p className="big num">{t.ofSent(r.accepted, r.sent)}</p>
            {r.enough && r.rate !== null ? <p className="muted num">{Math.round(r.rate * 100)}% · {t.sentCount(r.sent)}</p> : <p className="muted">{t.tooEarly}</p>}
          </>
        )}
      </section>
      <div className="grid2">
        <div className="card stack" style={{ gap: 4 }}>
          <span className="lbl muted">{t.avgAccepted}</span>
          <span className="big num" style={{ fontSize: 26 }}>{r.avgAcceptedCents === null ? "—" : formatMoney(r.avgAcceptedCents, s.locale)}</span>
          <span className="hint">{r.accepted > 0 ? t.basedOn(r.accepted) : t.noData}</span>
        </div>
        <div className="card stack" style={{ gap: 4 }}>
          <span className="lbl muted">{t.avgResponse}</span>
          <span className="big num" style={{ fontSize: 26 }}>{r.avgResponseDays === null ? "—" : t.days(r.avgResponseDays)}</span>
          <span className="hint">{r.respondedCount > 0 ? t.basedOn(r.respondedCount) : t.noData}</span>
        </div>
      </div>
    </div>
  );
}
