import type { Meal, MealSlot, MealPlan, MealVariant } from "./db";
import { db } from "./db";
import { getSetting } from "./settings-helpers";
import { CYCLE_TO_GOAL, type CycleId } from "../data/cycles-seed";

/** Deriva `defaultMeals` (uma lista de foods por período) da variante 0 de cada slot. */
export function deriveDefaultMeals(slots: MealSlot[]): Meal["foods"][] {
  return slots.map((slot) => slot.variants[0]?.foods ?? []);
}

/** Qual variante do slot corresponde à refeição já gravada no dia. A refeição
 *  guarda `variantId`: é ele que decide (as linhas podem ter sido trocadas).
 *  Registro antigo, sem `variantId`, cai na comparação exata do conteúdo. */
export function variantEscolhida(variants: MealVariant[], meal: Meal | undefined): MealVariant | undefined {
  if (!meal) return undefined;
  if (meal.variantId) {
    const porId = variants.find((v) => v.id === meal.variantId);
    if (porId) return porId;
  }
  return variants.find((v) => JSON.stringify(v.foods) === JSON.stringify(meal.foods));
}

/** A opção que o cardápio marca para este dia da semana (0 = domingo). Sem
 *  opção com `dias` cobrindo o dia, cai na recomendada e, por fim, na primeira
 *  — instalações com plano antigo continuam iguais. */
export function variantDoDia(variants: MealVariant[], dayOfWeek: number): MealVariant | undefined {
  return variants.find((v) => v.dias?.includes(dayOfWeek)) ?? variants.find((v) => v.recomendada) ?? variants[0];
}

const DIA_CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "seg · qua · sex", "todo dia" ou null (opção sem dia fixo). Segunda primeiro,
 *  que é como ela pensa a semana. */
export function diasDaOpcao(v: MealVariant): string | null {
  if (!v.dias || v.dias.length === 0) return null;
  if (v.dias.length === 7) return "todo dia";
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => v.dias!.includes(d)).map((d) => DIA_CURTO[d]).join(" · ");
}

/** Rótulo legível do selo de esforço — compartilhado entre RecipeModal e
 *  MealPlanView pra evitar duas telas com o mesmo dado descrito de dois
 *  jeitos diferentes. */
export const EFFORT_LABEL: Record<NonNullable<MealVariant["effort"]>, string> = {
  "zero-preparo": "zero preparo",
  "5-min": "pronto em 5 min",
  "air-fryer": "air fryer",
  "lote-domingo": "do lote de domingo",
};

/** Cintura a partir da qual o superávit calórico passa a fazer sentido.
 *  Acima disso, superávit deposita gordura abdominal — que é justamente a
 *  métrica-rei e hoje o ponto mais largo do corpo. Com o percentual de gordura
 *  atual e sendo iniciante, o glúteo cresce em manutenção (recomposição). */
export const CINTURA_LIBERA_SUPERAVIT_CM = 88;

/** Meta nutricional da fase. Só a hipertrofia é condicional: ela pediria
 *  superávit, mas só o recebe se a cintura já estiver abaixo do limiar.
 *  Sem medição (`null`), assume o caminho conservador. */
export function resolveGoal(
  cycle: CycleId,
  cinturaCm: number | null,
): "deficit" | "manutencao" | "superavit" {
  const base = CYCLE_TO_GOAL[cycle] ?? "deficit";
  if (base !== "superavit") return base;
  if (cinturaCm === null) return "manutencao";
  return cinturaCm <= CINTURA_LIBERA_SUPERAVIT_CM ? "superavit" : "manutencao";
}

/** Cintura da medição mais recente que a tenha registrado, ou null. */
export async function getLatestWaist(): Promise<number | null> {
  const todas = await db.measurements.orderBy("date").reverse().toArray();
  const comCintura = todas.find((m) => typeof m.waistCm === "number" && m.waistCm > 0);
  return comCintura?.waistCm ?? null;
}

/** Plano alimentar da fase atual. Cai no primeiro plano se não achar a meta
 *  (retrocompat com instalações de plano único). */
export async function getActiveMealPlan(): Promise<MealPlan | undefined> {
  const cycle = await getSetting("activeCycle");
  const goal = resolveGoal(cycle as CycleId, await getLatestWaist());
  const all = await db.mealPlans.toArray();
  return all.find((p) => p.goal === goal) ?? all[0];
}
