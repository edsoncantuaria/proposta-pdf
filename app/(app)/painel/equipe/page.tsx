import type { Metadata } from "next";
import { ActionButton } from "@/components/ui/ActionButton";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { listUsers } from "@/lib/server/auth";
import { requireOwnerPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Equipe" };

export default async function TeamPage() {
  const me = await requireOwnerPage();
  const users = listUsers(me);
  return (
    <>
      <div className="page-head"><div><h1>Equipe</h1><p>Dono vê e gerencia tudo; vendedor vê só os próprios clientes e propostas. Essa regra vale no servidor, não só na tela.</p></div></div>
      <div className="cols main-side">
        <div className="tablewrap" tabIndex={0} role="region" aria-label="Tabela; role na horizontal para ver todas as colunas">
          <table className="t stack-sm">
            <caption className="sr">Usuários</caption>
            <thead><tr><th scope="col">Pessoa</th><th scope="col">Papel</th><th scope="col">Situação</th><th scope="col"><span className="sr">Ações</span></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td data-label="Pessoa"><strong>{u.name}</strong><span className="sub">{u.email}</span></td>
                  <td data-label="Papel">{u.role === "owner" ? "Dono" : "Vendedor"}</td>
                  <td data-label="Situação">{u.active ? "Ativo" : <span className="chip expirada">Desativado</span>}</td>
                  <td data-label="Ações">
                    <span className="row">
                      {u.id !== me.id && (u.active ? (
                        <ActionButton action={`/api/users/${u.id}`} method="PUT" body={{ active: false }} className="btn sm" label="Desativar" confirm="Clique de novo" successMessage={`${u.name} foi desativado e saiu das sessões abertas.`} undo={{ action: `/api/users/${u.id}`, method: "PUT", body: { active: true }, message: "Usuário reativado." }} />
                      ) : (
                        <ActionButton action={`/api/users/${u.id}`} method="PUT" body={{ active: true }} className="btn sm" label="Reativar" successMessage="Usuário reativado." />
                      ))}
                      {u.id !== me.id && u.active && <ActionButton action={`/api/users/${u.id}`} method="PUT" body={{ role: u.role === "owner" ? "seller" : "owner" }} className="btn sm" label={u.role === "owner" ? "Tornar vendedor" : "Tornar dono"} confirm="Clique de novo" successMessage="Papel alterado." />}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="panel" aria-labelledby="nu">
          <h2 className="h" id="nu">Novo usuário</h2>
          <ActionForm action="/api/users" submitLabel="Criar usuário" successMessage="Usuário criado." resetOnSuccess>
            <Field name="name" label="Nome" required />
            <Field name="email" label="E-mail" type="email" required autoComplete="off" />
            <Field name="role" label="Papel" as="select" defaultValue="seller"><option value="seller">Vendedor</option><option value="owner">Dono</option></Field>
            <Field name="password" label="Senha inicial" type="password" autoComplete="new-password" hint="Mínimo de 10 caracteres. A pessoa pode trocar depois." required />
          </ActionForm>
        </aside>
      </div>
    </>
  );
}
