import { getDb } from "@/lib/db";
import { json } from "@/lib/http";
import pkg from "../../../../package.json";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    getDb().prepare("SELECT 1").get();
    return json({ status: "ok", db: "ok", version: pkg.version });
  } catch {
    return json({ status: "error", db: "down", version: pkg.version }, 503);
  }
}
