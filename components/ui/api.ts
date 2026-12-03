export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T & { message?: string; fields?: Record<string, string> };
}

/** fetch JSON com tratamento uniforme de erro (rede, 4xx, 5xx). Nunca lança. */
export async function api<T = Record<string, unknown>>(url: string, method = "GET", body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, { method, headers: body === undefined ? undefined : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body), credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as ApiResult<T>["data"];
    if (res.status === 401 && !url.startsWith("/api/auth/")) {
      // Sessão expirou: recarrega na tela de login (navegação completa limpa o estado da página).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { message: "Sem conexão com o servidor. Verifique a internet e tente de novo." } as ApiResult<T>["data"] };
  }
}
