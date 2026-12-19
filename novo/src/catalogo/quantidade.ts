import type { Produto } from "./tipos";

/**
 * A quantidade de um produto contado em doses (`Produto.dose`, ex.: cápsula), como a tela mostra: "1 cápsula",
 * "2 cápsulas", número e palavra com espaço inquebrável. Produto sem dose: null, e a tela mostra gramas.
 */
export function quantidadeEmDoses(p: Pick<Produto, "dose"> | undefined, n: number): string | null {
  if (!p?.dose) return null;
  const inteiro = Math.round(n);
  return `${inteiro.toLocaleString("pt-BR")} ${inteiro === 1 ? p.dose.singular : p.dose.plural}`;
}
