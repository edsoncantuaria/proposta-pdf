import type { Db } from "@/lib/db";
import { createCatalogItem, createTemplate } from "./library";
import { emptyData, type Locale } from "@/lib/types";

/** Itens de exemplo editáveis, para o primeiro uso não começar numa tela vazia. */
export function seedStarter(db: Db, ws: string, locale: Locale): void {
  const en = locale === "en";
  const items = en
    ? [
        { name: "Interface design", unit: "project", priceCents: 240000, description: "Key screens and design system." },
        { name: "Website development", unit: "project", priceCents: 380000, description: "Responsive build and deploy." },
        { name: "Revision round", unit: "round", priceCents: 40000, description: "Adjustments after delivery." },
      ]
    : [
        { name: "Design das telas", unit: "projeto", priceCents: 240000, description: "Telas principais e sistema de design." },
        { name: "Desenvolvimento do site", unit: "projeto", priceCents: 380000, description: "Site responsivo e publicação." },
        { name: "Rodada de revisão", unit: "rodada", priceCents: 40000, description: "Ajustes depois da entrega." },
      ];
  for (const i of items) createCatalogItem(db, ws, i);
  const d = emptyData(locale);
  createTemplate(db, ws, en ? "Website project" : "Projeto de site", {
    ...d,
    title: en ? "Website project" : "Projeto de site",
    scope: en ? "Design and development of a responsive website, with one revision round." : "Design e desenvolvimento de um site responsivo, com uma rodada de revisão.",
    items: items.slice(0, 2).map((i) => ({ name: i.name, description: i.description, unit: i.unit, qtyH: 100, priceCents: i.priceCents })),
    installments: 2,
    terms: en ? "50% to start, 50% on delivery. Valid for the period shown on the cover." : "50% para começar e 50% na entrega. Válida pelo prazo indicado na capa.",
  });
}
