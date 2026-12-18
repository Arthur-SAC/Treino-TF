import type { ItemRotina } from "../catalogo/tipos";

/** Pra onde o toque no item leva: a sessão do treino, a tela de medir ou a instrução do próprio item. */
export function rotaDoItem(item: ItemRotina): string {
  if (item.alvo?.tipo === "treino") return `/treino/${item.alvo.treino}`;
  if (item.alvo?.tipo === "medir") return "/medir";
  return `/item/${item.id}`;
}
