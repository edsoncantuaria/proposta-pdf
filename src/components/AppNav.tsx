"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookMarked, CalendarCheck, FileText, LayoutGrid, MoreHorizontal, Package, Settings, Users } from "lucide-react";
import { Mark } from "./Logo";
import { tr } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

const icons = { hoje: CalendarCheck, propostas: FileText, clientes: Users, catalogo: Package, modelos: BookMarked, resultados: BarChart3, conta: Settings, mais: MoreHorizontal } as const;

export function AppNav({ locale, workspace }: { locale: Locale; workspace: string }) {
  const t = tr(locale);
  const path = usePathname();
  const cur = (href: string) => (path === href || path.startsWith(href + "/") ? "page" : undefined);
  const Item = ({ href, k, label }: { href: string; k: keyof typeof icons; label: string }) => {
    const I = icons[k];
    return <Link className="nav" href={href} aria-current={cur(href)}><I aria-hidden="true" />{label}</Link>;
  };
  const moreActive = ["/catalogo", "/modelos", "/resultados", "/conta", "/mais"].some((h) => cur(h)) ? "page" : undefined;
  return (
    <>
      <aside className="side" aria-label={workspace}>
        <Link href="/hoje" className="brand"><Mark />{t.appName.toLowerCase()}</Link>
        <div className="grp">{t.groupDay}</div>
        <Item href="/hoje" k="hoje" label={t.navToday} />
        <Item href="/propostas" k="propostas" label={t.navProposals} />
        <Item href="/clientes" k="clientes" label={t.navClients} />
        <div className="grp">{t.groupReuse}</div>
        <Item href="/catalogo" k="catalogo" label={t.navCatalog} />
        <Item href="/modelos" k="modelos" label={t.navTemplates} />
        <Item href="/resultados" k="resultados" label={t.navResults} />
        <div className="spacer" />
        <Item href="/conta" k="conta" label={t.navAccount} />
      </aside>
      <nav className="dock" aria-label="Principal">
        <Link href="/hoje" aria-current={cur("/hoje")}><LayoutGrid aria-hidden="true" />{t.navToday}</Link>
        <Link href="/propostas" aria-current={cur("/propostas")}><FileText aria-hidden="true" />{t.navProposals}</Link>
        <Link href="/clientes" aria-current={cur("/clientes")}><Users aria-hidden="true" />{t.navClients}</Link>
        <Link href="/mais" aria-current={moreActive}><MoreHorizontal aria-hidden="true" />{t.navMore}</Link>
      </nav>
    </>
  );
}
