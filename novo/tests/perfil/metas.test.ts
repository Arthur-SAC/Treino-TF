import { describe, expect, it } from "vitest";
import { CADENCIA, HABITO, HABITO_UTIL, PARTIDA, PERDA_KG_SEMANA, PERFIL, PISO_CINTURA_CM, PROTEINA_G, VERBA_CUIDADO_MES } from "@perfil";

describe("metas", () => {
  it("partida é a medição de 16/12/2026", () => {
    expect(PARTIDA.data).toBe("2026-12-16");
    expect(PARTIDA.medidas.cinturaFina).toBe(102);
    expect(PARTIDA.medidas.peso).toBe(95.5);
  });
  it("valores do contrato", () => {
    expect(PROTEINA_G).toEqual([150, 165]);
    expect(PERDA_KG_SEMANA).toEqual([0.5, 0.7]);
    expect(PISO_CINTURA_CM).toEqual([78, 84]);
    expect(CADENCIA).toEqual({ pesoDias: 7, fitaEFotosDias: 28 });
  });
  it("verba de cuidado e estilo: R$ 200/mês, confirmada por ela em 2026-12-18 (o objetivo falava em 100)", () => {
    expect(VERBA_CUIDADO_MES).toBe(200);
    expect(PERFIL.metas.verbaCuidadoMes).toBe(VERBA_CUIDADO_MES);
  });
  it("hábito é alcançável na janela", () => {
    expect(HABITO.dias).toBeLessThanOrEqual(HABITO.janelaDias);
    expect(HABITO_UTIL.dias).toBeLessThanOrEqual(Math.floor((HABITO_UTIL.janelaDias * 5) / 7));
  });
});
