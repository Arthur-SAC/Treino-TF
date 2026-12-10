import { describe, it, expect } from "vitest";
import { ALL_MEAL_PLANS, INITIAL_PLAN, PROTEINA_PISO_POR_REFEICAO, GORDURA_PISO_PCT } from "../../src/data/meal-plan-seed";
import { LISTAS_DE_TROCA, trocarLinha } from "../../src/lib/listas-de-troca";
import { variantDoDia } from "../../src/lib/meal-plan";
import { ROTEIRO_DOMINGO } from "../../src/data/marmita-domingo-seed";
import type { Meal, MealVariant } from "../../src/lib/db";

type Linha = Meal["foods"][number];

/** Todas as montagens de uma opção: cada linha com `troca` vira cada item do
 *  seu grupo; linha sem `troca` fica como está. É o espaço real de escolha
 *  dela no "Trocar" — a garantia que só vale para a montagem-padrão não é
 *  garantia nenhuma (foi assim que o buraco de proteína passou em 2026-08). */
function montagens(v: MealVariant): Linha[][] {
  return v.foods.reduce<Linha[][]>((acc, linha) => {
    const opcoes = linha.troca
      ? LISTAS_DE_TROCA.filter((i) => i.grupo === linha.troca!.grupo).map((i) => trocarLinha(linha, i))
      : [linha];
    return acc.flatMap((parcial) => opcoes.map((o) => [...parcial, o]));
  }, [[]]);
}

const soma = (linhas: Linha[]) => ({
  kcal: linhas.reduce((s, f) => s + f.kcal, 0),
  proteinG: linhas.reduce((s, f) => s + (f.proteinG ?? 0), 0),
  fatG: linhas.reduce((s, f) => s + (f.fatG ?? 0), 0),
});

const alvoDaOpcao = (targetKcal: number, v: MealVariant) => targetKcal + (v.verbaKcal ?? 0);

describe("cardápio em porções: qualquer montagem fecha o dia", () => {
  it("toda montagem de toda opção, em todo plano, fica a ±10% do alvo e no piso de proteína", () => {
    const violacoes = ALL_MEAL_PLANS.flatMap((plano) =>
      plano.slots.flatMap((slot) =>
        slot.variants.flatMap((v) =>
          montagens(v).map((m) => {
            const { kcal, proteinG } = soma(m);
            const alvo = alvoDaOpcao(slot.targetKcal, v);
            const piso = PROTEINA_PISO_POR_REFEICAO[slot.mealType];
            return {
              plano: plano.name,
              opcao: v.id,
              montagem: m.filter((f) => f.troca).map((f) => f.name).join(" + "),
              kcal,
              alvo,
              proteinG,
              piso,
              passa: Math.abs(kcal - alvo) / alvo <= 0.1 && proteinG >= piso,
            };
          }),
        ),
      ),
    ).filter((r) => !r.passa);
    expect(violacoes).toEqual([]);
  });

  // Pré-treino: ela come no carro às 16h e treina às 17h. Gordura atrasa o
  // esvaziamento gástrico, e a troca não pode reabrir o que a opção fechou.
  it("toda montagem do lanche, em todo plano, tem no máximo 5 g de gordura", () => {
    const pesadas = ALL_MEAL_PLANS.flatMap((plano) =>
      plano.slots
        .filter((s) => s.mealType === "lanche")
        .flatMap((slot) =>
          slot.variants.flatMap((v) =>
            montagens(v).map((m) => ({ plano: plano.name, opcao: v.id, fatG: soma(m).fatG })),
          ),
        ),
    ).filter((r) => r.fatG > 5);
    expect(pesadas).toEqual([]);
  });

  // O pior caso possível: a montagem mais magra de cada refeição, todas no
  // mesmo dia. Abaixo de ~20% das calorias em gordura a produção hormonal cai.
  it("a gordura do dia fica em 20% ou mais, somando a menor gordura possível de cada refeição", () => {
    const resultado = ALL_MEAL_PLANS.map((plano) => {
      const menorGordura = plano.slots.map((slot) =>
        Math.min(...slot.variants.flatMap((v) => montagens(v).map((m) => soma(m).fatG))),
      );
      const fatG = menorGordura.reduce((s, g) => s + g, 0);
      const pct = ((fatG * 9) / plano.kcalDaily) * 100;
      return { plano: plano.name, fatG, pct: Number(pct.toFixed(1)), passa: pct >= GORDURA_PISO_PCT };
    });
    expect(resultado.filter((r) => !r.passa)).toEqual([]);
  });

  // Resposta 5 dela (2026-12-10): 150–160 g. Acima de ~160 não acelera nada que
  // se veja e custa mais caro. 165 é a folga da montagem-padrão de cada dia.
  it("o dia-padrão de cada dia da semana dá entre 150 e 165 g de proteína", () => {
    const dias = [0, 1, 2, 3, 4, 5, 6].map((dia) => {
      const proteinG = INITIAL_PLAN.slots.reduce((s, slot) => {
        const v = variantDoDia(slot.variants, dia)!;
        return s + soma(v.foods).proteinG;
      }, 0);
      return { dia, proteinG, passa: proteinG >= 150 && proteinG <= 165 };
    });
    expect(dias.filter((d) => !d.passa)).toEqual([]);
  });
});

