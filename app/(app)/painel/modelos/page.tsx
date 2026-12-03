import type { Metadata } from "next";
import { ActionButton } from "@/components/ui/ActionButton";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { money } from "@/lib/format";
import { listTemplates, type TemplateContent } from "@/lib/server/catalog";
import { all } from "@/lib/server/db";
import { computeTotals, effectiveItems } from "@/lib/proposal";
import { requireUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Modelos" };

export default async function TemplatesPage() {
  const user = await requireUser();
  const owner = user.role === "owner";
  const templates = listTemplates().map((t) => ({ ...t, c: JSON.parse(t.content) as TemplateContent }));
  const proposals = owner ? all<{ id: number; number: string; title: string }>("SELECT id, number, title FROM proposals ORDER BY id DESC LIMIT 50") : [];
  return (
    <>
      <div className="page-head"><div><h1>Modelos</h1><p>Ponto de partida para propostas novas: texto, itens, opcionais, validade e condições. {owner ? "Salve qualquer proposta como modelo." : "Somente o dono cria modelos."}</p></div></div>
      <div className="cols main-side">
        <section>
          {templates.length === 0 ? (
            <EmptyState title="Nenhum modelo">{owner ? "Monte uma proposta boa, depois salve-a como modelo ao lado." : "Peça ao dono para criar os modelos da equipe."}</EmptyState>
          ) : (
            <div className="stack">
              {templates.map((t) => (
                <article key={t.id} className="panel">
                  <h2 className="h" style={{ marginBottom: ".25rem" }}>{t.name}</h2>
                  <p className="muted" style={{ marginTop: 0 }}>{t.description || "Sem descrição."}</p>
                  <p style={{ margin: 0 }}>{t.c.items.length} itens ({t.c.items.filter((i) => i.optional).length} opcionais) · total obrigatório {money(computeTotals(effectiveItems(t.c.items, null), t.c.downPaymentPercent).totalCents, t.c.currency)} · validade {t.c.validDays} dias · entrada {t.c.downPaymentPercent}%</p>
                  <ul className="sub" style={{ margin: ".5rem 0 0", paddingLeft: "1.1rem" }}>{t.c.items.map((i) => <li key={i.id ?? i.description}>{i.description}{i.optional ? " (opcional)" : ""}</li>)}</ul>
                  {owner && <p style={{ margin: ".75rem 0 0" }}><ActionButton action={`/api/templates/${t.id}`} method="DELETE" label="Excluir modelo" confirm="Clique de novo para excluir" className="btn danger sm" successMessage="Modelo excluído." /></p>}
                </article>
              ))}
            </div>
          )}
        </section>
        {owner && (
          <aside className="panel" aria-labelledby="sm">
            <h2 className="h" id="sm">Salvar proposta como modelo</h2>
            {proposals.length === 0 ? <p className="muted">Crie uma proposta primeiro.</p> : (
              <ActionForm action="/api/templates" submitLabel="Salvar modelo" successMessage="Modelo salvo." resetOnSuccess>
                <Field name="fromProposalId" label="Proposta de origem" as="select">
                  {proposals.map((p) => <option key={p.id} value={p.id}>{p.number} · {p.title}</option>)}
                </Field>
                <Field name="name" label="Nome do modelo" required />
                <Field name="description" label="Descrição" />
              </ActionForm>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
