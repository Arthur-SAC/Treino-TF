import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./banco";
import { gravarEstado } from "./estado";
import {
  ANCORA_PADRAO,
  varianteDoCalendario,
  type AncoraFimDeSemana,
  type Variante,
} from "../rotina/fim-de-semana";

const REF = "fimDeSemana:referenciaA";
const PREFIXO_TROCA = "fimDeSemana:troca:";

export async function lerAncoraFimDeSemana(): Promise<AncoraFimDeSemana> {
  const ref = await db.estado.get(REF);
  const registros = await db.estado.where("chave").startsWith(PREFIXO_TROCA).toArray();
  const trocas: Record<string, Variante> = {};
  for (const r of registros) trocas[r.chave.slice(PREFIXO_TROCA.length)] = r.valor as Variante;
  return { referenciaA: (ref?.valor as string | undefined) ?? ANCORA_PADRAO.referenciaA, trocas };
}

/** `undefined` enquanto carrega. */
export function useAncoraFimDeSemana(): AncoraFimDeSemana | undefined {
  return useLiveQuery(lerAncoraFimDeSemana, []);
}

export async function trocarFimDeSemana(semana: string, variante: Variante): Promise<void> {
  const ancora = await lerAncoraFimDeSemana();
  if (varianteDoCalendario(semana, ancora) === variante) await db.estado.delete(PREFIXO_TROCA + semana);
  else await gravarEstado(PREFIXO_TROCA + semana, variante);
}
