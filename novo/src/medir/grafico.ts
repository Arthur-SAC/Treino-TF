// Geometria do gráfico do peso: só contas, em coordenadas do viewBox. Sem cor e sem data de hoje.
import type { Medicao } from "../dados/medicoes";
import { diasEntre } from "../rotina/data";

/** Folga entre o desenho e a borda do viewBox, nos 4 lados. */
export const MARGEM_GRAFICO = 8;
/** O eixo x mostra pelo menos estas semanas a partir da partida. */
const SEMANAS_MINIMAS = 8;
/** Folga do eixo y, em kg, acima e abaixo. */
const FOLGA_KG = 1;

export interface EntradaGrafico {
  pesos: readonly Medicao[];
  partida: { data: string; valor: number };
  meta: number | null;
  /** Ritmo esperado por semana: [mínimo, máximo]. */
  perdaKgSemana: readonly [number, number];
  largura: number;
  altura: number;
}

export interface GeometriaGrafico {
  pontos: { x: number; y: number; data: string; valor: number }[];
  linha: string;
  metaY: number | null;
  /** Polígono da faixa esperada; null sem meta ou com a meta na partida ou acima (não há o que perder). */
  faixa: string | null;
  yMin: number;
  yMax: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Só há faixa com meta abaixo da partida: meta igual ou acima não pede perder nada. */
export const temFaixa = (meta: number | null, partida: number): boolean => meta !== null && meta < partida;

export function geometriaGrafico(e: EntradaGrafico): GeometriaGrafico {
  const { partida, meta, largura, altura } = e;
  const [lento, rapido] = e.perdaKgSemana;
  // Ordena aqui (não confia em quem chama): fora de ordem, a linha voltaria pra trás.
  const pesos = e.pesos.filter((m) => m.data >= partida.data).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  const serie = pesos.length > 0 ? pesos : [{ data: partida.data, valor: partida.valor }];

  const ultima = serie.at(-1)!.data;
  const totalDias = Math.max(SEMANAS_MINIMAS * 7, diasEntre(partida.data, ultima));
  const comFaixa = temFaixa(meta, partida.valor);

  // A faixa: na semana n, de max(meta, partida − rápido·n) a max(meta, partida − lento·n).
  const semanas = totalDias / 7;
  const ns = Array.from({ length: Math.floor(semanas) + 1 }, (_, i) => i);
  if (ns.at(-1)! < semanas) ns.push(semanas);
  const limite = (ritmo: number, n: number) => Math.max(meta ?? -Infinity, partida.valor - ritmo * n);

  const valores = [...serie.map((m) => m.valor), partida.valor, ...(meta !== null ? [meta] : [])];
  const yMin = Math.min(...valores) - FOLGA_KG;
  const yMax = Math.max(...valores) + FOLGA_KG;

  const xDeDias = (dias: number) => r2(MARGEM_GRAFICO + (dias / totalDias) * (largura - 2 * MARGEM_GRAFICO));
  const y = (v: number) => r2(MARGEM_GRAFICO + ((yMax - v) / (yMax - yMin)) * (altura - 2 * MARGEM_GRAFICO));

  const pontos = serie.map((m) => ({ x: xDeDias(diasEntre(partida.data, m.data)), y: y(m.valor), data: m.data, valor: m.valor }));
  const linha = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");

  let faixa: string | null = null;
  if (comFaixa) {
    const cima = ns.map((n) => `${xDeDias(n * 7)} ${y(limite(lento, n))}`);
    const baixo = ns.map((n) => `${xDeDias(n * 7)} ${y(limite(rapido, n))}`).reverse();
    faixa = `M${cima.join(" L")} L${baixo.join(" L")} Z`;
  }

  return { pontos, linha, metaY: meta !== null ? y(meta) : null, faixa, yMin, yMax };
}

