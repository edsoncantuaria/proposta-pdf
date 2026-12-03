import { NextResponse, type NextRequest } from "next/server";

/** "/" → painel (com sessão) ou login. Só a raiz passa por aqui; a autorização real fica no servidor de cada rota. */
export function proxy(request: NextRequest) {
  const target = request.cookies.has("pp_session") ? "/painel" : "/login";
  return NextResponse.redirect(new URL(target, request.url));
}

export const config = { matcher: ["/"] };
