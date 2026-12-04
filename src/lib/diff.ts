import { calculateData } from "./money";
import type { ProposalData } from "./types";

export type VersionDiff = {
  fromTotalCents: number;
  toTotalCents: number;
  deltaCents: number;
  addedItems: string[];
  removedItems: string[];
  changedItems: { name: string; fromCents: number; toCents: number }[];
  installmentsChanged: boolean;
  fromInstallments: number;
  toInstallments: number;
  validityChanged: boolean;
  fromValidityDays: number;
  toValidityDays: number;
};

/** Compara duas versões de proposta (itens firmes, total, parcelas e validade). */
export function diffVersions(from: ProposalData, to: ProposalData): VersionDiff {
  const ca = calculateData(from);
  const cb = calculateData(to);

  const mapA = new Map<string, number>();
  from.items.forEach((it, i) => {
    if (!it.optional && it.name.trim()) mapA.set(it.name.trim(), (mapA.get(it.name.trim()) ?? 0) + (ca.lines[i]?.totalCents ?? 0));
  });
  const mapB = new Map<string, number>();
  to.items.forEach((it, i) => {
    if (!it.optional && it.name.trim()) mapB.set(it.name.trim(), (mapB.get(it.name.trim()) ?? 0) + (cb.lines[i]?.totalCents ?? 0));
  });

  const addedItems: string[] = [];
  const removedItems: string[] = [];
  const changedItems: { name: string; fromCents: number; toCents: number }[] = [];

  for (const [name, cents] of mapB) {
    if (!mapA.has(name)) addedItems.push(name);
    else if (mapA.get(name) !== cents) changedItems.push({ name, fromCents: mapA.get(name)!, toCents: cents });
  }
  for (const name of mapA.keys()) {
    if (!mapB.has(name)) removedItems.push(name);
  }

  return {
    fromTotalCents: ca.totalCents,
    toTotalCents: cb.totalCents,
    deltaCents: cb.totalCents - ca.totalCents,
    addedItems,
    removedItems,
    changedItems,
    installmentsChanged: from.installments !== to.installments,
    fromInstallments: from.installments,
    toInstallments: to.installments,
    validityChanged: from.validityDays !== to.validityDays,
    fromValidityDays: from.validityDays,
    toValidityDays: to.validityDays,
  };
}
