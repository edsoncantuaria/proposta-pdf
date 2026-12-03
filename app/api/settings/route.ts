import { audit, userActor } from "@/lib/server/audit";
import { AppError } from "@/lib/server/core";
import { readJson, route } from "@/lib/server/http";
import { companySchema, getCompany, saveCompany } from "@/lib/server/settings";

export const runtime = "nodejs";

export const GET = route({}, () => ({ company: getCompany() }));
export const PUT = route({ role: "owner" }, async ({ req, user }) => {
  const p = companySchema.safeParse((await readJson(req)).company);
  if (!p.success) throw new AppError("invalid", 400, p.error.issues[0]?.message ?? "Dados inválidos.", Object.fromEntries(p.error.issues.map((i) => [i.path.join("."), i.message])));
  saveCompany(p.data);
  audit(userActor(user), "settings.company", "settings", null, { name: p.data.name });
  return { company: p.data };
});
