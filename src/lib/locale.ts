import { cookies, headers } from "next/headers";
import { getSession } from "./http";
import type { Locale } from "./types";

export const LANG_COOKIE = "brio_lang";
export const THEME_COOKIE = "brio_theme";

/** Idioma da interface: conta > cookie > Accept-Language > pt-BR. */
export async function getLocale(): Promise<Locale> {
  const s = await getSession();
  if (s) return s.locale;
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c === "en" || c === "pt-BR") return c;
  const al = (await headers()).get("accept-language") ?? "";
  return /^\s*en/i.test(al) ? "en" : "pt-BR";
}

export async function getTheme(): Promise<"auto" | "light" | "dark"> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return v === "light" || v === "dark" ? v : "auto";
}
