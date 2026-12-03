import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/ui/ActionButton";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pager } from "@/components/ui/Pager";
import { money } from "@/lib/format";
import { listClients } from "@/lib/server/clients";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; arquivados?: string; pagina?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const res = listClients(user, { q: sp.q, archived: sp.arquivados === "1", page: sp.pagina });
  const href = (n: number) => `/painel/clientes?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.arquivados ? { arquivados: sp.arquivados } : {}), pagina: String(n) })}`;
  return (
    <>
      <div className="page-head"><div><h1>Clientes</h1><p>{user.role === "owner" ? "Todos os clientes da equipe." : "Seus clientes."} Arquivar esconde o cliente das novas propostas sem apagar o histórico.</p></div></div>
      <div className="cols main-side">
        <section>
          <form className="filters" method="get" role="search" aria-label="Buscar clientes">
            <div className="field search"><label htmlFor="q">Buscar</label><input id="q" name="q" type="search" defaultValue={sp.q} placeholder="Nome, contato ou e-mail" data-search /></div>
            <label className="check"><input type="checkbox" name="arquivados" value="1" defaultChecked={sp.arquivados === "1"} /> Mostrar arquivados</label>
            <button className="btn" type="submit">Filtrar</button>
          </form>
          {res.items.length === 0 ? (
            <EmptyState title={sp.q || sp.arquivados ? "Nenhum cliente com este filtro" : "Nenhum cliente ainda"}>{sp.q || sp.arquivados ? "Tente outro trecho do nome ou limpe o filtro." : "Cadastre o primeiro ao lado: nome, contato e o e-mail que receberá o link da proposta."}</EmptyState>
          ) : (
            <>
              <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
                <table className="t stack-sm">
                  <caption className="sr">Clientes</caption>
                  <thead><tr><th scope="col">Cliente</th><th scope="col" className="num">Propostas</th><th scope="col" className="num">Fechado</th><th scope="col"><span className="sr">Ações</span></th></tr></thead>
                  <tbody>
                    {res.items.map((c) => (
                      <tr key={c.id}>
                        <td data-label="Cliente"><strong>{c.name}</strong><span className="sub">{[c.contact, c.email].filter(Boolean).join(" · ") || "sem contato"}</span>
                          <details style={{ marginTop: ".4rem" }}>
                            <summary style={{ cursor: "pointer", color: "var(--accent)", fontSize: "var(--fs-sm)" }}>Editar</summary>
                            <ActionForm action={`/api/clients/${c.id}`} method="PUT" submitLabel="Salvar" successMessage="Cliente atualizado.">
                              <Field name="name" label="Nome" defaultValue={c.name} />
                              <Field name="contact" label="Contato" defaultValue={c.contact} />
                              <Field name="email" label="E-mail" type="email" defaultValue={c.email} />
                              <Field name="phone" label="Telefone" defaultValue={c.phone} />
                              <Field name="notes" label="Observações" as="textarea" defaultValue={c.notes} />
                            </ActionForm>
                          </details>
                        </td>
                        <td className="num" data-label="Propostas">{c.proposals}</td>
                        <td className="num" data-label="Fechado">{money(c.won_cents)}</td>
                        <td data-label="Ações">
                          <span className="row">
                            {!c.archived && <Link className="btn sm" href={`/painel/propostas/nova?cliente=${c.id}`}>Nova proposta</Link>}
                            {c.archived ? (
                              <ActionButton action={`/api/clients/${c.id}`} method="PATCH" body={{ archived: false }} className="btn sm" label="Restaurar" successMessage="Cliente restaurado." />
                            ) : (
                              <ActionButton action={`/api/clients/${c.id}`} method="PATCH" body={{ archived: true }} className="btn sm" label="Arquivar" successMessage={`${c.name} foi arquivado.`} undo={{ action: `/api/clients/${c.id}`, body: { archived: false }, message: "Cliente restaurado." }} />
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={res.page} pages={res.pages} total={res.total} href={href} />
            </>
          )}
        </section>
        <aside className="panel" aria-labelledby="novo">
          <h2 className="h" id="novo">Novo cliente</h2>
          <ActionForm action="/api/clients" submitLabel="Cadastrar cliente" successMessage="Cliente cadastrado." resetOnSuccess>
            <Field name="name" label="Nome ou empresa" required />
            <Field name="contact" label="Contato" autoComplete="off" />
            <Field name="email" label="E-mail" type="email" hint="Recebe o link da proposta." />
            <Field name="phone" label="Telefone" />
            <Field name="notes" label="Observações" as="textarea" />
          </ActionForm>
        </aside>
      </div>
    </>
  );
}
