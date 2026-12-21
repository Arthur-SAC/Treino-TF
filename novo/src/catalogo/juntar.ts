import type { Catalogo, Id, Instrucao } from "./tipos";

/** Um pedaço do catálogo (o de uma área do perfil); a coleção que a fatia não traz conta como vazia. */
export type Fatia = Partial<Catalogo>;

type Listas = Exclude<keyof Catalogo, "instrucoes">;
const LISTAS: readonly Listas[] = [
  "fases", "atributos", "itens", "exercicios", "treinos", "medidas", "produtos", "receitas", "cardapios", "areas", "murais", "trocas",
];

/**
 * O catálogo inteiro a partir das fatias: cada lista é a concatenação das listas das fatias, na ordem em que vêm;
 * as instruções são a união dos Records. A mesma instrução em duas fatias é erro (uma sobrescreveria a outra sem
 * ninguém ver). Ids repetidos nas listas ficam pro `validarCatalogo`, que já os acusa.
 */
export function juntar(...fatias: Fatia[]): Catalogo {
  const instrucoes: Record<Id, Instrucao> = {};
  for (const f of fatias) {
    for (const [id, ins] of Object.entries(f.instrucoes ?? {})) {
      if (Object.prototype.hasOwnProperty.call(instrucoes, id)) throw new Error(`Instrução duplicada entre fatias: "${id}"`);
      instrucoes[id] = ins;
    }
  }
  const listas = Object.fromEntries(LISTAS.map((k) => [k, fatias.flatMap((f) => (f[k] ?? []) as unknown[])]));
  return { ...(listas as Omit<Catalogo, "instrucoes">), instrucoes };
}
