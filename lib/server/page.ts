export interface PageParams {
  page: number;
  pageSize: number;
  offset: number;
}
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export function pageParams(raw: { page?: unknown; pageSize?: unknown }, defaultSize = 20): PageParams {
  const page = Math.max(1, Math.floor(Number(raw.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(Number(raw.pageSize) || defaultSize)));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function paged<T>(items: T[], total: number, p: PageParams): Paged<T> {
  return { items, total, page: p.page, pageSize: p.pageSize, pages: Math.max(1, Math.ceil(total / p.pageSize)) };
}

/** Escapa curingas do LIKE para busca literal. */
export const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
