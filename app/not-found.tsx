import Link from "next/link";
import "./globals.css";

export default function NotFound() {
  return (
    <html lang="pt-BR">
      <body>
        <main className="wrap empty">
          <h1>404</h1>
          <p className="muted">Página não encontrada. / Page not found.</p>
          <p><Link className="btn" href="/pt">Início</Link> <Link className="btn" href="/en">Home</Link></p>
        </main>
      </body>
    </html>
  );
}
