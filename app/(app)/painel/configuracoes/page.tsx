import type { Metadata } from "next";
import { ActionButton } from "@/components/ui/ActionButton";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { aiAvailable, aiUsageToday } from "@/lib/server/ai";
import { get } from "@/lib/server/db";
import { requireOwnerPage } from "@/lib/server/session";
import { getCompany } from "@/lib/server/settings";
import { dateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage() {
  await requireOwnerPage();
  const c = getCompany();
  const usage = aiUsageToday();
  const job = get<{ last_run_at: string; last_result: string }>("SELECT * FROM job_state WHERE name = 'tick'");
  return (
    <>
      <div className="page-head"><div><h1>Configurações</h1><p>Dados do emitente que entram em toda proposta nova, sua senha, o demo e o estado do que roda em segundo plano.</p></div></div>
      <div className="cols two">
        <section className="panel" aria-labelledby="emp">
          <h2 className="h" id="emp">Emitente</h2>
          <ActionForm action="/api/settings" method="PUT" submitLabel="Salvar" successMessage="Dados do emitente salvos. Valem para propostas novas." wrap="company">
            <Field name="name" label="Nome da empresa" defaultValue={c.name} />
            <Field name="email" label="E-mail de contato" type="email" defaultValue={c.email} />
            <Field name="phone" label="Telefone" defaultValue={c.phone} />
            <Field name="taxId" label="CNPJ ou CPF" defaultValue={c.taxId} />
            <Field name="palette" label="Paleta do PDF" as="select" defaultValue={c.palette}><option value="paper">Papel (claro)</option><option value="ink">Tinta (escuro)</option></Field>
          </ActionForm>
        </section>
        <div className="stack">
          <section className="panel" aria-labelledby="pw">
            <h2 className="h" id="pw">Trocar minha senha</h2>
            <ActionForm action="/api/me/password" submitLabel="Trocar senha" successMessage="Senha alterada." resetOnSuccess>
              <Field name="current" label="Senha atual" type="password" autoComplete="current-password" />
              <Field name="next" label="Nova senha" type="password" autoComplete="new-password" hint="Mínimo de 10 caracteres." />
            </ActionForm>
          </section>
          <section className="panel" aria-labelledby="bg">
            <h2 className="h" id="bg">Em segundo plano</h2>
            <p style={{ margin: 0 }}>Job de follow-up e validade: {job ? `última execução ${dateTime(job.last_run_at)} (${job.last_result})` : "ainda não executou"}.</p>
            <p className="muted">IA para rascunho: {aiAvailable() ? `ativa; ${usage.calls} chamadas e ${usage.tokens} tokens hoje (teto diário configurável)` : "desligada (sem OPENROUTER_API_KEY)"}.</p>
          </section>
          {process.env.ALLOW_DEMO_RESET !== "0" && (
            <section className="panel" aria-labelledby="demo">
              <h2 className="h" id="demo">Dados de demonstração</h2>
              <p className="muted" style={{ marginTop: 0 }}>Apaga tudo e recria o cenário de exemplo (clientes, catálogo, propostas em todos os estados). Você será desconectado.</p>
              <ActionButton action="/api/demo/reset" className="btn danger" label="Restaurar demo" confirm="Clique de novo: apaga todos os dados" pendingLabel="Restaurando…" successMessage="Demo restaurado. Entre de novo." redirectTo="/login" refresh={false} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
