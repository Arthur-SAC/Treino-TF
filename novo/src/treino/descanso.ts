// Descanso entre séries: uma contagem (rotina/contagem.ts, dona única) com a linha que o originou.
// Puro: o instante entra como parâmetro; quem chama lê de agoraMs().
import type { Id } from "../catalogo/tipos";
import { iniciarContagem, type Contagem } from "../rotina/contagem";

export interface Descanso extends Contagem {
  /** A linha cujo check iniciou o descanso: por prescrição (chave da linha no banco), não pelo exercício feito. */
  origem: { prescricao: Id; ordem: number };
}

export function iniciarDescanso(agora: number, segundos: number, origem: Descanso["origem"]): Descanso {
  return { ...iniciarContagem(agora, segundos), origem };
}
