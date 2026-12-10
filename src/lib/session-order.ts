import type { WorkoutTemplate } from "./db";
import type { ModoCaminhada } from "./objetivo";

type TplEx = WorkoutTemplate["exercises"][number];

/** Ordena os exercícios da sessão respeitando as âncoras. O aquecimento sempre
 *  abre e os blocos `final` e `alongamento` (nessa ordem) sempre fecham, na ordem autorada; só os blocos do
 *  miolo (máquina e solo) trocam de lugar, para quando a academia está
 *  ocupada. O `final` hoje é o cardio leve pós-treino da fase 1 (2026-11-04).
 *
 *  A ordem PADRÃO do miolo (soloPrimeiro = false) não é fixa — ela segue a
 *  ordem em que os blocos aparecem no array autorado (o bloco cujo primeiro
 *  exercício vem antes, sai primeiro). `soloPrimeiro = true` inverte essa
 *  ordem natural. Assim quem autora o template escolhe a ordem padrão só
 *  escrevendo os exercícios na ordem certa, sem precisar máquina-antes-de-solo
 *  como convenção fixa. */
export function ordenarPorBloco(exercises: TplEx[], soloPrimeiro: boolean): TplEx[] {
  const aquecimento = exercises.filter((e) => e.block === "aquecimento");
  const maquina = exercises.filter((e) => e.block === "maquina");
  const solo = exercises.filter((e) => e.block === "solo");
  const final = exercises.filter((e) => e.block === "final");
  const alongamento = exercises.filter((e) => e.block === "alongamento");
  const semBloco = exercises.filter((e) => !e.block);
  if (semBloco.length === exercises.length) return exercises; // template antigo, sem blocos

  const primeiroIndiceMaquina = exercises.findIndex((e) => e.block === "maquina");
  const primeiroIndiceSolo = exercises.findIndex((e) => e.block === "solo");
  const maquinaPrimeiroNaAutoria =
    primeiroIndiceSolo < 0 || (primeiroIndiceMaquina >= 0 && primeiroIndiceMaquina < primeiroIndiceSolo);
  const maquinaPrimeiro = soloPrimeiro ? !maquinaPrimeiroNaAutoria : maquinaPrimeiroNaAutoria;

  const miolo = maquinaPrimeiro ? [...maquina, ...solo] : [...solo, ...maquina];
  return [...aquecimento, ...semBloco, ...miolo, ...final, ...alongamento];
}

/** Versão curta da sessão pros dias apertados: o aquecimento e os 2 primeiros
 *  itens do miolo, na ordem recebida (já reordenada por `ordenarPorBloco`).
 *  Fica sem `final` e sem `alongamento` de propósito: é o que cabe no tempo
 *  que sobrou. Item sem bloco conta como miolo, pra template antigo não
 *  virar sessão vazia. */
export function soEssencial(items: TplEx[]): TplEx[] {
  const aquecimento = items.filter((e) => e.block === "aquecimento");
  const miolo = items.filter((e) => e.block !== "aquecimento" && e.block !== "final" && e.block !== "alongamento");
  return [...aquecimento, ...miolo.slice(0, 2)];
}

export const CARDIO_POS_TREINO = "cardio-pos-treino";

/** Minutos do cardio pós-treino por dia da semana (1 = segunda). Terça e
 *  quinta são os dias de SUPERIOR (sem carga nas pernas) e ganham 20 min;
 *  segunda, quarta e sexta são os dias de INFERIOR, sessões longas de perna,
 *  e ficam em 10 (resposta C4 (b), 2026-12-10). */
export const CARDIO_MIN_POR_DIA: Readonly<Record<1 | 2 | 3 | 4 | 5, 10 | 20>> = { 1: 10, 2: 20, 3: 10, 4: 20, 5: 10 };

/** O cardio pós-treino some só quando o dia já tem cardio próprio: a caminhada
 *  (a pé) e a esteira. No carro ele É o cardio do dia útil; na pausa da
 *  caminhada ele continua, porque sem a caminhada é o único cardio que sobra.
 *  Somar 10-20 min em cima de uma caminhada ou esteira passaria do que o plano
 *  daquele modo pede. */
export function cardioPosTreinoNoModo(exercises: TplEx[], modo: ModoCaminhada): TplEx[] {
  return modo === "caminhada" || modo === "esteira" ? exercises.filter((e) => e.exerciseId !== CARDIO_POS_TREINO) : exercises;
}
