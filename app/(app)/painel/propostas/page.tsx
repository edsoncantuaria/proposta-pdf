import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pager } from "@/components/ui/Pager";
import { StatusChip } from "@/components/ui/StatusChip";
import { ago, money, shortDate, STATUS_LABEL } from "@/lib/format";
import { all } from "@/lib/server/db";
import { listProposals, STATUSES } from "@/lib/server/proposals";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Propostas" };

type SP = Record<string, string | undefined>;
const KEYS = ["q", "status", "cliente", "vendedor", "de", "ate", "ordem", "dir"] as const;

function href(sp: SP, over: SP = {}) {
  const p = new URLSearchParams();
  for (const k of [...KEYS, "pagina"] as const) {
    const v = k in over ? over[k] : sp[k];
    if (v) p.set(k, v);
  }
  const s = p.toString();
  return `/painel/propostas${s ? `?${s}` : ""}`;
}

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const res = listProposals(user, {
    q: sp.q, status: sp.status, clientId: sp.cliente ? Number(sp.cliente) : undefined, sellerId: sp.vendedor ? Number(sp.vendedor) : undefined,
    from: sp.de, to: sp.ate, sort: sp.ordem, dir: sp.dir, page: sp.pagina,
  });
  const sellers = user.role === "owner" ? all<{ id: number; name: string }>("SELECT id, name FROM users WHERE active = 1 ORDER BY name") : [];
  const clients = all<{ id: number; name: string }>(`SELECT id, name FROM clients ${user.role === "owner" ? "" : "WHERE created_by = ?"} ORDER BY name COLLATE NOCASE`, ...(user.role === "owner" ? [] : [user.id]));
  const filtered = KEYS.some((k) => k !== "ordem" && k !== "dir" && sp[k]);
  const active = (sp.status ?? "").split(",").filter(Boolean);
  const total = Object.values(res.counts).reduce((a, b) => a + b, 0);
  const sortLink = (key: string, label: string) => {
    const dir = sp.ordem === key && sp.dir !== "asc" ? "asc" : "desc";
    return <a href={href(sp, { ordem: key, dir, pagina: undefined })} aria-sort={sp.ordem === key ? (sp.dir === "asc" ? "ascending" : "descending") : undefined}>{label}{sp.ordem === key ? (sp.dir === "asc" ? " ↑" : " ↓") : ""}</a>;
  };
  const exportParams = new URLSearchParams(Object.entries({ q: sp.q, status: sp.status, clientId: sp.cliente, sellerId: sp.vendedor, from: sp.de, to: sp.ate }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Propostas</h1>
          <p>{total} {total === 1 ? "proposta" : "propostas"} {user.role === "owner" ? "na equipe" : "suas"}.</p>
        </div>
        <div className="row">
          <a className="btn" href={`/api/proposals/export${exportParams ? `?${exportParams}` : ""}`}>Exportar CSV</a>
          <Link className="btn primary" href="/painel/propostas/nova">Nova proposta</Link>
        </div>
      </div>

      <nav className="tabs" aria-label="Status">
        <Link href={href(sp, { status: undefined, pagina: undefined })} aria-current={active.length === 0 ? "true" : undefined}>Todas <span className="c">{total}</span></Link>
        {STATUSES.map((s) => (
          <Link key={s} href={href(sp, { status: s, pagina: undefined })} aria-current={active.length === 1 && active[0] === s ? "true" : undefined}>
            {STATUS_LABEL[s]} <span className="c">{res.counts[s] ?? 0}</span>
          </Link>
        ))}
      </nav>

      <form className="filters" method="get" action="/painel/propostas" role="search" aria-label="Filtrar propostas">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <div className="field search"><label htmlFor="f-q">Buscar</label><input id="f-q" name="q" type="search" defaultValue={sp.q} placeholder="Número, título ou cliente" data-search /></div>
        <div className="field"><label htmlFor="f-c">Cliente</label>
          <select id="f-c" name="cliente" defaultValue={sp.cliente ?? ""}><option value="">Todos</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        {user.role === "owner" && (
          <div className="field"><label htmlFor="f-v">Vendedor</label>
            <select id="f-v" name="vendedor" defaultValue={sp.vendedor ?? ""}><option value="">Todos</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        )}
        <div className="field"><label htmlFor="f-de">Criada de</label><input id="f-de" name="de" type="date" defaultValue={sp.de} /></div>
        <div className="field"><label htmlFor="f-ate">até</label><input id="f-ate" name="ate" type="date" defaultValue={sp.ate} /></div>
        <div className="row"><button className="btn" type="submit">Filtrar</button>{filtered && <Link className="btn quiet" href="/painel/propostas">Limpar</Link>}</div>
      </form>

      {res.items.length === 0 ? (
        filtered ? (
          <EmptyState title="Nenhuma proposta com estes filtros" action={<Link className="btn" href="/painel/propostas">Limpar filtros</Link>}>Tente outro status, outro período ou busque só por parte do nome do cliente.</EmptyState>
        ) : (
          <EmptyState title="Você ainda não tem propostas" action={<Link className="btn primary" href="/painel/propostas/nova">Criar a primeira proposta</Link>}>Escolha um cliente e um modelo; o total e a validade já saem calculados.</EmptyState>
        )
      ) : (
        <>
          <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
            <table className="t stack-sm">
              <caption className="sr">Propostas</caption>
              <thead>
                <tr>
                  <th scope="col">{sortLink("number", "Proposta")}</th>
                  <th scope="col">{sortLink("client", "Cliente")}</th>
                  <th scope="col">{sortLink("status", "Status")}</th>
                  <th scope="col" className="num">{sortLink("amount", "Valor")}</th>
                  <th scope="col" className="num">Aberturas</th>
                  <th scope="col">{sortLink("updated", "Atualizada")}</th>
                  {user.role === "owner" && <th scope="col">Vendedor</th>}
                </tr>
              </thead>
              <tbody>
                {res.items.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Proposta"><Link className="title" href={`/painel/propostas/${p.id}`}>{p.title}</Link><span className="sub">{p.number}{p.current_version > 1 ? ` · v${p.current_version}` : ""}</span></td>
                    <td data-label="Cliente">{p.client_name}</td>
                    <td data-label="Status"><StatusChip status={p.status} />{p.valid_until && (p.status === "enviada" || p.status === "vista") && <span className="sub">até {shortDate(p.valid_until)}</span>}</td>
                    <td className="num" data-label="Valor">{money(p.amount_cents)}</td>
                    <td className="num" data-label="Aberturas">{p.views}</td>
                    <td data-label="Atualizada">{ago(p.updated_at)}</td>
                    {user.role === "owner" && <td data-label="Vendedor">{p.seller_name}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={res.page} pages={res.pages} total={res.total} href={(n) => href(sp, { pagina: String(n) })} />
        </>
      )}
    </>
  );
}
