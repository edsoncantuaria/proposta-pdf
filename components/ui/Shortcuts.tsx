"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Atalhos globais do painel: n (nova proposta), / (busca), g + p/c/f (ir para propostas, clientes, funil). */
export function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "/") {
        const el = document.querySelector<HTMLInputElement>("[data-search]");
        if (el) {
          e.preventDefault();
          el.focus();
        }
      } else if (e.key === "n") router.push("/painel/propostas/nova");
      else if (e.key === "g") g = Date.now();
      else if (Date.now() - g < 1200) {
        const to = { p: "/painel/propostas", c: "/painel/clientes", f: "/painel" }[e.key];
        if (to) router.push(to);
        g = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
