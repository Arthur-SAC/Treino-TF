import type { Medicao } from "@/dados/medicoes";
import { geometriaGrafico, MARGEM_GRAFICO } from "@/medir/grafico";
import { somarDias } from "@/rotina/data";
import { PERFIL } from "@perfil";

// Perfil de exemplo: partida 77 em 16/12, meta da primeira etapa 75, ritmo 0,3–0,4 por semana.
const MASSA = PERFIL.medidas.pesoCorporal;
const PARTIDA = { data: PERFIL.partida.data, valor: PERFIL.partida.medidas[MASSA] };
const largura = 320;
const altura = 140;
const p = (data: string, valor: number): Medicao => ({ medida: MASSA, data, valor });
const base = { pesos: [p(PARTIDA.data, PARTIDA.valor)], partida: PARTIDA, meta: 75, perdaKgSemana: PERFIL.metas.perdaKgSemana, largura, altura };

/** Todos os números de um caminho SVG, em pares [x, y]. */
const pares = (d: string) => {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]] as const);
};

describe("geometriaGrafico", () => {
  it("só a partida: um ponto na margem esquerda", () => {
    const g = geometriaGrafico(base);
    expect(g.pontos).toHaveLength(1);
    expect(g.pontos[0].x).toBeLessThan(20);
    expect(g.pontos[0].x).toBe(MARGEM_GRAFICO);
    expect(g.pontos[0]).toMatchObject({ data: PARTIDA.data, valor: PARTIDA.valor });
    expect(g.linha).toMatch(/^M/);
  });

  it("pesos fora de ordem saem na ordem das datas (a linha não volta pra trás)", () => {
    const pesos = [p("2026-12-30", 76.3), p(PARTIDA.data, 77), p("2026-12-23", 76.6)];
    const g = geometriaGrafico({ ...base, pesos });
    expect(g.pontos.map((q) => q.data)).toEqual([PARTIDA.data, "2026-12-23", "2026-12-30"]);
    const xs = pares(g.linha).map(([x]) => x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it("sem pesagem nenhuma, a partida vira o ponto", () => expect(geometriaGrafico({ ...base, pesos: [] }).pontos).toHaveLength(1));

  it("pontos em ordem de x, meta dentro do eixo e tudo dentro da área", () => {
    const pesos = [p(PARTIDA.data, 77), p("2026-12-23", 76.6), p("2026-12-30", 76.3), p("2027-01-06", 76)];
    const g = geometriaGrafico({ ...base, pesos });
    const xs = g.pontos.map((q) => q.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(g.metaY).toBeGreaterThan(0);
    expect(g.metaY).toBeLessThan(altura);
    for (const q of g.pontos) {
      expect(q.x).toBeGreaterThanOrEqual(MARGEM_GRAFICO);
      expect(q.x).toBeLessThanOrEqual(largura - MARGEM_GRAFICO);
      expect(q.y).toBeGreaterThanOrEqual(MARGEM_GRAFICO);
      expect(q.y).toBeLessThanOrEqual(altura - MARGEM_GRAFICO);
    }
    // Peso menor fica mais embaixo (y cresce pra baixo).
    expect(g.pontos[3].y).toBeGreaterThan(g.pontos[0].y);
  });

  it("o eixo x vai até a partida + 8 semanas, ou até a última pesagem se for mais tarde", () => {
    const curto = geometriaGrafico({ ...base, pesos: [p(PARTIDA.data, 77), p("2026-12-23", 76.6)] });
    expect(curto.pontos[1].x).toBeLessThan(largura / 4); // 1 de 8 semanas
    const longo = geometriaGrafico({ ...base, pesos: [p(PARTIDA.data, 77), p(somarDias(PARTIDA.data, 7 * 12), 75)] });
    expect(longo.pontos[1].x).toBeCloseTo(largura - MARGEM_GRAFICO);
  });

  it("o eixo y cobre pesos, meta e faixa com 1 kg de folga", () => {
    const g = geometriaGrafico({ ...base, pesos: [p(PARTIDA.data, 77), p("2026-12-23", 78)] });
    expect(g.yMax).toBe(79);
    expect(g.yMin).toBe(74);
  });

  it("a faixa sai da partida e nunca desce abaixo da meta", () => {
    const pesos = Array.from({ length: 30 }, (_, i) => p(somarDias(PARTIDA.data, 7 * i), 77 - 0.1 * i));
    const g = geometriaGrafico({ ...base, pesos });
    expect(g.faixa).not.toBeNull();
    const vertices = pares(g.faixa!);
    expect(vertices.length).toBeGreaterThan(4);
    for (const [, y] of vertices) expect(y).toBeLessThanOrEqual(g.metaY! + 1e-6);
    // Na semana 0 os dois limites são a partida.
    const naPartida = vertices.filter(([x]) => Math.abs(x - MARGEM_GRAFICO) < 1e-6).map(([, y]) => y);
    expect(new Set(naPartida.map((y) => y.toFixed(3))).size).toBe(1);
    expect(naPartida[0]).toBeCloseTo(g.pontos[0].y);
  });

  it("sem meta: metaY e faixa nulos, e não quebra", () => {
    const g = geometriaGrafico({ ...base, meta: null });
    expect(g.metaY).toBeNull();
    expect(g.faixa).toBeNull();
    expect(g.pontos).toHaveLength(1);
  });

  it("meta igual ou acima da partida: a meta fica, a faixa some", () => {
    const g = geometriaGrafico({ ...base, meta: 80 });
    expect(g.metaY).not.toBeNull();
    expect(g.faixa).toBeNull();
    expect(g.yMax).toBe(81);
  });
});
