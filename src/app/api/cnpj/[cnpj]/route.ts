import { json, route } from "@/lib/http";
import { lookupCnpj } from "@/lib/cnpj-lookup";
import { notFound } from "@/lib/service/errors";

export const GET = route(
  async (_r, { params }) => {
    const company = await lookupCnpj(params.cnpj);
    if (!company) throw notFound();
    return json(company);
  },
  { auth: true },
);
