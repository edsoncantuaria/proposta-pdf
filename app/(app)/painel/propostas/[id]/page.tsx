import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/ActionButton";
import { CopyLink } from "@/components/ui/CopyLink";
import { DiffView } from "@/components/ui/DiffView";
import { StatusChip } from "@/components/ui/StatusChip";
import { dateTime, money, SECTION_LABEL, seconds, shortDate } from "@/lib/format";
import { AppError } from "@/lib/server/core";
import { diffVersions, getRow, listVersions, loadVersion, timeline, viewSummaries } from "@/lib/server/proposals";
import { getAcceptance, sectionTotals, verifyAcceptance } from "@/lib/server/public";
import { requireUser } from "@/lib/server/session";
import { get } from "@/lib/server/db";
import { origin } from "@/lib/server/baseurl";
import { effectiveItems } from "@/lib/proposal";

export const metadata: Metadata = { title: "Proposta" };

const ACTION_LABEL: Record<string, string> = {
  "proposal.create": "Criada", "proposal.duplicate": "Criada a partir de outra", "proposal.save": "Rascunho salvo", "proposal.new_version": "Nova versão criada", "proposal.send": "Enviada ao cliente", "proposal.resend": "Reenviada ao cliente",
  "proposal.viewed": "Cliente abriu o link", "proposal.accepted": "Aceita pelo cliente", "proposal.declined": "Recusada pelo cliente", "proposal.expired": "Validade vencida", "followup.sent": "Lembrete automático enviado", "proposal.follow_up": "Follow-up alterado",
};

