export type LinhaCarrinho = { produto_id: string; quantidade: number };

/** Quantidade de cada produto no carrinho; produtos sem quantidade positiva ficam de fora. */
export function mapaQuantidades(linhas: readonly LinhaCarrinho[] | null | undefined): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const l of linhas ?? []) {
    const n = Number(l.quantidade);
    if (!Number.isFinite(n) || n <= 0) continue;
    mapa.set(l.produto_id, (mapa.get(l.produto_id) ?? 0) + n);
  }
  return mapa;
}
