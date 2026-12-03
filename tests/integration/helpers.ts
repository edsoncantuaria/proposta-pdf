import { openDb, type Db } from "@/lib/db";
import { signup } from "@/lib/service/auth";
import { createClient } from "@/lib/service/library";
import { createProposal } from "@/lib/service/proposals";
import { emptyData, type ProposalData } from "@/lib/types";

export const mkDb = (): Db => openDb(":memory:");

export function mkAccount(db: Db, email = "a@brio.test") {
  const { workspaceId, userId } = signup(db, { name: "Estúdio Teste", email, password: "senha-forte-1", locale: "pt-BR" });
  return { ws: workspaceId, userId };
}

export const sampleData = (over: Partial<ProposalData> = {}): ProposalData => ({
  ...emptyData("pt-BR"),
  title: "Site",
  items: [{ name: "Design", description: "", unit: "", qtyH: 100, priceCents: 100000 }],
  ...over,
});

export function mkProposal(db: Db, ws: string, over: Partial<ProposalData> = {}) {
  const c = createClient(db, ws, { name: "Ateliê Horizonte", email: "c@cliente.test" });
  return createProposal(db, ws, { clientId: c.id, data: sampleData(over), locale: "pt-BR" });
}
