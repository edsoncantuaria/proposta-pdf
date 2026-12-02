import type { Locale } from "./i18n";
import type { Proposal } from "./proposal";

/** Pede o PDF ao servidor e dispara o download. Devolve `null` em sucesso ou o código do erro. */
export async function downloadPdf(proposal: Proposal, locale: Locale): Promise<null | "failed"> {
  let res: Response;
  try {
    res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale, proposal }),
    });
  } catch {
    return "failed";
  }
  if (!res.ok) return "failed";
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "proposta.pdf";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return null;
}
