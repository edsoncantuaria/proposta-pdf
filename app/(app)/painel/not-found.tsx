import Link from "next/link";

export default function PainelNotFound() {
  return (
    <section className="state">
      <h2>Não encontramos isto</h2>
      <p>O registro não existe ou você não tem acesso a ele. Se foi um link antigo, volte para a lista e procure de novo.</p>
      <Link className="btn primary" href="/painel/propostas">Ver propostas</Link>
    </section>
  );
}
