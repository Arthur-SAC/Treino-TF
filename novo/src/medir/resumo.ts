// Os números do topo do Progresso. Puro: recebe o histórico, quais medidas e a fase; nada de data de hoje.
import { PERFIL, type IdMedida } from "@perfil";
import type { Fase } from "../catalogo/tipos";
import type { Medicao } from "../dados/medicoes";
import { semanaISO } from "../rotina/data";

export interface Kpi {
  atual: number;
  /** Contra a medição anterior; null se só há uma. */
  delta: number | null;
}

export interface QuaisKpis {
  pesoCorporal: IdMedida;
  destaque: IdMedida;
  razao: { num: IdMedida; den: IdMedida };
}

const QUAIS_DO_PERFIL: QuaisKpis = {
  pesoCorporal: PERFIL.medidas.pesoCorporal,
  destaque: PERFIL.progresso.destaque.medida,
  razao: { num: PERFIL.progresso.razao.num, den: PERFIL.progresso.razao.den },
};

const arredondar = (n: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
};

function kpiDe(lista: readonly Medicao[]): Kpi | null {
  const ultima = lista.at(-1);
  if (!ultima) return null;
  const anterior = lista.at(-2);
  return { atual: ultima.valor, delta: anterior ? arredondar(ultima.valor - anterior.valor, 1) : null };
}

/** O valor de cada uma antes da data `d` (a última anterior), ou undefined. */
const antesDe = (lista: readonly Medicao[], d: string) => lista.filter((m) => m.data < d).at(-1)?.valor;

/**
 * A razão usa a última de cada medida (fita interrompida de um dia pro outro não zera o KPI). O delta é
 * contra o estado antes da data mais recente das duas, com as duas já arredondadas a 2 casas.
 */
function razaoDe(num: readonly Medicao[], den: readonly Medicao[]): Kpi | null {
  const n = num.at(-1);
  const d = den.at(-1);
  if (!n || !d) return null;
  const atual = arredondar(n.valor / d.valor, 2);
  const recente = n.data > d.data ? n.data : d.data;
  const nAntes = n.data === recente ? antesDe(num, recente) : n.valor;
  const dAntes = d.data === recente ? antesDe(den, recente) : d.valor;
  const delta = nAntes !== undefined && dAntes !== undefined ? arredondar(atual - arredondar(nAntes / dAntes, 2), 2) : null;
  return { atual, delta };
}

/** Peso corporal, a medida de destaque e a razão; null onde não há medição. */
export function kpis(
  h: Readonly<Record<IdMedida, readonly Medicao[]>>,
  quais: QuaisKpis = QUAIS_DO_PERFIL,
): { corporal: Kpi | null; destaque: Kpi | null; razao: Kpi | null } {
  return {
    corporal: kpiDe(h[quais.pesoCorporal] ?? []),
    destaque: kpiDe(h[quais.destaque] ?? []),
    razao: razaoDe(h[quais.razao.num] ?? [], h[quais.razao.den] ?? []),
  };
}

/** Quantas datas têm a medida de destaque (a medição completa) e a mais recente delas. */
export function numeroDaMedicao(
  h: Readonly<Record<IdMedida, readonly Medicao[]>>,
  medida: IdMedida = PERFIL.progresso.destaque.medida,
): { n: number; data: string } {
  const datas = [...new Set((h[medida] ?? []).map((m) => m.data))].sort();
  return { n: datas.length, data: datas.at(-1) ?? PERFIL.partida.data };
}

/** O máximo de peso corporal que a fase pede pra sair dela, ou null se a fase não pede peso. */
export function metaDePeso(fase: Fase, pesoCorporal: IdMedida = PERFIL.medidas.pesoCorporal): number | null {
  for (const c of fase.criteriosSaida) {
    if (c.regra?.tipo === "medida-max" && c.regra.medida === pesoCorporal) return c.regra.valor;
  }
  return null;
}

/** Um ponto por semana (segunda a domingo): a última pesagem de cada uma, em data crescente. */
export function pesoSemanal(pesos: readonly Medicao[]): Medicao[] {
  const porSemana = new Map<string, Medicao>();
  for (const m of [...pesos].sort((a, b) => a.data.localeCompare(b.data))) porSemana.set(semanaISO(m.data), m);
  return [...porSemana.values()];
}
