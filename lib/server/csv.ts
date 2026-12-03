/** CSV para o Excel em português: separador `;`, BOM UTF-8, aspas duplas escapadas. */
const FORMULA = /^[=+\-@\t\r]/;

/** Células que começam com = + - @ viram texto (evita injeção de fórmula ao abrir no Excel/Sheets). */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (FORMULA.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return `﻿${[header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

export const reais = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
