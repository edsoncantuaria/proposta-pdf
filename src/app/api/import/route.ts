import { getDb } from "@/lib/db";
import { json, route } from "@/lib/http";
import { importAll, importCatalogCsv, importClientsCsv } from "@/lib/service/data";
import { AppError } from "@/lib/service/errors";

const MAX = 5_000_000;

export const POST = route(async (req, { session }) => {
  const kind = new URL(req.url).searchParams.get("kind") ?? "backup";
  const text = await req.text();
  if (text.length > MAX) throw new AppError(413, "too_large");
  const db = getDb();
  const ws = session!.workspaceId;
  if (kind === "clients") return json({ imported: importClientsCsv(db, ws, text) });
  if (kind === "catalog") return json({ imported: importCatalogCsv(db, ws, text) });
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AppError(400, "import_invalid", "O arquivo não é um JSON válido.");
  }
  return json(importAll(db, ws, parsed));
}, { auth: true });
