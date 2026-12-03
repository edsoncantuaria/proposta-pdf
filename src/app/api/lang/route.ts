import { NextResponse } from "next/server";
import { LANG_COOKIE } from "@/lib/locale";

// Troca o idioma da interface antes do login (cookie). Só redireciona para caminhos do próprio site.
export function GET(req: Request) {
  const u = new URL(req.url);
  const to = u.searchParams.get("to");
  const next = u.searchParams.get("next") ?? "/";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const res = NextResponse.redirect(new URL(safe, u));
  if (to === "en" || to === "pt-BR") res.cookies.set(LANG_COOKIE, to, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
