import { AppError, rateLimit, todayIso } from "./core";
import { get, run } from "./db";
import type { User } from "./auth";

export interface ChatMessage {
  role: "system" | "user";
  content: string;
}
/** Interface mínima do padrão de IA (OpenRouter): os testes usam um fake, nunca a rede. */
export interface AiProvider {
  complete(messages: ChatMessage[], opts: { maxTokens: number }): Promise<{ text: string; tokens: number }>;
}

let injected: AiProvider | null = null;
export const setAiProvider = (p: AiProvider | null) => (injected = p);

export const DEFAULT_MODEL = "inclusionai/ling-3.0-flash";

export function openRouterProvider(apiKey: string): AiProvider {
  return {
    async complete(messages, { maxTokens }) {
      const res = await fetch(`${process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1"}/chat/completions`, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ model: process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL, messages, max_tokens: maxTokens, temperature: 0.5 }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
      const j = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
      return { text: j.choices?.[0]?.message?.content?.trim() ?? "", tokens: j.usage?.total_tokens ?? maxTokens };
    },
  };
}

const provider = (): AiProvider | null => injected ?? (process.env.OPENROUTER_API_KEY ? openRouterProvider(process.env.OPENROUTER_API_KEY) : null);
export const aiAvailable = () => provider() !== null;

const dailyCalls = () => Number(process.env.AI_DAILY_CALLS ?? 40);
const dailyTokens = () => Number(process.env.AI_DAILY_TOKENS ?? 60_000);
const MAX_TOKENS = 350;

export function aiUsageToday() {
  return get<{ calls: number; tokens: number }>("SELECT calls, tokens FROM ai_usage WHERE day = ?", todayIso()) ?? { calls: 0, tokens: 0 };
}

const SYSTEM = [
  "Você redige trechos de propostas comerciais em português do Brasil, com tom direto e específico.",
  "Não invente preços, prazos, garantias nem dados do cliente. Se faltar informação, escreva em termos gerais.",
  "Responda só com o texto pedido, sem títulos, sem markdown, em até 110 palavras.",
].join(" ");

export type DraftKind = "intro" | "terms";

/** Rascunho para o vendedor revisar; nada é salvo sozinho. Teto diário de chamadas e tokens, limite por usuário. */
export async function draftText(u: User, input: { kind: DraftKind; brief: unknown; title?: unknown; client?: unknown }): Promise<{ text: string; remainingCalls: number }> {
  const p = provider();
  if (!p) throw new AppError("ai_disabled", 503, "O rascunho com IA não está configurado neste ambiente.");
  const brief = typeof input.brief === "string" ? input.brief.trim().slice(0, 600) : "";
  if (brief.length < 10) throw new AppError("invalid", 400, "Descreva o serviço em pelo menos uma frase (10 caracteres).", { brief: "Descreva o serviço." });
  if (!rateLimit(`ai:${u.id}`, 6, 10 * 60_000)) throw new AppError("rate_limited", 429, "Muitos rascunhos em pouco tempo. Aguarde alguns minutos.");
  const used = aiUsageToday();
  if (used.calls >= dailyCalls() || used.tokens >= dailyTokens()) throw new AppError("ai_cap", 429, "O teto diário de rascunhos com IA foi atingido. Escreva manualmente ou tente amanhã.");

  const ask =
    input.kind === "terms"
      ? "Escreva de 3 a 5 condições comerciais, uma por linha, sem numeração."
      : "Escreva a apresentação da proposta em um parágrafo, falando do resultado para o cliente.";
  const title = typeof input.title === "string" ? input.title.slice(0, 120) : "";
  const client = typeof input.client === "string" ? input.client.slice(0, 80) : "";
  let out;
  try {
    out = await p.complete(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: `${ask}\nProposta: ${title}\nCliente: ${client}\nServiço: ${brief}` },
      ],
      { maxTokens: MAX_TOKENS },
    );
  } catch {
    throw new AppError("ai_failed", 502, "Não foi possível gerar o rascunho agora. Escreva manualmente ou tente de novo.");
  }
  run("INSERT INTO ai_usage (day, calls, tokens) VALUES (?,1,?) ON CONFLICT(day) DO UPDATE SET calls = calls + 1, tokens = tokens + excluded.tokens", todayIso(), out.tokens);
  return { text: out.text, remainingCalls: Math.max(0, dailyCalls() - used.calls - 1) };
}
