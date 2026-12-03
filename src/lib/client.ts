"use client";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

/** fetch JSON com cookie de sessão; erros viram ApiError com o código do servidor. */
export async function api<T = unknown>(path: string, method = "GET", payload?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? "internal", (data as { message?: string }).message);
  return data as T;
}
