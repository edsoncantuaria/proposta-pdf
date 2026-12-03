import Link from "next/link";

export default function NotFound() {
  return (
    <main id="conteudo" className="auth">
      <div className="auth-card stack">
        <h1>Página não encontrada</h1>
        <p className="muted">O endereço não existe ou mudou de lugar.</p>
        <p><Link className="btn primary" href="/painel">Ir para o painel</Link></p>
      </div>
    </main>
  );
}
