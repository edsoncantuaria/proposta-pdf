import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field } from "@/components/ui/ActionForm";

export const metadata: Metadata = { title: "Nova senha" };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main id="conteudo" className="auth">
      <div className="auth-card stack">
        <div>
          <p className="eyebrow">Recuperar acesso</p>
          <h1>Escolha uma nova senha</h1>
          <p className="muted" style={{ marginTop: 0 }}>Mínimo de 10 caracteres. Ao salvar, as outras sessões abertas são encerradas.</p>
        </div>
        <ActionForm action="/api/auth/reset/confirm" submitLabel="Salvar nova senha" redirectTo="/login" successMessage="Senha alterada. Entre com a nova senha." extraBody={{ token }}>
          <Field name="password" label="Nova senha" type="password" autoComplete="new-password" required minLength={10} />
        </ActionForm>
        <p style={{ margin: 0 }}><Link href="/esqueci">Pedir outro link</Link></p>
      </div>
    </main>
  );
}
