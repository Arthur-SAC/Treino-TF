import { describe, it, expect } from "vitest";
import { opcoesDaLinha, trocarLinha, medidaDaLinha, ingredienteDaLinha, LISTAS_DE_TROCA, type ItemDeTroca } from "../../src/lib/listas-de-troca";
import type { Meal } from "../../src/lib/db";

type Food = Meal["foods"][number];
const linhaMagra: Food = {
  name: "Frango grelhado", qtyG: 70, kcal: 116, proteinG: 22, carbG: 0, fatG: 3,
  troca: { grupo: "proteina-magra", porcoes: 1 },
};

describe("opcoesDaLinha", () => {
  it("devolve só o grupo da linha — magra não traz ovo", () => {
    const ops = opcoesDaLinha(linhaMagra, LISTAS_DE_TROCA);
    expect(ops.length).toBeGreaterThan(0);
    expect(ops.every((i) => i.grupo === "proteina-magra")).toBe(true);
    expect(ops.some((i) => /ovo/i.test(i.nome))).toBe(false);
  });
  it("linha sem troca não tem opções", () => {
    const { troca: _t, ...sem } = linhaMagra;
    expect(opcoesDaLinha(sem as Food, LISTAS_DE_TROCA)).toEqual([]);
  });
  it("os comprados (naLista, pelo ingrediente.item) vêm primeiro, sem perder ninguém", () => {
    const todos = opcoesDaLinha(linhaMagra, LISTAS_DE_TROCA);
    const ultimo = todos[todos.length - 1];
    const ops = opcoesDaLinha(linhaMagra, LISTAS_DE_TROCA, new Set([ultimo.ingrediente.item]));
    expect(ops[0].id).toBe(ultimo.id);
    expect(ops).toHaveLength(todos.length);
  });
});

describe("trocarLinha", () => {
  it("1,5 porção multiplica gramas e macros, troca a preparação e preserva troca", () => {
    const item = LISTAS_DE_TROCA.find((i) => i.id === "atum-agua") as ItemDeTroca;
    const novo = trocarLinha({ ...linhaMagra, troca: { grupo: "proteina-magra", porcoes: 1.5 } }, item);
    expect(novo.qtyG).toBe(Math.round(item.gramas * 1.5));
    expect(novo.kcal).toBe(Math.round(item.kcal * 1.5));
    expect(novo.proteinG).toBe(Math.round(item.proteinG * 1.5));
    expect(novo.carbG).toBe(Math.round(item.carbG * 1.5));
    expect(novo.fatG).toBe(Math.round(item.fatG * 1.5));
    expect(novo.preparation).toBe(item.preparation);
    expect(novo.troca).toEqual({ grupo: "proteina-magra", porcoes: 1.5 });
  });
});

describe("arredondamento e nome", () => {
  const aveia = () => LISTAS_DE_TROCA.find((i) => i.id === "aveia") as ItemDeTroca;
  it("aveia a 1,5 porção sai em números inteiros e o nome mostra a grama escalada", () => {
    const novo = trocarLinha({ ...linhaMagra, troca: { grupo: "carbo", porcoes: 1.5 } }, aveia());
    expect(novo.qtyG).toBe(53);
    expect(novo.name).toBe("Aveia em flocos (seca) (53g)");
    for (const v of [novo.qtyG, novo.kcal, novo.proteinG, novo.carbG, novo.fatG]) expect(Number.isInteger(v)).toBe(true);
  });
  it("óleo leva ml no nome", () => {
    const oleo = LISTAS_DE_TROCA.find((i) => i.id === "oleo") as ItemDeTroca;
    expect(trocarLinha({ ...linhaMagra, troca: { grupo: "gordura", porcoes: 2 } }, oleo).name).toMatch(/\(10ml\)$/);
  });
});

describe("medidaDaLinha e ingredienteDaLinha", () => {
  const aveia = LISTAS_DE_TROCA.find((i) => i.id === "aveia") as ItemDeTroca;
  const ovos = LISTAS_DE_TROCA.find((i) => i.id === "ovos") as ItemDeTroca;
  it("medida só na porção cheia", () => {
    expect(medidaDaLinha(aveia, 1)).toBe(aveia.medida);
    expect(medidaDaLinha(aveia, 1.5)).toBeNull();
  });
  it("ingrediente escala: g inteiro, un com uma casa", () => {
    expect(ingredienteDaLinha(aveia, 1.5).qty).toBe(53);
    expect(ingredienteDaLinha(ovos, 1.5).qty).toBe(4.5);
    expect(ingredienteDaLinha(ovos, 1.5).item).toBe("Ovos");
    expect(ingredienteDaLinha(ovos, 1.3333).qty).toBe(4);
  });
});

// Ela pesa a comida: o peso cru escrito no preparo tem que ser o da linha, não
// o de 1 porção. "31 g de flocão" numa linha de 1,5 porção (135 g de cuscuz)
// mandaria hidratar flocão de menos.
describe("peso cru no preparo acompanha as porções", () => {
  const item = (id: string) => LISTAS_DE_TROCA.find((i) => i.id === id) as ItemDeTroca;
  it.each([["cuscuz", 1.5], ["acem", 2], ["cuscuz", 1.75], ["acem", 0.75]] as const)(
    "%s a %s porção mostra o cru escalado e nunca o de 1 porção",
    (id, porcoes) => {
      const i = item(id);
      const novo = trocarLinha({ ...linhaMagra, troca: { grupo: i.grupo, porcoes } }, i);
      const cruDaLinha = ingredienteDaLinha(i, porcoes).qty;
      const cruDeUma = ingredienteDaLinha(i, 1).qty;
      expect(novo.preparation).toContain(`${cruDaLinha} g`);
      expect(novo.preparation).not.toContain(`${cruDeUma} g`);
      expect(novo.preparation).not.toContain("{cru}");
    },
  );
  it("a 1 porção o preparo mostra o cru do ingrediente", () => {
    const novo = trocarLinha({ ...linhaMagra, troca: { grupo: "carbo", porcoes: 1 } }, item("cuscuz"));
    expect(novo.preparation).toContain(`${item("cuscuz").ingrediente.qty} g de flocão`);
  });
  // Grama crua digitada no texto do item seria a de 1 porção para sempre.
  it("nenhum item escreve grama crua à mão: usa {cru}", () => {
    const fixas = LISTAS_DE_TROCA.filter((i) => /\d+\s*g (crus|de flocão|secos?|seca)/i.test(i.preparation)).map((i) => i.id);
    expect(fixas).toEqual([]);
  });
});
