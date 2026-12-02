import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE } from "@/lib/i18n";

/** "/" → "/pt" ou "/en", conforme o Accept-Language. Só a raiz passa por aqui. */
export function proxy(request: NextRequest) {
  const wantsEnglish = /^\s*en\b/i.test(request.headers.get("accept-language") ?? "");
  const locale = wantsEnglish ? "en" : DEFAULT_LOCALE;
  return NextResponse.redirect(new URL(`/${locale}`, request.url));
}

export const config = { matcher: ["/"] };
