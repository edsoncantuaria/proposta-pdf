import Link from "next/link";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/ui/ActionButton";
import { MainNav } from "@/components/ui/MainNav";
import { Shortcuts } from "@/components/ui/Shortcuts";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { requireUser } from "@/lib/server/session";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const items = [
    { href: "/painel", label: "Painel" },
    { href: "/painel/propostas", label: "Propostas" },
    { href: "/painel/clientes", label: "Clientes" },
    { href: "/painel/catalogo", label: "Catálogo" },
    { href: "/painel/modelos", label: "Modelos" },
    ...(user.role === "owner"
      ? [
          { href: "/painel/equipe", label: "Equipe" },
          { href: "/painel/auditoria", label: "Auditoria" },
          { href: "/painel/emails", label: "E-mails" },
          { href: "/painel/configuracoes", label: "Configurações" },
        ]
      : []),
  ];
  return (
    <div className="shell">
      <header className="shell-top">
        <div className="wrap">
          <Link className="brand" href="/painel">Proposta que fecha</Link>
          <div className="userbox">
            <span><strong>{user.name}</strong> <span className="role">{user.role === "owner" ? "Dono" : "Vendedor"}</span></span>
            <ThemeToggle />
            <ActionButton action="/api/auth/logout" label="Sair" pendingLabel="Saindo…" className="btn quiet" redirectTo="/login" refresh={false} successMessage="Sessão encerrada." />
          </div>
        </div>
      </header>
      <MainNav items={items} />
      <main id="conteudo" className="wrap page">{children}</main>
      <footer className="foot" style={{ marginTop: 0 }}>
        <div className="wrap">
          <span>feito por <a href="https://edsondev.com.br">edsondev.com.br</a></span>
          <span className="footnote">Atalhos: <span className="kbd">n</span> nova proposta · <span className="kbd">/</span> buscar · <span className="kbd">g</span> <span className="kbd">p</span> propostas · <span className="kbd">g</span> <span className="kbd">c</span> clientes</span>
        </div>
      </footer>
      <Shortcuts />
    </div>
  );
}
