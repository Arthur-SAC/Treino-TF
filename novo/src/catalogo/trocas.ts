import type { AlimentoDeTroca, Catalogo, GrupoDeTroca, Id, Receita } from "./tipos";

// As listas de troca (lote 5). Puro: o dia e os limites vêm de quem chama. A troca é só consulta: nada aqui muda o
// cardápio salvo nem a compra.

/** O piso de proteína e o teto de kcal do dia, por fase, que nenhuma troca oferecida pode quebrar. */
export interface LimitesDeTroca {
  proteinaMin: number; // g por dia
  kcalMax: Readonly<Record<Id, number>>; // por fase; fase fora daqui não oferece troca
}

export interface OpcaoDeTroca {
  grupo: GrupoDeTroca;
  alimento: AlimentoDeTroca;
  nome: string;
  /** As gramas da troca = as do ingrediente × fator (o cru da receita, o do prato e o da panela, todos na mesma razão). */
  fator: number;
  /** O dia inteiro com esta troca (e só ela). */
  kcalDia: number;
  proteinaDia: number;
}

/** O nome visível do alimento: o do produto, quando é um; senão, o dele. */
export function nomeDoAlimento(c: Catalogo, a: AlimentoDeTroca): string {
  if (a.produto !== undefined) return c.produtos.find((p) => p.id === a.produto)?.nome ?? a.produto;
  return a.nome ?? "";
}

/** O grupo e o alimento do ingrediente nesta receita; nada se o produto não está em grupo ou a receita está fora dele. */
export function grupoDoIngrediente(c: Catalogo, receita: Id, produto: Id): { grupo: GrupoDeTroca; alimento: AlimentoDeTroca } | undefined {
  for (const grupo of c.trocas ?? []) {
    const alimento = grupo.alimentos.find((a) => a.produto === produto);
    if (alimento) return grupo.foraDe?.includes(receita) ? undefined : { grupo, alimento };
  }
  return undefined;
}

/**
 * As trocas de um ingrediente na refeição de um dia: os outros alimentos do mesmo grupo, cada um com o fator das
 * gramas e o dia que fica com a troca. Só sai a troca que mantém o dia com proteína ≥ `proteinaMin` e kcal ≤ o teto
 * da fase. Pelo delta: se o dia já está fora de um limite, a troca que não piora aquele lado (proteína que sobe ou fica,
 * kcal que desce ou fica) não é escondida por ele. Sem limites (ou fase sem teto), nada sai. Cada troca é conferida
 * sozinha: duas no mesmo dia somam. O ingrediente é único na receita (o `validarLista` recusa produto repetido). `dia`: kcal e proteína do dia sem troca (`totaisDoDia`);
 * `porcoesDela`: as porções da receita que ela come (`Refeicao.porcoes`).
 */
export function trocasDoIngrediente(
  c: Catalogo,
  limites: LimitesDeTroca | undefined,
  faseId: Id,
  dia: { kcal: number; proteina: number },
  receita: Receita,
  produto: Id,
  porcoesDela: number,
): OpcaoDeTroca[] {
  const teto = limites?.kcalMax[faseId];
  if (!limites || teto === undefined) return [];
  const achado = grupoDoIngrediente(c, receita.id, produto);
  const ing = receita.ingredientes.find((i) => i.produto === produto);
  if (!achado || !ing) return [];
  const { grupo, alimento: original } = achado;
  // As porções do grupo que ela come: o cru dela ÷ o cru de uma porção.
  const porcoes = (ing.gramas * porcoesDela) / receita.porcoes / original.gramas;
  return grupo.alimentos.flatMap((a) => {
    if (a === original) return [];
    const dKcal = porcoes * (a.kcal - original.kcal);
    const dProteina = porcoes * (a.proteina - original.proteina);
    const kcalDia = dia.kcal + dKcal;
    const proteinaDia = dia.proteina + dProteina;
    if (kcalDia > teto && dKcal > 0) return [];
    if (proteinaDia < limites.proteinaMin && dProteina < 0) return [];
    return [{ grupo, alimento: a, nome: nomeDoAlimento(c, a), fator: a.gramas / original.gramas, kcalDia, proteinaDia }];
  });
}
