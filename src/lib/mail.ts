import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type Mail = { to: string; subject: string; text: string };
export const outbox: Mail[] = [];

/**
 * Driver de e-mail: grava em data/outbox.log (BRIO_OUTBOX muda o caminho) e em `outbox`, na memória, para os testes.
 * Um driver SMTP real é um ponto de extensão declarado, ainda não implementado (docs/decisoes.md).
 */
export async function sendMail(m: Mail): Promise<void> {
  outbox.push(m);
  if (outbox.length > 50) outbox.shift();
  if (process.env.NODE_ENV === "test") return;
  const file = process.env.BRIO_OUTBOX ?? resolve(process.cwd(), "data/outbox.log");
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `--- ${new Date().toISOString()} to=${m.to} subject=${m.subject}\n${m.text}\n`);
}
