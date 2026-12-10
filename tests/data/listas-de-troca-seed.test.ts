import { describe, it, expect } from "vitest";
import { LISTAS_DE_TROCA, REFERENCIA_DO_GRUPO } from "../../src/lib/listas-de-troca";

describe("referências do grupo", () => {
  it("batem com o brief", () => {
    expect(REFERENCIA_DO_GRUPO).toEqual({
      "proteina-magra": { kcal: 120, proteinG: 21 },
      "proteina-gorda": { kcal: 200, proteinG: 20 },
      carbo: { kcal: 140, proteinG: 3 },
      gordura: { kcal: 45, proteinG: 0 },
      fruta: { kcal: 60, proteinG: 1 },
    });
  });
});

describe("itens de troca", () => {
  it("ids únicos e todos os grupos preenchidos", () => {
    expect(new Set(LISTAS_DE_TROCA.map((i) => i.id)).size).toBe(LISTAS_DE_TROCA.length);
    for (const g of Object.keys(REFERENCIA_DO_GRUPO)) {
      expect(LISTAS_DE_TROCA.some((i) => i.grupo === g)).toBe(true);
    }
  });
  it.each(LISTAS_DE_TROCA.map((i) => [i.id, i] as const))("%s: kcal a ±15% da referência", (_id, i) => {
    const ref = REFERENCIA_DO_GRUPO[i.grupo].kcal;
    expect(i.kcal).toBeGreaterThanOrEqual(ref * 0.85);
    expect(i.kcal).toBeLessThanOrEqual(ref * 1.15);
  });
  it.each(LISTAS_DE_TROCA.filter((i) => i.grupo.startsWith("proteina")).map((i) => [i.id, i] as const))(
    "%s: proteína a ±3 g da referência", (_id, i) => {
      expect(Math.abs(i.proteinG - REFERENCIA_DO_GRUPO[i.grupo].proteinG)).toBeLessThanOrEqual(3);
    });
  it("sem soja texturizada, PTS, whey ou iogurte; sardinha só de lata", () => {
    for (const i of LISTAS_DE_TROCA) {
      const txt = `${i.nome} ${i.medida} ${i.preparation} ${i.ingrediente.item}`;
      expect(txt).not.toMatch(/soja texturizada|\bPTS\b|whey|iogurte/i);
      expect(i.preparation).not.toMatch(/multiplique/i);
      if (/sardinha/i.test(i.nome)) expect(i.nome).toMatch(/de lata/i);
    }
  });
  it("atum com teto de 3 por semana; só frango e atum na magra", () => {
    expect(LISTAS_DE_TROCA.find((i) => i.id === "atum-agua")?.maxPorSemana).toBe(3);
    expect(LISTAS_DE_TROCA.filter((i) => i.grupo === "proteina-magra").map((i) => i.id).sort()).toEqual(["atum-agua", "frango"]);
  });
  it("macros fecham grosseiramente com as kcal (4/4/9, ±20%)", () => {
    for (const i of LISTAS_DE_TROCA) {
      const est = i.proteinG * 4 + i.carbG * 4 + i.fatG * 9;
      expect(Math.abs(est - i.kcal)).toBeLessThanOrEqual(Math.max(12, i.kcal * 0.2));
    }
  });
});