export default async function ProposalPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ de?: string; para?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  let row;
  try {
    row = getRow(user, id);
  } catch (e) {
    if (e instanceof AppError) notFound();
    throw e;
  }
  const content = loadVersion(id, row.current_version);
  const versions = listVersions(id);
  const views = viewSummaries(id);
  const sections = sectionTotals(id);
  const decision = getAcceptance(id);
  const check = verifyAcceptance(id);
  const events = timeline(user, id);
  const seller = get<{ name: string }>("SELECT name FROM users WHERE id = ?", row.seller_id)?.name ?? "";
  const base = await origin();
  const link = `${base}/p/${row.public_token}`;
  const sent = row.sent_version !== null;
  const closed = row.status === "aceita" || row.status === "recusada";
  const pending = sent && row.current_version !== row.sent_version;
  const optionals = content.items.filter((i) => i.optional).length;
  const diffFrom = Number(sp.de);
  const diffTo = Number(sp.para);
  const diff = diffFrom && diffTo && diffFrom !== diffTo && diffFrom > 0 && diffTo > 0 ? (() => { try { return diffVersions(user, id, diffFrom, diffTo); } catch { return null; } })() : null;
  const maxMs = Math.max(1, ...Object.values(sections).map((s) => s.ms));
  const selected = decision && decision.decision === "aceita" ? new Set(JSON.parse(decision.selected_ids) as string[]) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow"><Link href="/painel/propostas">Propostas</Link> · {row.number}{row.current_version > 1 ? ` · versão ${row.current_version}` : ""}</p>
          <h1>{row.title}</h1>
          <p><StatusChip status={row.status} /> {content.client.name} · {money(row.amount_cents, content.currency)}{row.valid_until ? ` · válida até ${shortDate(row.valid_until)}` : ""}{user.role === "owner" ? ` · ${seller}` : ""}</p>
        </div>
        <div className="row">
          {!closed && <Link className="btn" href={`/painel/propostas/${id}/editar`}>Editar</Link>}
          <a className="btn" href={`/api/proposals/${id}/pdf`}>Baixar PDF</a>
          {!closed && <ActionButton action={`/api/proposals/${id}/send`} className="btn primary" label={sent ? (pending ? "Enviar versão atual" : "Reenviar") : "Enviar ao cliente"} pendingLabel="Enviando…" successMessage={content.client.email ? "Enviada. O cliente recebeu o link por e-mail." : "Enviada. O cliente não tem e-mail: copie o link e mande você mesmo."} />}
          <ActionButton action={`/api/proposals/${id}/duplicate`} className="btn" label="Duplicar" successMessage="Cópia criada como rascunho." refresh={false} />
        </div>
      </div>

      {pending && <p className="hint-box">A versão {row.current_version} ainda não foi enviada: o cliente continua vendo a versão {row.sent_version}. Envie quando terminar as alterações.</p>}
      {row.status === "expirada" && <p className="hint-box">A validade venceu em {shortDate(row.valid_until)} e o link parou de aceitar resposta. Edite a data de emissão ou os dias de validade e reenvie.</p>}

      <div className="cols main-side">
        <div className="stack">
          {decision && (
            <section className={`result${decision.decision === "recusada" ? " bad" : ""}`} aria-labelledby="dec">
              <h2 className="h" id="dec">{decision.decision === "aceita" ? "Aceite registrado" : "Recusada pelo cliente"}</h2>
              <p style={{ margin: 0 }}>
                {decision.signer_name}{decision.signer_email ? ` (${decision.signer_email})` : ""} em {dateTime(decision.created_at)}, versão {decision.version}.
                {decision.decision === "aceita" ? ` Total aceito: ${money(decision.total_cents, content.currency)}.` : ""}
              </p>
              {decision.reason && <p style={{ margin: ".5rem 0 0" }}>Motivo: “{decision.reason}”</p>}
              {decision.decision === "aceita" && check && (
                <>
                  <p className="eyebrow" style={{ marginTop: "1rem" }}>Trilha do aceite</p>
                  <p className="hash" style={{ margin: 0 }}>SHA-256 do documento: {decision.doc_hash}</p>
                  <p className="sub">IP truncado {decision.ip_trunc} · hash do IP {decision.ip_hash.slice(0, 16)}… · {check.ok ? "documento íntegro: o hash confere com a versão guardada" : "ATENÇÃO: o hash não confere com a versão guardada"}</p>
                  {selected && optionals > 0 && <p className="sub">Opcionais escolhidos: {effectiveItems(content.items, selected).filter((i) => i.optional).map((i) => i.description).join(", ") || "nenhum"}</p>}
                </>
              )}
            </section>
          )}

          {sent && !closed && (
            <section className="panel" aria-labelledby="lk">
              <h2 className="h" id="lk">Link para o cliente</h2>
              <CopyLink url={link} label="Link público (sem login)" />
              <p className="footnote" style={{ marginBottom: 0 }}>O link mostra a versão {row.sent_version}. Aberturas por quem está logado aqui não contam.</p>
            </section>
          )}

          <section aria-labelledby="int">
            <h2 className="h" id="int">Leituras do cliente</h2>
            {views.length === 0 ? (
              <p className="muted">{sent ? "Ninguém abriu o link ainda. O follow-up automático avisa o cliente após 3 dias sem abertura." : "Envie a proposta para começar a medir aberturas e o tempo em cada seção."}</p>
            ) : (
              <>
                <ul className="secbars" aria-label="Tempo total por seção">
                  {Object.entries(sections).sort((a, b) => b[1].ms - a[1].ms).map(([k, s]) => (
                    <li key={k}><span>{SECTION_LABEL[k] ?? k}</span><span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(s.ms / maxMs) * 100}%`, display: "block" }} /></span><span>{seconds(s.ms / 1000)}</span></li>
                  ))}
                </ul>
                <div className="tablewrap" style={{ marginTop: "1rem" }} tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
                  <table className="t">
                    <thead><tr><th>Quando</th><th>Versão</th><th className="num">Tempo</th><th>Origem</th></tr></thead>
                    <tbody>
                      {views.slice(0, 8).map((v) => (
                        <tr key={v.id}><td>{dateTime(v.started_at)}</td><td>v{v.version}</td><td className="num">{v.tracked ? seconds(v.total_ms / 1000) : "não medido"}</td><td>{v.ip_trunc ? `rede ${v.ip_trunc}/24` : "privado (DNT)"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <p className="footnote">Privacidade: só guardamos o IP truncado (/24) e um hash que muda todo dia; nada de cookie, nome ou e-mail na leitura. Navegadores com DNT/GPC ligados contam a abertura, mas não o tempo.</p>
          </section>

          <section aria-labelledby="ver">
            <h2 className="h" id="ver">Versões</h2>
            <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
              <table className="t">
                <thead><tr><th>Versão</th><th>Criada</th><th>Por</th><th>Nota</th><th><span className="sr">Comparar</span></th></tr></thead>
                <tbody>
                  {versions.map((v, i) => {
                    const prev = versions[i + 1];
                    return (
                      <tr key={v.version}>
                        <td>v{v.version}{v.version === row.sent_version ? <span className="sub">enviada</span> : v.locked ? <span className="sub">travada</span> : <span className="sub">rascunho</span>}</td>
                        <td>{dateTime(v.created_at)}</td><td>{v.author}</td><td>{v.note || "—"}</td>
                        <td>{prev && <Link href={`/painel/propostas/${id}?de=${prev.version}&para=${v.version}#diff`}>Comparar com v{prev.version}</Link>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {diff && (
              <div id="diff" className="panel" style={{ marginTop: "1rem" }}>
                <h3 className="h">Diferenças da v{diffFrom} para a v{diffTo}</h3>
                <DiffView diff={diff} from={diffFrom} to={diffTo} currency={content.currency} />
              </div>
            )}
          </section>
        </div>

        <aside className="stack" aria-label="Detalhes">
          <section className="panel">
            <h2 className="h">Cliente</h2>
            <p style={{ margin: 0 }}><strong>{content.client.name}</strong>{content.client.contact ? <><br />{content.client.contact}</> : null}{content.client.email ? <><br />{content.client.email}</> : <><br /><span className="muted">Sem e-mail: o envio não manda mensagem.</span></>}</p>
          </section>
          <section className="panel">
            <h2 className="h">Follow-up automático</h2>
            <p className="muted" style={{ marginTop: 0 }}>Lembrete ao cliente se a proposta não for aberta em 3 dias, ficar 5 dias sem resposta depois de vista ou estiver a 2 dias de vencer. Cada lembrete sai uma vez por versão.</p>
            <ActionButton action={`/api/proposals/${id}`} method="PATCH" body={{ followUp: !row.follow_up }} className="btn sm" label={row.follow_up ? "Desligar lembretes" : "Ligar lembretes"} successMessage={row.follow_up ? "Lembretes desligados para esta proposta." : "Lembretes ligados."} undo={{ action: `/api/proposals/${id}`, body: { followUp: !!row.follow_up } }} />
            <p className="footnote" style={{ marginBottom: 0 }}>Hoje: {row.follow_up ? "ligado" : "desligado"}.</p>
          </section>
          <section aria-labelledby="hist">
            <h2 className="h" id="hist">Histórico</h2>
            <ul className="timeline">
              {events.map((e, i) => (
                <li key={i}><time dateTime={e.at}>{dateTime(e.at)}</time>{ACTION_LABEL[e.action] ?? e.action}{e.actor_type !== "system" ? ` · ${e.actor_label}` : ""}</li>
              ))}
            </ul>
          </section>
          {row.status === "rascunho" && !sent && (
            <ActionButton action={`/api/proposals/${id}`} method="DELETE" className="btn danger sm" label="Excluir rascunho" confirm="Clique de novo para excluir" successMessage="Rascunho excluído." redirectTo="/painel/propostas" refresh={false} />
          )}
        </aside>
      </div>
    </>
  );
}
