import { refeicoesDaSemana } from "../lista/compras";
import { diaSemana, semanaISO } from "../rotina/data";
import { noiteLivre, type AncoraFimDeSemana } from "../rotina/fim-de-semana";
import type { Catalogo, Id, Momento, Receita } from "./tipos";

// O cardápio de UM dia, em cima da derivação da semana da E5 (`refeicoesDaSemana`): o A/B e o rodízio são os de lá,
// nada de regra nova de fim de semana aqui. Puro: a data e a âncora vêm de quem chama.

export interface RefeicaoDoDia {
  receitas: { receita: Receita; porcoes: number; casal?: number /* Refeicao.porcoesCasal, só quando há */ }[];
  livre: boolean; // jantar da noite livre (sexta): sem prato e sem grama
}

/**
 * O cru que vai pra panela (Task 26: o mesmo sentido de "na panela" em toda tela de comida e na revisão): a receita
 * inteira quando a refeição pede até as porções que a receita rende; quando pede mais, a panela cresce junto, pra o "no
 * prato" nunca passar do que foi cozido. A refeição são as porções dela mais as da casa (`porcoesCasal`): a mesma
 * conta da compra (`lista/compras.ts`), pra a panela nunca ser menor que o que foi comprado.
 */
export function gramasNaPanela(gramasDaReceita: number, porcoesDaReceita: number, porcoesDela: number, porcoesCasal = 0): number {
  return gramasDaReceita * Math.max(1, (porcoesDela + porcoesCasal) / porcoesDaReceita);
}

const jantarLivre = (data: string, momento: Momento) => momento === "jantar" && noiteLivre(data);

/** O que ela come em `data` no `momento`, com as porções dela (a receita da semana já resolvida: A/B e rodízio). */
export function refeicaoDoDia(c: Catalogo, faseId: Id, data: string, momento: Momento, ancora: AncoraFimDeSemana): RefeicaoDoDia {
  if (jantarLivre(data, momento)) return { receitas: [], livre: true };
  const dia = diaSemana(data);
  const receitas = refeicoesDaSemana(c, faseId, semanaISO(data), ancora)
    .filter((r) => r.dia === dia && r.refeicao.momento === momento)
    .map((r) => ({ receita: r.receita, porcoes: r.refeicao.porcoes, ...(r.refeicao.porcoesCasal ? { casal: r.refeicao.porcoesCasal } : {}) }));
  return { receitas, livre: false };
}

/** Kcal e proteína do dia todo pelas porções dela; `livre` quando o dia tem a noite livre (o jantar não entra). */
export function totaisDoDia(c: Catalogo, faseId: Id, data: string, ancora: AncoraFimDeSemana): { kcal: number; proteina: number; livre: boolean } {
  const dia = diaSemana(data);
  let kcal = 0;
  let proteina = 0;
  for (const { refeicao, receita, dia: d } of refeicoesDaSemana(c, faseId, semanaISO(data), ancora)) {
    if (d !== dia || jantarLivre(data, refeicao.momento)) continue;
    kcal += receita.kcalPorcao * refeicao.porcoes;
    proteina += receita.proteinaPorcao * refeicao.porcoes;
  }
  return { kcal, proteina, livre: noiteLivre(data) };
}
