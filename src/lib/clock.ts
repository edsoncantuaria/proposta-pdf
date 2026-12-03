let override: (() => Date) | null = null;
export const now = (): Date => (override ? override() : new Date());
export const nowIso = (): string => now().toISOString();
/** Só para testes. */
export function setClock(fn: (() => Date) | null): void {
  override = fn;
}
export const addDays = (iso: string, days: number): string => new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
