import type { WorkoutTemplate } from "../lib/db";
import { ENTRADA_TEMPLATES } from "./entrada-seed";
import { WORKOUT_PLAN } from "./workout-plan-seed";
import { CYCLE_TEMPLATES, CYCLE_TO_GOAL, type CycleId } from "./cycles-seed";
import { CARDIO_POS_TREINO, CARDIO_MIN_POR_DIA } from "../lib/session-order";

/** Acelerador da fase 1 (pedido dela em 2026-11-04): todo treino de déficit
 *  fecha com cardio leve de 10 ou 20 min conforme o dia (CARDIO_MIN_POR_DIA). Na construção e na manutenção não — lá
 *  a balança sobe de propósito. Somado aqui, e não à mão em cada template,
 *  pra nenhum ciclo de déficit ficar de fora. */
function comCardioPosTreino(t: WorkoutTemplate): WorkoutTemplate {
  if (CYCLE_TO_GOAL[t.cycle as CycleId] !== "deficit") return t;
  if (t.exercises.some((e) => e.exerciseId === CARDIO_POS_TREINO)) return t;
  const min = CARDIO_MIN_POR_DIA[t.dayOfWeek as 1 | 2 | 3 | 4 | 5];
  // Sem dia de semana conhecido não há tempo a prescrever.
  if (!min) return t;
  // O cardio vem ANTES do alongamento: alongar é o que fecha a sessão. Se o
  // template ainda não tem alongamento, o cardio fica por último.
  const i = t.exercises.findIndex((e) => e.block === "alongamento");
  const cardio = { exerciseId: CARDIO_POS_TREINO, sets: 1, repsTarget: `${min}min`, restSec: 0, block: "final" as const };
  const exercises = i < 0 ? [...t.exercises, cardio] : [...t.exercises.slice(0, i), cardio, ...t.exercises.slice(i)];
  return { ...t, durationMin: t.durationMin + min, exercises };
}

/** Todos os templates de treino do app, na ordem dos ciclos: Entrada (3
 *  semanas) → Adaptação → variação/hipertrofia/refinamento/manutenção.
 *  Fonte única pra quem precisa gravar ou varrer o plano inteiro — o seed
 *  repetia os três laços em três blocos e era fácil esquecer um. */
export const ALL_TEMPLATES: WorkoutTemplate[] = [
  ...ENTRADA_TEMPLATES,
  ...WORKOUT_PLAN,
  ...CYCLE_TEMPLATES,
].map(comCardioPosTreino);
