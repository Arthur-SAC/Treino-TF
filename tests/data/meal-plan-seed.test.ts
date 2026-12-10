import { describe, it, expect } from "vitest";
import { INITIAL_PLAN, ALL_MEAL_PLANS } from "../../src/data/meal-plan-seed";

describe("INITIAL_PLAN", () => {
  it("é um plano de déficit calibrado", () => {
    expect(INITIAL_PLAN.goal).toBe("deficit");
    expect(INITIAL_PLAN.kcalDaily).toBe(2200);
    // Cardápio econômico (2026-11-11): acima do alvo de 150-160, sem a folga
    // de ~190 que custava whey e iogurte.
    expect(INITIAL_PLAN.proteinG).toBeGreaterThanOrEqual(160);
  });

  it("tem 4 períodos, cada um com a contagem exata de variantes esperada (jantar 3, os demais 2), todas com ingredientes", () => {
    expect(INITIAL_PLAN.slots).toHaveLength(4);
    const types = INITIAL_PLAN.slots.map((s) => s.mealType);
    expect(types).toEqual(["cafe", "almoco", "lanche", "jantar"]);
    // Cardápio em porções (2026-12-10, spec §4.3): 5 cafés de dia útil + 2 de
    // fim de semana, almoço "Monte o seu" em 2, lanche no carro em 3 e as 5
    // opções de jantar rápido. Era { cafe: 2, almoco: 2, lanche: 2, jantar: 3 }.
    const expectedVariants: Record<string, number> = { cafe: 7, almoco: 2, lanche: 3, jantar: 5 };
    for (const slot of INITIAL_PLAN.slots) {
      expect(slot.variants.length).toBe(expectedVariants[slot.mealType]);
      for (const v of slot.variants) {
        expect(v.foods.length).toBeGreaterThan(0);
        expect(v.ingredients.length).toBeGreaterThan(0);
      }
    }
  });

  it("a variante 0 de cada período soma ~2200 kcal e ao menos 160g de proteína no dia", () => {
    let kcal = 0;
    let protein = 0;
    for (const slot of INITIAL_PLAN.slots) {
      for (const f of slot.variants[0].foods) {
        kcal += f.kcal;
        protein += f.proteinG ?? 0;
      }
    }
    // Mesma tolerância de 5% usada em tests/data/meal-plan-coerencia.test.ts.
    expect(kcal).toBeGreaterThanOrEqual(2090);
    expect(kcal).toBeLessThanOrEqual(2310);
    expect(protein).toBeGreaterThanOrEqual(160);
  });

  // As três opções do lanche têm que ser intercambiáveis: escolher a 2 em vez
  // da 1 não pode custar o dia. O caso que originou este teste foi um alimento
  // cujas kcal declaradas não batiam com os próprios macros e derrubava a opção
  // 2 pra 338 contra o alvo 350; a frente 5 tirou esse alimento do cardápio, e
  // a proteção contra o desvio continua.
  it("as opções do lanche ficam perto do alvo — trocar de opção não muda o dia", () => {
    const lanche = INITIAL_PLAN.slots.find((s) => s.mealType === "lanche")!;
    for (const v of lanche.variants) {
      const kcal = v.foods.reduce((s, f) => s + f.kcal, 0);
      expect({ opcao: v.label, dentroDoAlvo: Math.abs(kcal - lanche.targetKcal) <= 30, kcal })
        .toEqual({ opcao: v.label, dentroDoAlvo: true, kcal });
    }
  });

  // Generaliza a proteção que antes só existia pro lanche (teste acima, com
  // margem fixa de 30 kcal): as opções 4 e 5 do café passaram despercebidas
  // porque nada cobria a faixa calórica das OUTRAS refeições. Cobre os três
  // planos (déficit/manutenção/superávit) — o boost por fase soma o mesmo
  // kcal ao alvo e a cada variante, então a folga percentual só encolhe.
  it("toda variante de toda refeição, em todo plano, fica dentro de ±15% do targetKcal do seu slot", () => {
    const violacoes: Array<{ plano: string; refeicao: string; opcao: string; kcal: number; alvo: number; desvio: string }> = [];
    for (const plano of ALL_MEAL_PLANS) {
      for (const slot of plano.slots) {
        for (const v of slot.variants) {
          const kcal = v.foods.reduce((s, f) => s + f.kcal, 0);
          // Café de fim de semana: alvo do slot + a verba do dia (2026-12-10).
          const alvo = slot.targetKcal + (v.verbaKcal ?? 0);
          const desvio = Math.abs(kcal - alvo) / alvo;
          if (desvio > 0.15) {
            violacoes.push({
              plano: plano.name,
              refeicao: slot.mealType,
              opcao: v.label,
              kcal,
              alvo,
              desvio: `${(desvio * 100).toFixed(1)}%`,
            });
          }
        }
      }
    }
    expect(violacoes).toEqual([]);
  });

  // As opções 4 e 5 migraram do lanche com porção de lanche (~355-360 kcal,
  // 10-15g proteína) — 145 kcal e até 32g de proteína a menos que as outras
  // três (~470-550 kcal, 21-42g proteína) num slot calibrado pra 500 kcal.
  // Proteína é a alavanca que ela menos pode perder (construção de glúteo).
  it("as opções do café ficam parecidas em kcal, e nenhuma cai abaixo de 20g de proteína", () => {
    const cafe = INITIAL_PLAN.slots.find((s) => s.mealType === "cafe")!;
    for (const v of cafe.variants) {
      const kcal = v.foods.reduce((s, f) => s + f.kcal, 0);
      const protein = v.foods.reduce((s, f) => s + (f.proteinG ?? 0), 0);
      // O café de fim de semana conta a verba do dia no alvo (2026-12-10).
      const alvo = cafe.targetKcal + (v.verbaKcal ?? 0);
      expect({ opcao: v.label, dentroDoAlvo: Math.abs(kcal - alvo) / alvo <= 0.15, kcal })
        .toEqual({ opcao: v.label, dentroDoAlvo: true, kcal });
      expect({ opcao: v.label, proteinaOk: protein >= 20, protein }).toEqual({ opcao: v.label, proteinaOk: true, protein });
    }
  });

  it("defaultMeals é derivado das variantes 0", () => {
    expect(INITIAL_PLAN.defaultMeals).toHaveLength(4);
    expect(INITIAL_PLAN.defaultMeals[0]).toEqual(INITIAL_PLAN.slots[0].variants[0].foods);
  });

  // A semana montada (2026-11-10): o Hoje mostra a opção do dia e a lista de
  // compras conta por ela. Dia sem opção ou com duas deixaria as duas telas
  // sem resposta certa.
  it("cada dia da semana tem exatamente uma opção marcada em cada refeição", () => {
    const furos: string[] = [];
    for (const slot of INITIAL_PLAN.slots) {
      for (let dia = 0; dia < 7; dia++) {
        const n = slot.variants.filter((v) => v.dias?.includes(dia)).length;
        if (n !== 1) furos.push(`${slot.mealType} dia ${dia}: ${n}`);
      }
    }
    expect(furos).toEqual([]);
  });

  it("a semana respeita os limites: carne vermelha até 3x, sardinha ao menos 2x, atum sem dia fixo", () => {
    const todas = INITIAL_PLAN.slots.flatMap((s) => s.variants);
    const dias = (re: RegExp) => todas.filter((v) => re.test(v.label)).reduce((n, v) => n + (v.dias?.length ?? 0), 0);
    expect(dias(/carne mo[íi]da|patinho/i)).toBeLessThanOrEqual(3);
    expect(dias(/sardinha/i)).toBeGreaterThanOrEqual(2);
    expect(dias(/atum/i)).toBe(0);
  });

  // Sem a soja desde 2026-12-10 (decisão dela); o frango desfiado faz o papel.
  it("carne moída de acém nos dias de perna (seg, qua, sex)", () => {
    const almoco = INITIAL_PLAN.slots.find((s) => s.mealType === "almoco")!;
    expect(almoco.variants.find((v) => /carne mo[íi]da/i.test(v.label))?.dias).toEqual([1, 3, 5]);
  });

  // Cardápio econômico (2026-11-11), pedido dela por dinheiro: whey e iogurte
  // eram os itens mais caros por grama de proteína. Se voltarem, que seja por
  // decisão dela, não por descuido.
  it("o déficit não depende de whey nem de iogurte", () => {
    const itens = INITIAL_PLAN.slots.flatMap((s) => s.variants.flatMap((v) => v.ingredients.map((i) => i.item)));
    expect(itens.filter((i) => /whey|iogurte/i.test(i))).toEqual([]);
  });
});
