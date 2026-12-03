import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/ui/ActionForm";
import { DemoLogin } from "@/components/ui/DemoLogin";
import { get } from "@/lib/server/db";
import { currentUser } from "@/lib/server/session";
import { DEMO_OWNER, DEMO_SELLER } from "@/lib/server/seed";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentUser()) redirect("/painel");
  const demo = process.env.SHOW_DEMO_LOGIN !== "0" && !!get("SELECT 1 FROM users WHERE email = ?", DEMO_OWNER);
  return (
    <main id="conteudo" className="auth">
      <div className="auth-card stack">
        <div>
          <p className="eyebrow">Proposta que fecha</p>
          <h1>Entrar</h1>
          <p className="muted" style={{ marginTop: 0 }}>Acompanhe quem abriu a proposta, em qual seção parou e quando o cliente aceitou.</p>
        </div>
        <ActionForm action="/api/auth/login" submitLabel="Entrar" pendingLabel="Entrando…" redirectTo="/painel">
          <Field name="email" label="E-mail" type="email" autoComplete="username" required />
          <Field name="password" label="Senha" type="password" autoComplete="current-password" required />
        </ActionForm>
        <p style={{ margin: 0 }}><Link href="/esqueci">Esqueci a senha</Link> · <Link href="/pt">Gerar um PDF avulso</Link></p>
        {demo && <DemoLogin password={process.env.DEMO_PASSWORD ?? "proposta-demo-2026"} accounts={[{ label: "Entrar como dono", email: DEMO_OWNER }, { label: "Entrar como vendedor", email: DEMO_SELLER }]} />}
        <p className="footnote">feito por <a href="https://edsondev.com.br">edsondev.com.br</a></p>
      </div>
    </main>
  );
}
