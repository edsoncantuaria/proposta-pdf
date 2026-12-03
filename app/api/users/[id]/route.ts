import { updateUser } from "@/lib/server/auth";
import { intParam, readJson, route } from "@/lib/server/http";

export const runtime = "nodejs";

export const PUT = route<{ id: string }>({ role: "owner" }, async ({ req, user, params }) => updateUser(user, intParam(params.id), await readJson(req)));
