import type { Atributo, Catalogo, Id, IdMedida, Instrucao, ItemRotina, Medida } from "./tipos";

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

export interface Guia { id: Id; titulo: string; instrucao: Instrucao; atributo: Atributo }

/**
 * Os guias dos atributos `ids` (todos, sem `ids`), na ordem dos atributos e de `Atributo.guias`. O guia que dois
 * atributos dividem sai uma vez, com o primeiro; o que não tem instrução ou título (o validador acusa) fica de fora.
 */
export function guiasDosAtributos(c: Catalogo, ids?: readonly Id[]): Guia[] {
  const atributos = ids ? ids.flatMap((id) => c.atributos.filter((a) => a.id === id)) : c.atributos;
  const vistos = new Set<Id>();
  const guias: Guia[] = [];
  for (const atributo of atributos) {
    for (const id of atributo.guias ?? []) {
      const instrucao = c.instrucoes[id];
      const titulo = instrucao?.titulo?.trim();
      if (!titulo || vistos.has(id)) continue;
      vistos.add(id);
      guias.push({ id, titulo, instrucao, atributo });
    }
  }
  return guias;
}
