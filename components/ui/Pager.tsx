import Link from "next/link";

export function Pager({ page, pages, total, href }: { page: number; pages: number; total: number; href: (page: number) => string }) {
  return (
    <nav className="pager" aria-label="Paginação">
      <span>{total} {total === 1 ? "resultado" : "resultados"} · página {page} de {pages}</span>
      <span className="row">
        {page > 1 ? <Link className="btn sm" href={href(page - 1)} rel="prev">Anterior</Link> : <span className="btn sm" aria-disabled="true" style={{ opacity: 0.5 }}>Anterior</span>}
        {page < pages ? <Link className="btn sm" href={href(page + 1)} rel="next">Próxima</Link> : <span className="btn sm" aria-disabled="true" style={{ opacity: 0.5 }}>Próxima</span>}
      </span>
    </nav>
  );
}
