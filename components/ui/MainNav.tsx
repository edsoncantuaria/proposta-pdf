"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function MainNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/painel" ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <nav className="mainnav" aria-label="Principal">
      <div className="wrap">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}>{i.label}</Link>
        ))}
      </div>
    </nav>
  );
}
