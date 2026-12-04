/**
 * Validação e leitura de linha digitável de boleto bancário (47 dígitos, padrão FEBRABAN)
 * e boleto de arrecadação/convênio (48 dígitos).
 *
 * Regra do fator de vencimento FEBRABAN:
 * - Até 21/02/2025: base 07/10/1997 + fator (máximo 9999 em 21/02/2025).
 * - A partir de 22/02/2025: reiniciou em 1000 (= 22/02/2025), +1 por dia.
 */

export type ParsedBoleto = {
  kind: "bancario" | "arrecadacao";
  digits: string;
  formatted: string;
  bankCode: string;
  bankName: string;
  amountCents: number | null;
  dueDate: string | null; // YYYY-MM-DD
};

const BANKS: Record<string, string> = {
  "001": "Banco do Brasil",
  "033": "Santander",
  "077": "Banco Inter",
  "104": "Caixa Econômica",
  "197": "Stone",
  "208": "BTG Pactual",
  "212": "Banco Original",
  "237": "Bradesco",
  "260": "Nubank",
  "290": "PagBank",
  "318": "BMG",
  "323": "Mercado Pago",
  "336": "C6 Bank",
  "341": "Itaú",
  "364": "Efí Bank",
  "380": "PicPay",
  "403": "Cora",
  "422": "Safra",
  "461": "Asaas",
  "623": "Pan",
  "655": "Neon / Votorantim",
  "745": "Citibank",
  "748": "Sicredi",
  "756": "Sicoob",
};

export function bankNameFromCode(code: string): string {
  return BANKS[code] ?? `Banco ${code}`;
}

export function cleanDigits(input: string): string {
  return input.replace(/\D/g, "");
}

/** Módulo 10 padrão FEBRABAN (pesos alternados 2 e 1 da direita para a esquerda; dígitos > 9 somam-se). */
export function mod10(num: string): number {
  let sum = 0;
  let weight = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    let prod = Number(num[i]) * weight;
    if (prod > 9) prod = Math.floor(prod / 10) + (prod % 10);
    sum += prod;
    weight = weight === 2 ? 1 : 2;
  }
  const rem = sum % 10;
  return rem === 0 ? 0 : 10 - rem;
}

