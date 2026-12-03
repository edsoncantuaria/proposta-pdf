import Link from "next/link";
import { BarChart3, BookMarked, Package, Settings } from "lucide-react";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Mais" };

export default async function More() {
  const t = tr((await requireSession()).locale);
  const items = [
    { href: "/catalogo", label: t.navCatalog, I: Package }, { href: "/modelos", label: t.navTemplates, I: BookMarked },
    { href: "/resultados", label: t.navResults, I: BarChart3 }, { href: "/conta", label: t.navAccount, I: Settings },
  ];
  return (
    <div className="stack">
      <h1>{t.navMore}</h1>
      <div className="list">
        {items.map(({ href, label, I }) => (
          <Link key={href} href={href} className="item"><span className="row"><span className="ibox"><I aria-hidden="true" /></span><span className="t">{label}</span></span></Link>
        ))}
      </div>
    </div>
  );
}
