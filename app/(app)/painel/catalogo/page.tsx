import type { Metadata } from "next";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pager } from "@/components/ui/Pager";
import { money } from "@/lib/format";
import { listCatalog, listPriceTables, tablePrices } from "@/lib/server/catalog";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Catálogo" };

const cents = (n: number) => (n / 100).toFixed(2).replace(".", ",");

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const owner = user.role === "owner";
  const res = listCatalog({ q: sp.q, all: owner, page: sp.pagina, pageSize: 15 });
  const tables = listPriceTables().map((t) => ({ ...t, prices: tablePrices(t.id) }));
  const everything = listCatalog({ all: true, pageSize: 100 }).items;
  return (
    <>
      <div className="page-head"><div><h1>Catálogo</h1><p>Itens que entram nas propostas com o preço da tabela escolhida. {owner ? "Você edita itens e tabelas." : "Somente o dono edita o catálogo."}</p></div></div>
      <div className="cols main-side">
        <section>
          <form className="filters" method="get" role="search" aria-label="Buscar itens"><div className="field search"><label htmlFor="q">Buscar</label><input id="q" name="q" type="search" defaultValue={sp.q} placeholder="Código ou nome" data-search /></div><button className="btn" type="submit">Filtrar</button></form>
          {res.items.length === 0 ? (
            <EmptyState title="Nenhum item encontrado">{sp.q ? "Tente outro trecho do código ou do nome." : "Cadastre os serviços que você vende com frequência; depois é só puxá-los na proposta."}</EmptyState>
          ) : (
            <>
              <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
                <table className="t stack-sm">
                  <caption className="sr">Itens do catálogo</caption>
                  <thead><tr><th scope="col">Item</th><th scope="col">Unidade</th><th scope="col" className="num">Preço base</th>{tables.map((t) => <th key={t.id} scope="col" className="num">{t.name}</th>)}</tr></thead>
                  <tbody>
                    {res.items.map((i) => (
                      <tr key={i.id}>
                        <td data-label="Item"><strong>{i.name}</strong>{!i.active && <span className="chip expirada" style={{ marginLeft: ".4rem" }}>Inativo</span>}<span className="sub">{i.sku}{i.description ? ` · ${i.description}` : ""}</span>
                          {owner && (
                            <details style={{ marginTop: ".4rem" }}>
                              <summary style={{ cursor: "pointer", color: "var(--accent)", fontSize: "var(--fs-sm)" }}>Editar</summary>
                              <ActionForm action={`/api/catalog/${i.id}`} method="PUT" submitLabel="Salvar item" successMessage="Item atualizado.">
                                <Field name="sku" label="Código" defaultValue={i.sku} />
                                <Field name="name" label="Nome" defaultValue={i.name} />
                                <Field name="description" label="Descrição" defaultValue={i.description} />
                                <Field name="unit" label="Unidade" defaultValue={i.unit} />
                                <Field name="base_price_cents" label="Preço base (R$)" defaultValue={cents(i.base_price_cents)} dataType="cents" inputMode="decimal" />
                                <label className="check"><input type="checkbox" name="active" defaultChecked={!!i.active} /> Ativo (aparece no editor)</label>
                              </ActionForm>
                            </details>
                          )}
                        </td>
                        <td data-label="Unidade">{i.unit}</td>
                        <td className="num" data-label="Preço base">{money(i.base_price_cents)}</td>
                        {tables.map((t) => <td key={t.id} className="num" data-label={t.name}>{t.prices[i.id] !== undefined ? money(t.prices[i.id]!) : <span className="muted">base</span>}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={res.page} pages={res.pages} total={res.total} href={(n) => `/painel/catalogo?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), pagina: String(n) })}`} />
            </>
          )}
        </section>
        <aside className="stack">
          {owner && (
            <section className="panel" aria-labelledby="ni">
              <h2 className="h" id="ni">Novo item</h2>
              <ActionForm action="/api/catalog" submitLabel="Cadastrar item" successMessage="Item cadastrado." resetOnSuccess>
                <Field name="sku" label="Código" hint="Ex.: SIT-01" required />
                <Field name="name" label="Nome" required />
                <Field name="description" label="Descrição" />
                <Field name="unit" label="Unidade" defaultValue="un" />
                <Field name="base_price_cents" label="Preço base (R$)" dataType="cents" inputMode="decimal" placeholder="1.800,00" required />
              </ActionForm>
            </section>
          )}
          {owner && (
            <section className="panel" aria-labelledby="nt">
              <h2 className="h" id="nt">Tabelas de preço</h2>
              <p className="muted" style={{ marginTop: 0 }}>Cada tabela sobrescreve o preço de itens específicos; o que ela não define usa o preço base.</p>
              {tables.map((t) => (
                <details key={t.id} style={{ marginBottom: ".5rem" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600 }}>{t.name}</summary>
                  <ActionForm action={`/api/price-tables/${t.id}`} method="PUT" submitLabel="Salvar preços" successMessage="Tabela atualizada." wrap="prices" stripPrefix="p_">
                    {everything.map((i) => (
                      <Field key={i.id} name={`p_${i.id}`} label={`${i.sku} (base ${cents(i.base_price_cents)})`} defaultValue={t.prices[i.id] !== undefined ? cents(t.prices[i.id]!) : ""} dataType="cents" inputMode="decimal" placeholder="usar preço base" />
                    ))}
                  </ActionForm>
                </details>
              ))}
              <h3 className="h" style={{ marginTop: "1rem" }}>Nova tabela</h3>
              <ActionForm action="/api/price-tables" submitLabel="Criar tabela" successMessage="Tabela criada." resetOnSuccess>
                <Field name="name" label="Nome" required />
                <Field name="note" label="Observação" />
              </ActionForm>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
