import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { days, money, percent, SECTION_LABEL, seconds, STATUS_LABEL } from "@/lib/format";
import { all, get } from "@/lib/server/db";
import { attentionList, computeMetrics } from "@/lib/server/metrics";
import { requireUser } from "@/lib/server/session";
import { STATUSES } from "@/lib/server/proposals";
import { todayIso } from "@/lib/server/core";
import { addDays } from "@/lib/proposal";

export const metadata: Metadata = { title: "Painel" };

const PERIODS = { "30": "30 dias", "90": "90 dias", todos: "Tudo" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const periodo = sp.periodo && sp.periodo in PERIODS ? (sp.periodo as keyof typeof PERIODS) : "90";
  const m = computeMetrics(user, periodo === "todos" ? {} : { from: addDays(todayIso(), -Number(periodo)) });
  const attention = attentionList(user);
  const scope = user.role === "owner" ? "" : "WHERE created_by = ?";
  const args = user.role === "owner" ? [] : [user.id];
  const clients = get<{ c: number }>(`SELECT COUNT(*) c FROM clients ${scope}`, ...args)!.c;
  const sentEver = get<{ c: number }>(`SELECT COUNT(*) c FROM proposals WHERE sent_at IS NOT NULL ${user.role === "owner" ? "" : "AND seller_id = ?"}`, ...args)!.c;
  const proposals = get<{ c: number }>(`SELECT COUNT(*) c FROM proposals ${user.role === "owner" ? "" : "WHERE seller_id = ?"}`, ...args)!.c;
  const accepted = get<{ c: number }>(`SELECT COUNT(*) c FROM proposals WHERE status = 'aceita' ${user.role === "owner" ? "" : "AND seller_id = ?"}`, ...args)!.c;
  const recent = all<{ at: string; actor_label: string; action: string; entity_id: number; number: string }>(
    `SELECT a.at, a.actor_label, a.action, a.entity_id, p.number FROM audit_log a JOIN proposals p ON p.id = a.entity_id
     WHERE a.entity = 'proposal' AND a.action IN ('proposal.viewed','proposal.accepted','proposal.declined','proposal.send','proposal.resend','proposal.expired','followup.sent') ${user.role === "owner" ? "" : "AND p.seller_id = ?"}
     ORDER BY a.id DESC LIMIT 6`,
    ...args,
  );
  const ACTIONS: Record<string, string> = { "proposal.viewed": "abriu", "proposal.accepted": "aceitou", "proposal.declined": "recusou", "proposal.send": "enviou", "proposal.resend": "reenviou", "proposal.expired": "expirou", "followup.sent": "lembrete enviado em" };
  const top = Math.max(1, ...m.funnel.map((f) => f.count));
  const maxSec = Math.max(1, ...m.sections.map((s) => s.avgSeconds));
  const steps = [
    { done: clients > 0, text: "Cadastre o primeiro cliente", href: "/painel/clientes" },
    { done: proposals > 0, text: "Crie uma proposta a partir de um modelo", href: "/painel/propostas/nova" },
    { done: sentEver > 0, text: "Envie e copie o link público", href: "/painel/propostas" },
    { done: accepted > 0, text: "Abra o link em uma aba anônima e aceite como cliente", href: "/painel/propostas" },
  ];
  const onboarding = steps.some((s) => !s.done);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Painel</h1>
          <p>{user.role === "owner" ? "Funil de toda a equipe." : "Seu funil e o que pede ação hoje."}</p>
        </div>
        <nav className="tabs" aria-label="Período" style={{ margin: 0 }}>
          {Object.entries(PERIODS).map(([k, label]) => (
            <Link key={k} href={`/painel?periodo=${k}`} aria-current={k === periodo ? "true" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>

      {onboarding && (
        <section className="panel" aria-labelledby="onb" style={{ marginBottom: "1.5rem" }}>
          <h2 className="h" id="onb">Primeiro uso</h2>
          <ol className="steps">
            {steps.map((s) => (
              <li key={s.text} className={s.done ? "done" : undefined}><span>{s.done ? s.text : <Link href={s.href}>{s.text}</Link>}</span></li>
            ))}
          </ol>
        </section>
      )}

      <section className="kpis" aria-label="Indicadores">
        <div className="kpi"><span className="v">{money(m.openCents)}</span><span className="l">Em negociação (enviadas e vistas)</span></div>
        <div className="kpi"><span className="v">{money(m.wonCents)}</span><span className="l">Fechado no período</span></div>
        <div className="kpi"><span className="v">{percent(m.conversion)}</span><span className="l">Conversão: aceitas ÷ enviadas</span></div>
        <div className="kpi"><span className="v">{days(m.avgDaysToView)}</span><span className="l">Do envio à primeira abertura</span></div>
        <div className="kpi"><span className="v">{days(m.avgDaysToDecision)}</span><span className="l">Do envio à resposta</span></div>
      </section>

      {m.funnel[0]!.count === 0 ? (
        <EmptyState title="Nenhuma proposta neste período" action={<Link className="btn primary" href="/painel/propostas/nova">Criar proposta</Link>}>
          O funil aparece assim que você criar e enviar a primeira proposta. Tente também ampliar o período para “Tudo”.
        </EmptyState>
      ) : (
        <div className="cols two">
          <section aria-labelledby="funil">
            <h2 className="h" id="funil">Funil</h2>
            <ul className="funnel">
              {m.funnel.map((f) => (
                <li key={f.key}>
                  <span>{f.label}</span>
                  <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(f.count / top) * 100}%`, display: "block" }} /></span>
                  <span className="n">{f.count}</span>
                </li>
              ))}
            </ul>
            <p className="footnote" style={{ marginTop: ".75rem" }}>
              {STATUSES.map((s) => `${STATUS_LABEL[s]}: ${m.byStatus[s] ?? 0}`).join(" · ")}
            </p>

            <h2 className="h" style={{ marginTop: "2rem" }}>Onde o cliente passa o tempo</h2>
            {m.sections.length === 0 ? (
              <p className="muted">Ainda sem leituras com tempo medido. Quando um cliente abrir o link, o tempo por seção aparece aqui.</p>
            ) : (
              <ul className="secbars">
                {m.sections.sort((a, b) => b.avgSeconds - a.avgSeconds).map((s) => (
                  <li key={s.section}>
                    <span>{SECTION_LABEL[s.section] ?? s.section}</span>
                    <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(s.avgSeconds / maxSec) * 100}%`, display: "block" }} /></span>
                    <span>{seconds(s.avgSeconds)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="atencao">
            <h2 className="h" id="atencao">Pede ação hoje</h2>
            {attention.length === 0 ? (
              <p className="muted">Nada vencendo nem parado. Bom momento para enviar uma proposta nova.</p>
            ) : (
              <ul className="stack" style={{ listStyle: "none", margin: 0, padding: 0, gap: ".5rem" }}>
                {attention.map((a) => (
                  <li key={a.id} className="panel" style={{ padding: ".6rem .85rem" }}>
                    <Link className="title" href={`/painel/propostas/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link>
                    <span className="sub">{a.client} · {money(a.amount_cents)}</span>
                    <span className="sub" style={{ color: "var(--accent)", fontWeight: 600 }}>{a.reason}</span>
                  </li>
                ))}
              </ul>
            )}

            <h2 className="h" style={{ marginTop: "2rem" }}>Atividade recente</h2>
            {recent.length === 0 ? <p className="muted">Sem atividade ainda.</p> : (
              <ul className="timeline">
                {recent.map((r, i) => (
                  <li key={i}>
                    <time dateTime={r.at}>{new Date(r.at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })}</time>
                    {r.actor_label} {ACTIONS[r.action] ?? r.action} <Link href={`/painel/propostas/${r.entity_id}`}>{r.number}</Link>
                  </li>
                ))}
              </ul>
            )}

            {user.role === "owner" && m.bySeller.length > 0 && (
              <>
                <h2 className="h" style={{ marginTop: "2rem" }}>Por vendedor</h2>
                <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
                  <table className="t">
                    <thead><tr><th>Vendedor</th><th className="num">Enviadas</th><th className="num">Aceitas</th><th className="num">Fechado</th></tr></thead>
                    <tbody>
                      {m.bySeller.map((s) => (
                        <tr key={s.seller}><td>{s.seller}</td><td className="num">{s.sent}</td><td className="num">{s.won}</td><td className="num">{money(s.wonCents)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      <p className="footnote" style={{ marginTop: "2rem" }}>Visualizações contam só leituras de clientes (o vendedor logado não conta) e não guardam dado pessoal além do IP truncado.</p>
    </>
  );
}
