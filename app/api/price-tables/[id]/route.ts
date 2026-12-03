import { setTablePrices } from "@/lib/server/catalog";
import { intParam, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const PUT = route<{ id: string }>({}, async ({ req, user, params }) => {
  const b = await readJson(req);
  setTablePrices(user, intParam(params.id), (b.prices ?? {}) as Record<string, number | null>);
});
