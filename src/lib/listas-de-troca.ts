// Listas de troca em gramas. O cardápio vira receita em porções e cada linha
// de comida pode ser trocada por um equivalente do mesmo grupo. A lógica é pura
// (sem Dexie, sem React) para ser testada sem o app; os itens ficam no seed.
import type { Ingredient, Meal } from "./db";

export type GrupoTroca = "proteina-magra" | "proteina-gorda" | "carbo" | "gordura" | "fruta";

/** Valores de UMA porção. A linha do cardápio multiplica por `troca.porcoes`. */
export interface ItemDeTroca {
  id: string;
  grupo: GrupoTroca;
  nome: string;
  gramas: number;
  /** Medida de casa em pt-BR, para quando ela não estiver com a balança. */
  medida: string;
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  /** Texto de preparo. `{cru}` vira o peso cru (o do ingrediente) NA PORÇÃO
   *  DA LINHA: ela pesa a comida, e "31 g de flocão" escrito pra 1 porção fica
   *  errado numa linha de 1,5. Nunca escrever a grama crua à mão aqui. */
  preparation: string;
  /** Entra na lista de compras com o mesmo shape do resto do cardápio. */
  ingrediente: Ingredient;
  /** Teto de vezes por semana (atum: mercúrio). */
  maxPorSemana?: number;
}

/** Referência por porção. Os itens se ajustam a ela pela GRAMA — a referência
 *  é o que mantém o dia fechando, então nunca se mexe nela para caber um item. */
export const REFERENCIA_DO_GRUPO: Record<GrupoTroca, { kcal: number; proteinG: number }> = {
  "proteina-magra": { kcal: 120, proteinG: 21 },
  "proteina-gorda": { kcal: 200, proteinG: 20 },
  carbo: { kcal: 140, proteinG: 3 },
  gordura: { kcal: 45, proteinG: 0 },
  fruta: { kcal: 60, proteinG: 1 },
};

export { LISTAS_DE_TROCA } from "../data/listas-de-troca-seed";

type Linha = Meal["foods"][number];

/** Opções de troca da linha: só do grupo dela (ovo nunca aparece numa linha
 *  magra, senão a gordura do dia estoura). Os alimentos que ela já comprou
 *  (`naLista`, pelo nome do ingrediente) vêm primeiro: trocar por algo que já
 *  está na geladeira é a troca que não custa nada. */
export function opcoesDaLinha(
  food: Linha,
  itens: readonly ItemDeTroca[],
  naLista?: Set<string>,
): ItemDeTroca[] {
  if (!food.troca) return [];
  const doGrupo = itens.filter((i) => i.grupo === food.troca!.grupo);
  if (!naLista || naLista.size === 0) return doGrupo;
  const comprados = doGrupo.filter((i) => naLista.has(i.ingrediente.item));
  const resto = doGrupo.filter((i) => !naLista.has(i.ingrediente.item));
  return [...comprados, ...resto];
}

/** A linha com o item no lugar. Preserva `troca` (grupo e porções): trocar o
 *  alimento não muda o tamanho da porção que a receita pede. Gramas e macros
 *  saem inteiros (ela pesa na balança, ninguém lê "157,5 g"), e o nome leva a
 *  grama já escalada, no mesmo estilo do cardápio: "Arroz cozido (110g)". */
export function trocarLinha(food: Linha, item: ItemDeTroca): Linha {
  const p = food.troca?.porcoes ?? 1;
  const qtyG = Math.round(item.gramas * p);
  // Óleo é medido em ml (o cardápio também guarda ml em qtyG); a unidade certa
  // no nome evita "5g de óleo".
  const unidade = item.ingrediente.unit === "ml" ? "ml" : "g";
  return {
    ...food,
    name: `${item.nome} (${qtyG}${unidade})`,
    qtyG,
    kcal: Math.round(item.kcal * p),
    proteinG: Math.round(item.proteinG * p),
    carbG: Math.round(item.carbG * p),
    fatG: Math.round(item.fatG * p),
    // O peso cru acompanha as porções: mesma conta da lista de compras.
    preparation: item.preparation.split("{cru}").join(String(ingredienteDaLinha(item, p).qty)),
    troca: food.troca,
  };
}

/** Medida de casa só na porção cheia: escalada ("1 colher" x 1,5) vira
 *  chute, e aí a grama é a verdade. */
export function medidaDaLinha(item: ItemDeTroca, porcoes: number): string | null {
  return porcoes === 1 ? item.medida : null;
}

/** Ingrediente da lista de compras na quantidade da linha: g e ml inteiros,
 *  "un" com no máximo uma casa decimal. */
export function ingredienteDaLinha(item: ItemDeTroca, porcoes: number): Ingredient {
  const bruto = item.ingrediente.qty * porcoes;
  const qty = item.ingrediente.unit === "un" ? Math.round(bruto * 10) / 10 : Math.round(bruto);
  return { ...item.ingrediente, qty };
}

/** O que a tela desenha de uma refeição: ou um subtítulo, ou uma linha (com o
 *  índice dela em `foods`, que é o que o botão "Trocar" usa). Só tem
 *  subtítulos quando alguma linha vai na panela: "No prato" primeiro, "Na
 *  panela" depois. Sem linha de panela, é a lista de sempre, sem subtítulo. */
export type EntradaDaRefeicao<F> =
  | { tipo: "titulo"; texto: "No prato" | "Na panela" }
  | { tipo: "linha"; food: F; j: number };

export function agruparPratoEPanela<F extends { ondeVai?: "panela" }>(foods: F[]): EntradaDaRefeicao<F>[] {
  const linhas = foods.map((food, j) => ({ tipo: "linha" as const, food, j }));
  if (!foods.some((f) => f.ondeVai === "panela")) return linhas;
  return [
    { tipo: "titulo", texto: "No prato" },
    ...linhas.filter((l) => l.food.ondeVai !== "panela"),
    { tipo: "titulo", texto: "Na panela" },
    ...linhas.filter((l) => l.food.ondeVai === "panela"),
  ];
}
