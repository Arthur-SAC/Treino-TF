import type { Catalogo, Id, IdMedida, ItemRotina, Medida } from "./tipos";

/** O item da rotina que abre esse treino (o `alvo` aponta pra ele), ou undefined se nenhum aponta. */
export function itemDoTreino(c: Catalogo, treinoId: Id): ItemRotina | undefined {
  return c.itens.find((i) => i.alvo?.tipo === "treino" && i.alvo.treino === treinoId);
}

/** A medida `id` do catálogo. Lança se ela não existe (o validarPerfil exige todas as do vocabulário). */
export function medidaDoCatalogo(c: Catalogo, id: IdMedida): Medida {
  const medida = c.medidas.find((m) => m.id === id);
  if (!medida) throw new Error(`Medida "${id}" não está no catálogo`);
  return medida;
}
