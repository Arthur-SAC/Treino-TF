import type { WorkoutTemplate } from "./db";
import type { ModoCaminhada } from "./objetivo";
import { cardioPosTreinoNoModo } from "./session-order";

// Estimador de duração. Existe porque os `durationMin` eram escritos à mão e
// derivavam (v-qua dizia 54, levava ~30). Não é cronômetro: é uma régua
// estável para travar "≤ 60 min" e o número que a tela anuncia.
// Premissas: 3 s por repetição; "cada" dobra (um lado e depois o outro);
// carregamento em metros ≈ 30 s; 1 min de troca/ajuste por exercício.
const SEG_POR_REP = 3;
const SEG_CARREGAMENTO = 30;
const SEG_TROCA = 60;
const SEG_SEM_NUMERO = 30;
// Preparação do primeiro exercício pesado: 2 séries leves (12 e 6 reps, 3 s por
// rep) com 60 s de descanso cada. Fica fora do alvo do exercício porque não é
// registrada, mas gasta tempo de verdade.
export const SEG_PREPARACAO = (12 + 6) * SEG_POR_REP + 2 * 60;

const maior = (m: RegExpMatchArray) => Number(m[2] ?? m[1]);

export function segundosDeTrabalho(repsTarget: string): number {
  const r = repsTarget.toLowerCase();
  const min = r.match(/(\d+)(?:\s*-\s*(\d+))?\s*min/);
  if (min) return maior(min) * 60;
  const seg = r.match(/(\d+)(?:\s*-\s*(\d+))?\s*s\b/);
  if (seg) return maior(seg);
  if (/\d+\s*m\b/.test(r)) return SEG_CARREGAMENTO;
  const reps = r.match(/(\d+)(?:\s*-\s*(\d+))?/);
  if (!reps) return SEG_SEM_NUMERO;
  return maior(reps) * SEG_POR_REP * (/cada/.test(r) ? 2 : 1);
}

const segundosDoItem = (e: WorkoutTemplate["exercises"][number]) =>
  e.sets * (segundosDeTrabalho(e.repsTarget) + e.restSec) + SEG_TROCA;

export function estimarDuracaoMin(t: Pick<WorkoutTemplate, "exercises">): number {
  const seg = t.exercises.reduce(
    (acc, e) => acc + segundosDoItem(e) + (e.preparacao ? SEG_PREPARACAO : 0),
    0,
  );
  // Soma em segundos e só arredonda no fim, senão cada parcela perde meio minuto.
  return Math.round(seg / 60);
}

/** Só o miolo (máquina e solo), sem a preparação: é a régua do teto de 60 min
 *  do bloco de força (decisão C1, 2026-12-10). O número anunciado da sessão é
 *  `estimarDuracaoMin`, que soma aquecimento, preparação e alongamento. */
export function estimarMioloMin(t: Pick<WorkoutTemplate, "exercises">): number {
  const seg = t.exercises
    .filter((e) => e.block === "maquina" || e.block === "solo")
    .reduce((acc, e) => acc + segundosDoItem(e), 0);
  return Math.round(seg / 60);
}

/** Duração da lista que o modo de fato serve: o `durationMin` do template conta
 *  o cardio pós-treino, mas a caminhada e a esteira tiram esse item da sessão
 *  (`cardioPosTreinoNoModo`). Anunciar ou salvar 10-20 min a mais do que ela vai
 *  fazer distorce o "~N min" da tela e o que fica no histórico. */
export function duracaoDoModoMin(t: Pick<WorkoutTemplate, "exercises">, modo: ModoCaminhada): number {
  return estimarDuracaoMin({ exercises: cardioPosTreinoNoModo(t.exercises, modo) });
}
