import { describe, expect, it } from "vitest";
import {
  CADENCIA, HABITO, HABITO_UTIL, KCAL_DIA, METAS_NIVEL, PARTIDA, PASSOS_DIA, PERDA_KG_SEMANA, PERFIL, PISO_CINTURA_CM, PROTEINA_G, SERIES_SEMANA_CONSTRUCAO,
  SERIES_SEMANA_FUNDACAO, SONO_RAMPA, VERBA_CUIDADO_MES, VOZ_HZ,
} from "@perfil";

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
  it("metas da E6: kcal da Fundação com teto 2.200 (decisão dela, 2026-12-18), passos, rampa do sono e tom", () => {
    expect(KCAL_DIA).toEqual([2000, 2200]);
    expect(PASSOS_DIA).toBe(7000);
    expect(SONO_RAMPA).toEqual({ inicio: METAS_NIVEL.sono[0], alvo: METAS_NIVEL.sono[2], passoMin: 15, diasPraAvancar: 4, leituraMin: 30 });
    expect(VOZ_HZ).toEqual([165, 220]);
    expect(PERFIL.metas.sonoRampa).toEqual(SONO_RAMPA);
    expect(PERFIL.metas.vozHz).toEqual(VOZ_HZ);
  });
  it("faixas da Construção (OBJETIVO §8 item 3) só com grupos que existem e glúteo acima da Fundação", () => {
    for (const g of Object.keys(SERIES_SEMANA_CONSTRUCAO)) expect(PERFIL.grupos, g).toContain(g);
    expect(SERIES_SEMANA_CONSTRUCAO.gluteo).toEqual([18, 22]);
    expect(SERIES_SEMANA_CONSTRUCAO["gluteo-medio"]).toEqual([15, 21]);
    expect(SERIES_SEMANA_CONSTRUCAO.gluteo[0]).toBeGreaterThan(SERIES_SEMANA_FUNDACAO.gluteo[1]);
    for (const [lo, hi] of Object.values(SERIES_SEMANA_CONSTRUCAO)) expect(lo).toBeLessThanOrEqual(hi);
  });
  it("textos dela que o motor mostra", () => {
    expect(PERFIL.textos.praVoces).toBe("Pra vocês duas");
    expect(PERFIL.textos.revisarAoChegar).toBe("Revisar com o seu corpo de agora");
  });
});
