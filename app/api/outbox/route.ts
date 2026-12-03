import { query, route } from "@/lib/server/http";
import { listOutbox } from "@/lib/server/mailer";

export const runtime = "nodejs";

export const GET = route({ role: "owner" }, ({ req }) => listOutbox(query(req)));
