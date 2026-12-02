import { CONTENT_HEIGHT_MM } from "./tokens";

export interface Block<T = unknown> {
  /** Altura estimada em mm, já incluindo a margem inferior do bloco. */
  heightMm: number;
  data: T;
  /** Bloco que, ao abrir uma página nova, deve ser precedido de um cabeçalho (ex.: cabeçalho da tabela). */
  repeatHeaderKey?: string;
  /** Não deixa este bloco sozinho no fim da página: ele só fica se o próximo também couber. */
  keepWithNext?: boolean;
}

export interface PaginateOptions<T> {
  pageHeightMm?: number;
  /** Cabeçalhos repetidos no topo das páginas de continuação, por `repeatHeaderKey`. */
  headers?: Record<string, Block<T>>;
}

/**
 * Encaixa blocos em páginas, em ordem, sem reordenar nem cortar.
 * Um bloco maior que a página inteira ocupa uma página sozinho (o renderizador decide o resto).
 */
export function paginate<T>(blocks: Block<T>[], opts: PaginateOptions<T> = {}): Block<T>[][] {
  const limit = opts.pageHeightMm ?? CONTENT_HEIGHT_MM;
  const pages: Block<T>[][] = [[]];
  let used = 0;

  for (const [i, block] of blocks.entries()) {
    let page = pages[pages.length - 1]!;
    const need = block.heightMm + (block.keepWithNext ? (blocks[i + 1]?.heightMm ?? 0) : 0);
    if (used + need > limit && page.length > 0) {
      pages.push([]);
      page = pages[pages.length - 1]!;
      used = 0;
      const header = block.repeatHeaderKey ? opts.headers?.[block.repeatHeaderKey] : undefined;
      if (header) {
        page.push(header);
        used += header.heightMm;
      }
    }
    page.push(block);
    used += block.heightMm;
  }
  return pages;
}
