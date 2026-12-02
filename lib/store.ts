"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "./i18n";
import { isLocale } from "./i18n";
import { validateProposal, type Proposal } from "./proposal";

const KEY = "proposta-pdf:recent";
const EVENT = "proposta-pdf:recent-changed";
const MAX = 8;

export interface RecentEntry {
  id: string;
  savedAt: string;
  locale: Locale;
  proposal: Proposal;
}

/** Lê o JSON do localStorage e descarta o que não for uma entrada válida (dado adulterado ou de versão antiga). */
export function parseRecent(raw: string | null): RecentEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: RecentEntry[] = [];
  for (const e of parsed as Array<Partial<RecentEntry> | null>) {
    if (!e || typeof e.id !== "string" || typeof e.savedAt !== "string" || typeof e.locale !== "string" || !isLocale(e.locale)) continue;
    const v = validateProposal(e.proposal);
    if (v.ok) out.push({ id: e.id, savedAt: e.savedAt, locale: e.locale, proposal: v.data });
  }
  return out;
}

let cachedRaw: string | null | undefined;
let cachedList: RecentEntry[] = [];
const EMPTY: RecentEntry[] = [];

function read(): RecentEntry[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  const list = parseRecent(raw);
  cachedList = list.length ? list : EMPTY;
  return cachedList;
}

function subscribe(cb: () => void): () => void {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** Últimas propostas guardadas neste navegador. Lista vazia no servidor. */
export function useRecent(): RecentEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Guarda a proposta (mais recente primeiro, no máximo 8) e devolve o id. */
export function saveRecent(locale: Locale, proposal: Proposal): string {
  const id = Math.random().toString(36).slice(2, 10);
  const entry: RecentEntry = { id, savedAt: new Date().toISOString(), locale, proposal };
  const next = [entry, ...read()].slice(0, MAX);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // armazenamento cheio ou bloqueado: a pré-visualização ainda abre pelo id só se gravou
  }
  return id;
}