/** Módulo 11 para DV geral do código de barras de boleto bancário (pesos 2..9; 0/1/10/11 → 1). */
export function mod11Bancario(num: string): number {
  let sum = 0;
  let weight = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    sum += Number(num[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const dv = 11 - (sum % 11);
  if (dv === 0 || dv === 1 || dv >= 10) return 1;
  return dv;
}

/** Módulo 11 para arrecadação (resto 0 ou 1 → 0; resto 10 → 1; demais → 11 - resto). */
export function mod11Arrecadacao(num: string): number {
  let sum = 0;
  let weight = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    sum += Number(num[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rem = sum % 11;
  if (rem === 0 || rem === 1) return 0;
  if (rem === 10) return 1;
  return 11 - rem;
}

const DAY_MS = 86_400_000;
const BASE_OLD_UTC = Date.UTC(1997, 9, 7); // 07/10/1997
const BASE_NEW_UTC = Date.UTC(2025, 1, 22); // 22/02/2025 (fator 1000)

function fmtIsoDate(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Converte o fator de vencimento (4 dígitos) em data YYYY-MM-DD, respeitando o reinício de 22/02/2025.
 * Quando `refDate` >= 2025-02-22, escolhe entre o ciclo antigo e o novo pelo mais próximo da referência.
 */
export function dueDateFromFactor(factor: number, refDate = new Date()): string | null {
  if (!Number.isInteger(factor) || factor <= 0) return null;
  const oldMs = BASE_OLD_UTC + factor * DAY_MS;
  if (factor < 1000) return fmtIsoDate(oldMs);
  const newMs = BASE_NEW_UTC + (factor - 1000) * DAY_MS;
  const refMs = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  // Se a referência já está no ciclo novo (>= 22/02/2025) e o novo ciclo está mais próximo (ou dentro de 3000 dias), usa o novo
  if (refMs >= BASE_NEW_UTC) {
    return Math.abs(newMs - refMs) <= Math.abs(oldMs - refMs) ? fmtIsoDate(newMs) : fmtIsoDate(oldMs);
  }
  return fmtIsoDate(oldMs);
}

/** Calcula o fator de vencimento (4 dígitos) para uma data YYYY-MM-DD. */
export function factorFromDueDate(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d);
  if (ms >= BASE_NEW_UTC) {
    return 1000 + Math.round((ms - BASE_NEW_UTC) / DAY_MS);
  }
  return Math.max(0, Math.round((ms - BASE_OLD_UTC) / DAY_MS));
}

export function formatDigitableLine(digits: string): string {
  const d = cleanDigits(digits);
  if (d.length === 47) {
    return `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d[32]} ${d.slice(33)}`;
  }
  if (d.length === 48) {
    return `${d.slice(0, 11)}-${d[11]} ${d.slice(12, 23)}-${d[23]} ${d.slice(24, 35)}-${d[35]} ${d.slice(36, 47)}-${d[47]}`;
  }
  return digits.trim();
}

/** Valida e extrai dados de uma linha digitável (47 ou 48 dígitos). Devolve null se inválida. */
export function parseDigitableLine(input: string, refDate = new Date()): ParsedBoleto | null {
  const d = cleanDigits(input);
  if (d.length === 47) {
    const c1 = d.slice(0, 9), dv1 = Number(d[9]);
    const c2 = d.slice(10, 20), dv2 = Number(d[20]);
    const c3 = d.slice(21, 31), dv3 = Number(d[31]);
    if (mod10(c1) !== dv1 || mod10(c2) !== dv2 || mod10(c3) !== dv3) return null;

    const dvGeral = Number(d[32]);
    const fatorStr = d.slice(33, 37);
    const valorStr = d.slice(37, 47);
    const barcodeWithoutDv = d.slice(0, 4) + fatorStr + valorStr + d.slice(4, 9) + c2 + c3;
    if (mod11Bancario(barcodeWithoutDv) !== dvGeral) return null;

    const bankCode = d.slice(0, 3);
    const factor = Number(fatorStr);
    const amountCents = Number(valorStr);

    return {
      kind: "bancario",
      digits: d,
      formatted: formatDigitableLine(d),
      bankCode,
      bankName: bankNameFromCode(bankCode),
      amountCents: amountCents > 0 ? amountCents : null,
      dueDate: dueDateFromFactor(factor, refDate),
    };
  }

  if (d.length === 48) {
    if (d[0] !== "8") return null;
    const moeda = d[2];
    const useMod10 = moeda === "6" || moeda === "7";
    const useMod11 = moeda === "8" || moeda === "9";
    if (!useMod10 && !useMod11) return null;
    const calc = useMod10 ? mod10 : mod11Arrecadacao;

    const blocks: string[] = [];
    for (let i = 0; i < 4; i++) {
      const b = d.slice(i * 12, i * 12 + 11);
      const dv = Number(d[i * 12 + 11]);
      if (calc(b) !== dv) return null;
      blocks.push(b);
    }
    const barcode = blocks.join("");
    const dvGeral = Number(barcode[3]);
    const withoutDv = barcode.slice(0, 3) + barcode.slice(4);
    if (calc(withoutDv) !== dvGeral) return null;

    const hasValue = moeda === "6" || moeda === "8";
    const amountCents = hasValue ? Number(barcode.slice(4, 15)) : null;

    return {
      kind: "arrecadacao",
      digits: d,
      formatted: formatDigitableLine(d),
      bankCode: barcode.slice(0, 4),
      bankName: "Arrecadação / Convênio",
      amountCents: amountCents && amountCents > 0 ? amountCents : null,
      dueDate: null,
    };
  }

  return null;
}

/** Constrói uma linha digitável bancária de 47 dígitos válida (usado em testes e no driver fake). */
export function buildValidDigitableLine(input: { bankCode?: string; dueDate: string; amountCents: number; seed?: string }): string {
  const bank = (input.bankCode ?? "461").replace(/\D/g, "").padStart(3, "0").slice(0, 3);
  const currency = "9";
  const factor = String(factorFromDueDate(input.dueDate)).padStart(4, "0").slice(0, 4);
  const value = String(Math.max(0, Math.round(input.amountCents))).padStart(10, "0").slice(0, 10);
  const free = (input.seed ?? "0000000000000000000000001").replace(/\D/g, "").padEnd(25, "0").slice(0, 25);

  const barcodeWithoutDv = bank + currency + factor + value + free;
  const dvGeral = mod11Bancario(barcodeWithoutDv);

  const c1 = bank + currency + free.slice(0, 5);
  const c2 = free.slice(5, 15);
  const c3 = free.slice(15, 25);

  return `${c1}${mod10(c1)}${c2}${mod10(c2)}${c3}${mod10(c3)}${dvGeral}${factor}${value}`;
}
