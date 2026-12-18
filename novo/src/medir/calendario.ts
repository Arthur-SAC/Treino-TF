// Quando medir: um dia da semana por ciclo, a pesagem toda semana e o completo a cada N semanas.
// Puro; as datas são strings AAAA-MM-DD e a conta de dias é de rotina/data.
import { PERFIL } from "@perfil";
import { diaSemana, diasEntre, somarDias } from "../rotina/data";

export type TipoMedir = "pesagem" | "completo";
type Ciclo = { tipo: TipoMedir; data: string };

/** O dia da semana da partida (0 = domingo). */
export const DIA_DE_MEDIR_PADRAO: number = diaSemana(PERFIL.partida.data);

const desdeSegunda = (data: string) => (diaSemana(data) + 6) % 7;
/** A segunda-feira da semana de `data`. */
export const segundaDaSemana = (data: string) => somarDias(data, -desdeSegunda(data));
/** A segunda-feira da semana da partida: a semana 0, que nunca é agendada. */
const SEGUNDA_DA_PARTIDA = segundaDaSemana(PERFIL.partida.data);
const SEMANAS_POR_COMPLETO = PERFIL.metas.cadencia.fitaEFotosDias / PERFIL.metas.cadencia.pesoDias;

const semana = (data: string) => Math.floor(diasEntre(SEGUNDA_DA_PARTIDA, data) / 7);
const tipoDaSemana = (k: number): TipoMedir => (k % SEMANAS_POR_COMPLETO === 0 ? "completo" : "pesagem");
const ciclo = (data: string): Ciclo => ({ tipo: tipoDaSemana(semana(data)), data });

/** O dia agendado, na semana de `data`, pro dia da semana pedido (pode ser antes ou depois de `data`). */
const naSemanaDe = (data: string, dia: number) => somarDias(data, ((dia + 6) % 7) - desdeSegunda(data));

/** O dia agendado mais recente ≤ hoje (e ≥ desde), ou null. */
export function cicloVigente(hoje: string, diaSemanaDeMedir: number, desde?: string): Ciclo | null {
  let data = naSemanaDe(hoje, diaSemanaDeMedir);
  if (data > hoje) data = somarDias(data, -7);
  if (semana(data) < 1 || (desde !== undefined && data < desde)) return null;
  return ciclo(data);
}

/** O dia agendado mais próximo ≥ hoje (inclusivo) e ≥ desde. */
export function proximoDiaDeMedir(hoje: string, diaSemanaDeMedir: number = DIA_DE_MEDIR_PADRAO, desde?: string): Ciclo {
  const inicio = desde !== undefined && desde > hoje ? desde : hoje;
  let data = naSemanaDe(inicio, diaSemanaDeMedir);
  if (data < inicio) data = somarDias(data, 7);
  if (semana(data) < 1) data = naSemanaDe(somarDias(SEGUNDA_DA_PARTIDA, 7), diaSemanaDeMedir);
  return ciclo(data);
}

/** O dia `completo` agendado mais recente ≤ hoje (e ≥ desde), ou null. */
export function ultimoDiaCompleto(hoje: string, diaSemanaDeMedir: number, desde?: string): string | null {
  let atual = cicloVigente(hoje, diaSemanaDeMedir, desde);
  while (atual && atual.tipo !== "completo") atual = cicloVigente(somarDias(atual.data, -1), diaSemanaDeMedir, desde);
  return atual ? atual.data : null;
}
