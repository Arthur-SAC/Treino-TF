import { describe, expect, it } from "vitest";
import { ANCORA_PADRAO, ehFimDeSemana, indiceRodizio, noiteLivre, rotuloPeriodo, varianteFimDeSemana } from "@/rotina/fim-de-semana";
import { semanaISO } from "@/rotina/data";
import { PERFIL } from "@perfil";

const v = (d: string, a = ANCORA_PADRAO) => varianteFimDeSemana(semanaISO(d), a);

describe("variante do fim de semana", () => {
  it("sábado 19/12 é A por padrão, 26/12 é B e 02/01 (2026-W53) é A de novo", () => {
    expect(v("2026-12-19")).toBe("A");
    expect(v("2026-12-26")).toBe("B");
    expect(v("2027-01-02")).toBe("A");
  });
  it("domingo segue o sábado da mesma semana", () => expect(v("2026-12-20")).toBe("A"));
  it("semana antes da referência também alterna", () => expect(v("2026-12-12")).toBe("B"));
  it("troca pontual vale só naquela semana", () => {
    const a = { ...ANCORA_PADRAO, trocas: { "2026-W52": "A" as const } };
    expect(v("2026-12-26", a)).toBe("A");
    expect(v("2027-01-02", a)).toBe("A");
    expect(v("2027-01-09", a)).toBe("B");
  });
  it("rodízio anda uma vez a cada fim de semana B, em volta", () => {
    expect(indiceRodizio("2026-W52", ANCORA_PADRAO, 8)).toBe(0);
    expect(indiceRodizio("2027-W01", ANCORA_PADRAO, 8)).toBe(1);
    expect(indiceRodizio("2026-W50", ANCORA_PADRAO, 8)).toBe(7);
  });
  it("troca pontual não mexe no rodízio", () => {
    const a = { ...ANCORA_PADRAO, trocas: { "2026-W52": "A" as const } };
    expect(indiceRodizio("2026-W52", a, 8)).toBe(0);
  });
});

describe("calendário e rótulos", () => {
  it("fim de semana e sexta livre", () => {
    expect(ehFimDeSemana("2026-12-19")).toBe(true);
    expect(ehFimDeSemana("2026-12-20")).toBe(true);
    expect(ehFimDeSemana("2026-12-18")).toBe(false);
    expect(noiteLivre("2026-12-18")).toBe(true);
    expect(noiteLivre("2026-12-17")).toBe(false);
  });
  it("rótulos mudam no fim de semana", () => {
    const { util, fimDeSemana } = PERFIL.periodos.rotulos;
    for (const p of PERFIL.periodos.ids) {
      expect(rotuloPeriodo(p, "2026-12-16")).toBe(util[p]);
      expect(rotuloPeriodo(p, "2026-12-19")).toBe(fimDeSemana[p]);
      expect(rotuloPeriodo(p, "2026-12-20")).toBe(fimDeSemana[p]);
    }
    expect(util.cedo).not.toBe(fimDeSemana.cedo);
  });
});
