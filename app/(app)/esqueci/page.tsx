import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field } from "@/components/ui/ActionForm";

export const metadata: Metadata = { title: "Recuperar acesso" };

export default function ForgotPage() {
  return (
    <main id="conteudo" className="auth">
      <div className="auth-card stack">
        <div>
          <p className="eyebrow">Recuperar acesso</p>
          <h1>Esqueci a senha</h1>
          <p className="muted" style={{ marginTop: 0 }}>Informe o e-mail da conta. Se ele estiver cadastrado, enviamos um link válido por 60 minutos.</p>
        </div>
        <ActionForm action="/api/auth/reset" submitLabel="Enviar link" pendingLabel="Enviando…" successMessage="Se o e-mail estiver cadastrado, o link já está a caminho." resetOnSuccess>
          <Field name="email" label="E-mail" type="email" autoComplete="username" required />
        </ActionForm>
        <p style={{ margin: 0 }}><Link href="/login">Voltar ao login</Link></p>
      </div>
    </main>
  );
}