describe("forma do cardápio de déficit", () => {
  const todas = ALL_MEAL_PLANS.flatMap((p) => p.slots.flatMap((s) => s.variants.map((v) => ({ plano: p.name, v }))));

  // A verba de comer fora é do fim de semana. Uma opção de dia útil com verba
  // gastaria 100–150 kcal do déficit em silêncio, toda semana.
  it("verbaKcal só aparece em opção de fim de semana", () => {
    const erradas = todas
      .filter(({ v }) => v.verbaKcal !== undefined)
      .filter(({ v }) => !v.dias || v.dias.length === 0 || v.dias.some((d) => d !== 0 && d !== 6))
      .map(({ plano, v }) => `${plano} :: ${v.id}`);
    expect(erradas).toEqual([]);
  });

  it("a verba do café de fim de semana fica entre 100 e 150 e o total entre 550 e 600", () => {
    const cafe = INITIAL_PLAN.slots.find((s) => s.mealType === "cafe")!;
    const fds = cafe.variants.filter((v) => v.verbaKcal !== undefined);
    expect(fds.length).toBeGreaterThanOrEqual(1);
    for (const v of fds) {
      const total = cafe.targetKcal + v.verbaKcal!;
      expect({ id: v.id, verba: v.verbaKcal! >= 100 && v.verbaKcal! <= 150, total: total >= 550 && total <= 600 })
        .toEqual({ id: v.id, verba: true, total: true });
    }
  });

  it("o café de segunda a sexta tem exatamente 5 opções com dias", () => {
    const cafe = INITIAL_PLAN.slots.find((s) => s.mealType === "cafe")!;
    const diaUtil = cafe.variants.filter(
      (v) => v.dias && v.dias.length > 0 && v.dias.every((d) => d >= 1 && d <= 5),
    );
    expect(diaUtil).toHaveLength(5);
  });

  it("toda linha de todo plano tem grama maior que zero", () => {
    const zeradas = todas.flatMap(({ plano, v }) =>
      v.foods.filter((f) => !(f.qtyG > 0)).map((f) => `${plano} :: ${v.id} :: ${f.name}`),
    );
    expect(zeradas).toEqual([]);
  });

  // Uma fonte só: a linha-padrão de cada `troca` é o item da lista, nas
  // porções da linha. Se alguém digitar a grama à mão, a tela do "Trocar" e a
  // linha do cardápio passam a discordar sobre o mesmo alimento.
  it("toda linha com troca é a de um item da lista, nas porções da linha", () => {
    const soltas = INITIAL_PLAN.slots.flatMap((s) =>
      s.variants.flatMap((v) =>
        v.foods
          .filter((f) => f.troca)
          .filter((f) => {
            const doGrupo = LISTAS_DE_TROCA.filter((i) => i.grupo === f.troca!.grupo);
            return !doGrupo.some((i) => {
              const t = trocarLinha(f, i);
              return t.name === f.name && t.qtyG === f.qtyG && t.kcal === f.kcal && t.proteinG === f.proteinG && t.carbG === f.carbG && t.fatG === f.fatG;
            });
          })
          .map((f) => `${v.id} :: ${f.name}`),
      ),
    );
    expect(soltas).toEqual([]);
  });

  it("o almoço é 'Monte o seu', frango em dom/ter/qui/sáb e acém em seg/qua/sex", () => {
    const almoco = INITIAL_PLAN.slots.find((s) => s.mealType === "almoco")!;
    expect(almoco.targetKcal).toBe(630);
    expect(almoco.variants.every((v) => /monte o seu/i.test(v.label))).toBe(true);
    expect(almoco.variants.find((v) => /frango/i.test(v.label))?.dias).toEqual([0, 2, 4, 6]);
    expect(almoco.variants.find((v) => /ac[ée]m/i.test(v.label))?.dias).toEqual([1, 3, 5]);
  });

  it("o lanche vai no carro, frio, e o sanduíche de frango é o de segunda a sexta", () => {
    const lanche = INITIAL_PLAN.slots.find((s) => s.mealType === "lanche")!;
    expect(lanche.variants).toHaveLength(3);
    expect(variantDoDia(lanche.variants, 1)?.label).toMatch(/sandu[íi]che/i);
    for (const dia of [1, 2, 3, 4, 5]) expect(variantDoDia(lanche.variants, dia)?.id).toBe(variantDoDia(lanche.variants, 1)?.id);
    const textos = lanche.variants.map((v) => v.foods.map((f) => f.preparation ?? "").join(" ")).join(" ");
    expect(textos).toMatch(/pote com gelo reutilizável/i);
  });

  it("o jantar tem 5 opções rápidas e a sardinha continua terça e quinta", () => {
    const jantar = INITIAL_PLAN.slots.find((s) => s.mealType === "jantar")!;
    expect(jantar.targetKcal).toBe(620);
    expect(jantar.variants).toHaveLength(5);
    expect(jantar.variants.find((v) => /sardinha/i.test(v.label))?.dias).toEqual([2, 4]);
  });

  // Decisões dela: sem PTS e sem whey (2026-12-10), sem iogurte (2026-11-11).
  it("o déficit não tem soja texturizada, whey nem iogurte", () => {
    const textos = INITIAL_PLAN.slots.flatMap((s) =>
      s.variants.flatMap((v) => [...v.foods.map((f) => `${f.name} ${f.preparation ?? ""}`), ...v.ingredients.map((i) => i.item)]),
    );
    expect(textos.filter((t) => /soja texturizada|\bPTS\b|whey|iogurte/i.test(t))).toEqual([]);
  });

  // O roteiro de domingo é o que produz o lote: se ele ainda mandasse
  // hidratar soja, ela compraria e cozinharia algo que o cardápio não usa mais.
  it("o roteiro de domingo acompanha o cardápio: sem soja, com o macarrão do jantar de sardinha", () => {
    const texto = ROTEIRO_DOMINGO.map((e) => `${e.titulo} ${e.comoFazer} ${e.rende}`).join(" ");
    expect(texto).not.toMatch(/soja/i);
    expect(texto).toMatch(/macarrão/i);
    expect(texto).toMatch(/carne moída de acém/i);
  });

  // O peso cru do preparo segue a porção da linha (trocarLinha troca o {cru}).
  // O cuscuz de 1,5 porção do jantar-4 pede 47 g de flocão, não os 31 de uma.
  it("nenhum preparo do cardápio vaza o {cru} nem o cru de 1 porção numa linha escalada", () => {
    const vazados = ALL_MEAL_PLANS.flatMap((p) => p.slots.flatMap((s) => s.variants.flatMap((v) => v.foods)))
      .filter((f) => (f.preparation ?? "").includes("{cru}"));
    expect(vazados).toEqual([]);
    const jantar4 = INITIAL_PLAN.slots.find((s) => s.mealType === "jantar")!.variants.find((v) => v.id === "jantar-4")!;
    const cuscuz = jantar4.foods.find((f) => /cuscuz/i.test(f.name))!;
    expect(cuscuz.preparation).toContain("47 g de flocão");
    expect(cuscuz.preparation).not.toContain("31 g");
  });

  it("nenhum texto manda multiplicar", () => {
    const textos = ALL_MEAL_PLANS.flatMap((p) => p.slots.flatMap((s) => s.variants.flatMap((v) => v.foods.map((f) => `${f.name} ${f.preparation ?? ""}`))));
    expect(textos.filter((t) => /multiplique/i.test(t))).toEqual([]);
  });
});
