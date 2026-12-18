import type { Id } from "./tipos";

/** Ids que aparecem mais de uma vez na lista (cada um uma vez, na ordem em que repetem). */
export function duplicados(ids: Id[]): Id[] {
  const vistos = new Set<Id>();
  const repetidos = new Set<Id>();
  for (const id of ids) (vistos.has(id) ? repetidos : vistos).add(id);
  return [...repetidos];
}
