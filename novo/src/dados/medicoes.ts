import Dexie from "dexie";
import { PERFIL, type IdMedida } from "@perfil";
import { db } from "./banco";

export interface Medicao { id?: number; medida: IdMedida; valor: number; data: string }

/** Sobe quando a partida do perfil muda: a semente é refeita só na data da partida. */
export const SEMENTE_MEDIDAS_VERSAO = 1;
const CHAVE_SEMENTE = "semente:medidas";

/** Grava a partida como primeira medição. Idempotente, guiada pela versão em `estado`. */
export async function semearPartida(): Promise<void> {
  await db.transaction("rw", db.medicoes, db.estado, async () => {
    const atual = (await db.estado.get(CHAVE_SEMENTE))?.valor;
    if (typeof atual === "number" && atual >= SEMENTE_MEDIDAS_VERSAO) return;
    await db.medicoes.where("data").equals(PERFIL.partida.data).delete();
    await db.medicoes.bulkAdd(
      PERFIL.medidas.ids.map((medida) => ({ medida, valor: PERFIL.partida.medidas[medida], data: PERFIL.partida.data })),
    );
    await db.estado.put({ chave: CHAVE_SEMENTE, valor: SEMENTE_MEDIDAS_VERSAO });
  });
}

/**
 * `semearPartida` com teto: um IndexedDB que trava ou falha não deixa a tela em branco. Nunca rejeita;
 * `contextoAvaliacao` já cobre a semente ausente com `PERFIL.partida`.
 */
export function semearPartidaNoMaximo(ms: number): Promise<void> {
  let teto: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    semearPartida().catch(() => {}),
    new Promise<void>((r) => {
      teto = setTimeout(r, ms);
    }),
  ]).finally(() => clearTimeout(teto));
}

/** Um valor por medida por dia. Devolve o valor que o mesmo dia já tinha, ou null (pro Desfazer). */
export function gravarMedicao(medida: IdMedida, valor: number, data: string): Promise<number | null> {
  return db.transaction("rw", db.medicoes, async () => {
    const dia = db.medicoes.where("[medida+data]").equals([medida, data]);
    const anterior = (await dia.first())?.valor ?? null;
    await dia.delete();
    await db.medicoes.add({ medida, valor, data });
    return anterior;
  });
}

/** Volta o dia ao que era: regrava o `anterior` ou, sendo null, apaga a linha. */
export function desfazerMedicao(medida: IdMedida, data: string, anterior: number | null): Promise<void> {
  return db.transaction("rw", db.medicoes, async () => {
    await db.medicoes.where("[medida+data]").equals([medida, data]).delete();
    if (anterior !== null) await db.medicoes.add({ medida, valor: anterior, data });
  });
}

export function medicoesDesde(data: string): Promise<Medicao[]> {
  return db.medicoes.where("data").aboveOrEqual(data).toArray();
}

/** Data crescente. */
export function historico(medida: IdMedida): Promise<Medicao[]> {
  return db.medicoes.where("[medida+data]").between([medida, Dexie.minKey], [medida, Dexie.maxKey]).toArray();
}

/** Todas as medidas do perfil, cada uma em data crescente (vazia se nunca medida). */
export async function historicoPorMedida(): Promise<Record<IdMedida, Medicao[]>> {
  const ids = PERFIL.medidas.ids;
  const listas = await Promise.all(ids.map((id) => historico(id)));
  return Object.fromEntries(ids.map((id, i) => [id, listas[i]])) as Record<IdMedida, Medicao[]>;
}

/** O valor mais recente de cada medida que já foi medida. */
export async function ultimaMedicao(): Promise<Partial<Record<IdMedida, number>>> {
  const ids = PERFIL.medidas.ids;
  const ultimas = await Promise.all(
    ids.map((id) => db.medicoes.where("[medida+data]").between([id, Dexie.minKey], [id, Dexie.maxKey]).last()),
  );
  const r: Partial<Record<IdMedida, number>> = {};
  ids.forEach((id, i) => {
    const m = ultimas[i];
    if (m) r[id] = m.valor;
  });
  return r;
}