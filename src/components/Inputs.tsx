"use client";
import { useState } from "react";
import { formatQty, parseMoney, parseQty } from "@/lib/money";
import type { Locale } from "@/lib/types";

const fmtCents = (c: number, locale: Locale) => (c / 100).toLocaleString(locale === "en" ? "en-US" : "pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Campo de dinheiro: digita livre, normaliza ao sair. O estado do pai é sempre em centavos. */
export function MoneyInput({ cents, onChange, locale, id, label, field, invalid }: { cents: number; onChange: (c: number) => void; locale: Locale; id?: string; label?: string; field?: string; invalid?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null); // só existe enquanto o campo está em foco
  const text = draft ?? fmtCents(cents, locale);
  const setText = setDraft;
  return (
    <input id={id} aria-label={label} data-field={field} aria-invalid={invalid} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setText(e.currentTarget.value); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const v = e.target.value.trim() === "" ? 0 : parseMoney(e.target.value); if (v !== null && v >= 0) onChange(v); }}
      onBlur={() => setDraft(null)} />
  );
}

export function QtyInput({ qtyH, onChange, label, id, field, invalid }: { qtyH: number; onChange: (q: number) => void; label: string; id?: string; field?: string; invalid?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? formatQty(qtyH);
  const setText = setDraft;
  return (
    <input id={id} aria-label={label} data-field={field} aria-invalid={invalid} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setText(e.currentTarget.value); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const raw = e.target.value.trim(); const v = raw === "" ? 0 : (parseQty(raw) ?? (Number(raw.replace(",", ".")) === 0 ? 0 : null)); if (v !== null) onChange(v); }}
      onBlur={() => setDraft(null)} />
  );
}

/** Percentual em pontos-base (500 = 5%). */
export function PctInput({ bp, onChange, label, id }: { bp: number; onChange: (bp: number) => void; label: string; id?: string }) {
  const show = (b: number) => (b / 100).toString().replace(".", ",");
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? show(bp);
  const setText = setDraft;
  return (
    <input id={id} aria-label={label} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setText(e.currentTarget.value); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(",", ".")); if (Number.isFinite(n) && n >= 0 && n <= 100) onChange(Math.round(n * 100)); }}
      onBlur={() => setDraft(null)} />
  );
}
