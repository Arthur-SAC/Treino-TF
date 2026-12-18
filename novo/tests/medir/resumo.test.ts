import type { Fase } from "@/catalogo/tipos";
import type { Medicao } from "@/dados/medicoes";
import { kpis, metaDePeso, numeroDaMedicao, pesoSemanal } from "@/medir/resumo";
import { PERFIL, type IdMedida } from "@perfil";

// Perfil de exemplo: massa 77, volta da cintura 93, volta do quadril 100, partida em 16/12.
const MASSA = PERFIL.medidas.pesoCorporal;
const { destaque, razao } = PERFIL.progresso;
const QUAIS = { pesoCorporal: MASSA, destaque: destaque.medida, razao: { num: razao.num, den: razao.den } };
const PARTIDA = PERFIL.partida.data;

const m = (medida: IdMedida, data: string, valor: number): Medicao => ({ medida, data, valor });
const p = (data: string, valor: number) => m(MASSA, data, valor);

/** Histórico com a partida e as medições extras, cada medida em data crescente. */
function hist(extras: Medicao[] = []): Record<IdMedida, Medicao[]> {
  const h = Object.fromEntries(PERFIL.medidas.ids.map((id) => [id, [m(id, PARTIDA, PERFIL.partida.medidas[id])]])) as Record<IdMedida, Medicao[]>;
  for (const e of extras) h[e.medida].push(e);
  for (const id of PERFIL.medidas.ids) h[id].sort((a, b) => a.data.localeCompare(b.data));
  return h;
}

const hPartida = hist();
const hCom2327 = hist([p("2026-12-23", 76.3)]);
const hCom0106 = hist([
  p("2026-12-23", 76.6),
  m(destaque.medida, "2027-01-06", 91),
  m(razao.den, "2027-01-06", 101),
  p("2027-01-06", 76),
]);

const fase = (criteriosSaida: Fase["criteriosSaida"]): Fase => ({ ...PERFIL.catalogo.fases[0], criteriosSaida });

describe("kpis", () => {
  it("só com a partida, deltas nulos e a razão com 2 casas", () =>
    expect(kpis(hPartida, QUAIS)).toEqual({
      corporal: { atual: 77, delta: null },
      destaque: { atual: 93, delta: null },
      razao: { atual: 0.93, delta: null },
    }));

  it("delta contra a anterior, arredondado (76,3 − 77 não vira −0,7000000000000028)", () =>
    expect(kpis(hCom2327, QUAIS).corporal).toEqual({ atual: 76.3, delta: -0.7 }));

  it("a razão usa a última de cada medida e o delta contra o estado anterior", () => {
    const k = kpis(hCom0106, QUAIS);
    expect(k.destaque).toEqual({ atual: 91, delta: -2 });
    expect(k.razao).toEqual({ atual: 0.9, delta: -0.03 }); // 91/101 = 0,90; antes 93/100 = 0,93
  });

  it("fita interrompida: só a cintura nova, o quadril segue o último", () => {
    const k = kpis(hist([m(destaque.medida, "2027-01-06", 90)]), QUAIS);
    expect(k.razao).toEqual({ atual: 0.9, delta: -0.03 });
  });

  it("sem nenhuma medição de uma medida da razão, a razão é nula", () => {
    const h = hist();
    h[razao.den] = [];
    expect(kpis(h, QUAIS).razao).toBeNull();
  });

  it("medida sem histórico dá KPI nulo, sem quebrar", () => {
    const h = hist();
    h[MASSA] = [];
    expect(kpis(h, QUAIS).corporal).toBeNull();
  });
});

describe("metaDePeso", () => {
  it("lê o critério de saída de máximo do peso corporal", () => {
    expect(metaDePeso(fase([{ id: "x", descricao: "Até 75", tipo: "calculado", regra: { tipo: "medida-max", medida: MASSA, valor: 75 } }]))).toBe(75);
    expect(metaDePeso(PERFIL.catalogo.fases[0])).toBe(75);
  });
  it("fase sem critério de peso: null", () => {
    expect(metaDePeso(fase([{ id: "x", descricao: "Volta", tipo: "calculado", regra: { tipo: "medida-max", medida: destaque.medida, valor: 85 } }]))).toBeNull();
    expect(metaDePeso(fase([{ id: "y", descricao: "Mínimo", tipo: "calculado", regra: { tipo: "medida-min", medida: MASSA, valor: 80 } }]))).toBeNull();
    expect(metaDePeso(fase([]))).toBeNull();
  });
});

describe("pesoSemanal", () => {
  it("fica com a última pesagem da semana", () => expect(pesoSemanal([p("2026-12-21", 77), p("2026-12-23", 76.6)]).map((x) => x.valor)).toEqual([76.6]));
  it("uma por semana, de segunda a domingo, em ordem", () =>
    expect(pesoSemanal([p("2026-12-16", 77), p("2026-12-20", 76.8), p("2026-12-21", 76.6), p("2027-01-03", 76)]).map((x) => x.data)).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2027-01-03",
    ]));
  it("vazio dá vazio", () => expect(pesoSemanal([])).toEqual([]));
});

describe("numeroDaMedicao", () => {
  it("conta as datas com a medida de destaque e dá a mais recente", () => expect(numeroDaMedicao(hCom0106, destaque.medida)).toEqual({ n: 2, data: "2027-01-06" }));
  it("só a partida: medição 1", () => expect(numeroDaMedicao(hPartida, destaque.medida)).toEqual({ n: 1, data: PARTIDA }));
});
