"use client";

import Link from "next/link";

export default function PainelError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="state" role="alert">
      <h2>Não foi possível carregar esta tela</h2>
      <p>Foi um erro do nosso lado, não dos seus dados. Tente de novo; se continuar, volte ao painel e avise o administrador.</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={reset}>Tentar de novo</button>
        <Link className="btn" href="/painel">Voltar ao painel</Link>
      </div>
    </section>
  );
}
