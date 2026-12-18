import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./banco";

export async function lerEstado<T>(chave: string, padrao: T): Promise<T> {
  const r = await db.estado.get(chave);
  return r === undefined ? padrao : (r.valor as T);
}

export async function gravarEstado(chave: string, valor: unknown): Promise<void> {
  await db.estado.put({ chave, valor });
}

export async function apagarEstado(chave: string): Promise<void> {
  await db.estado.delete(chave);
}

/** O valor guardado, ou o padrão enquanto carrega e quando não há registro. */
export function useEstado<T>(chave: string, padrao: T): T {
  const r = useLiveQuery(async () => ({ v: await lerEstado<T>(chave, padrao) }), [chave]);
  return r ? r.v : padrao;
}

/** O valor guardado (ou o padrão, se não há registro); `undefined` enquanto carrega. */
export function useEstadoOuCarregando<T>(chave: string, padrao: T): T | undefined {
  const r = useLiveQuery(async () => ({ chave, v: await lerEstado<T>(chave, padrao) }), [chave]);
  return r && r.chave === chave ? r.v : undefined;
}
