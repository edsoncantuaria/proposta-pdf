import { createPriceTable, listPriceTables, tablePrices } from "@/lib/server/catalog";
import { json, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, () => ({ items: listPriceTables().map((t) => ({ ...t, prices: tablePrices(t.id) })) }));
export const POST = route({}, async ({ req, user }) => json(createPriceTable(user, await readJson(req)), 201));
