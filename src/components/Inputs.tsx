"use client";
import { useEffect, useState } from "react";
import { formatQty, parseMoney, parseQty } from "@/lib/money";
import type { Locale } from "@/lib/types";

const fmtCents = (c: number, locale: Locale) => (c / 100).toLocaleString(locale === "en" ? "en-US" : "pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Campo de dinheiro: digita livre, normaliza ao sair. O estado do pai é sempre em centavos. */
export function MoneyInput({ cents, onChange, locale, id, label }: { cents: number; onChange: (c: number) => void; locale: Locale; id?: string; label?: string }) {
  const [text, setText] = useState(fmtCents(cents, locale));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setText(fmtCents(cents, locale)); }, [cents, focus, locale]);
  return (
    <input id={id} aria-label={label} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setFocus(true); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const v = parseMoney(e.target.value); if (v !== null && v >= 0) onChange(v); }}
      onBlur={() => setFocus(false)} />
  );
}

export function QtyInput({ qtyH, onChange, label, id }: { qtyH: number; onChange: (q: number) => void; label: string; id?: string }) {
  const [text, setText] = useState(formatQty(qtyH));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setText(formatQty(qtyH)); }, [qtyH, focus]);
  return (
    <input id={id} aria-label={label} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setFocus(true); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const v = parseQty(e.target.value); if (v !== null) onChange(v); }}
      onBlur={() => setFocus(false)} />
  );
}

/** Percentual em pontos-base (500 = 5%). */
export function PctInput({ bp, onChange, label, id }: { bp: number; onChange: (bp: number) => void; label: string; id?: string }) {
  const show = (b: number) => (b / 100).toString().replace(".", ",");
  const [text, setText] = useState(show(bp));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setText(show(bp)); }, [bp, focus]);
  return (
    <input id={id} aria-label={label} className="in num" inputMode="decimal" value={text} style={{ textAlign: "right" }}
      onFocus={(e) => { setFocus(true); e.currentTarget.select(); }}
      onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(",", ".")); if (Number.isFinite(n) && n >= 0 && n <= 100) onChange(Math.round(n * 100)); }}
      onBlur={() => setFocus(false)} />
  );
}
