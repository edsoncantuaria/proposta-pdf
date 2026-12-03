import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pager } from "@/components/ui/Pager";
import { dateTime } from "@/lib/format";
import { listAudit, verifyAuditChain } from "@/lib/server/audit";
import { requireOwnerPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Auditoria" };

const ENTITIES = ["proposal", "client", "user", "catalog_item", "price_table", "template", "settings", "system"];

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; entidade?: string; pagina?: string }> }) {
  await requireOwnerPage();
  const sp = await searchParams;
  const res = listAudit({ q: sp.q, entity: sp.entidade, page: sp.pagina });
  const chain = verifyAuditChain();
  const href = (n: number) => `/painel/auditoria?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.entidade ? { entidade: sp.entidade } : {}), pagina: String(n) })}`;
  return (
    <>
      <div className="page-head">
        <div><h1>Auditoria</h1><p>Quem fez o quê e quando. Cada linha leva o hash da anterior: apagar ou editar uma linha quebra a cadeia.</p></div>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- download de arquivo, não navegação */}
        <a className="btn" href="/api/audit?format=csv">Exportar CSV</a>
      </div>
      <p className={chain.ok ? "hint-box" : "form-error"} role={chain.ok ? undefined : "alert"}>
        {chain.ok ? `Cadeia íntegra: ${chain.total} registros verificados.` : `Cadeia quebrada no registro ${chain.brokenAt}: houve alteração fora do aplicativo.`}
      </p>
      <form className="filters" method="get" role="search" aria-label="Filtrar auditoria">
        <div className="field search"><label htmlFor="q">Buscar</label><input id="q" name="q" type="search" defaultValue={sp.q} placeholder="Ação, pessoa ou detalhe" data-search /></div>
        <div className="field"><label htmlFor="e">Entidade</label><select id="e" name="entidade" defaultValue={sp.entidade ?? ""}><option value="">Todas</option>{ENTITIES.map((e) => <option key={e}>{e}</option>)}</select></div>
        <button className="btn" type="submit">Filtrar</button>
      </form>
      {res.items.length === 0 ? <EmptyState title="Nenhum registro">Ajuste a busca ou escolha outra entidade.</EmptyState> : (
        <>
          <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
            <table className="t">
              <caption className="sr">Registros de auditoria</caption>
              <thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">Ação</th><th scope="col">Alvo</th><th scope="col">Detalhe</th></tr></thead>
              <tbody>
                {res.items.map((r) => (
                  <tr key={r.id}><td>{dateTime(r.at)}</td><td>{r.actor_label}<span className="sub">{r.actor_type === "user" ? "usuário" : r.actor_type === "client" ? "cliente (link)" : "sistema"}</span></td><td>{r.action}</td><td>{r.entity}{r.entity_id ? ` #${r.entity_id}` : ""}</td><td className="sub" style={{ display: "table-cell" }}>{r.detail === "{}" ? "—" : r.detail}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={res.page} pages={res.pages} total={res.total} href={href} />
        </>
      )}
    </>
  );
}
