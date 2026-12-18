import type { Vista } from "../catalogo/tipos";
import { db } from "./banco";

export const VISTAS: Vista[] = ["frente", "lado", "tras"];

export interface Foto { id?: number; data: string; vista: Vista; blob: Blob }

/** Uma por vista por dia (substitui). Dentro da transação, só Dexie: nada de await de outra coisa. */
export function gravarFoto(data: string, vista: Vista, blob: Blob): Promise<void> {
  return db.transaction("rw", db.fotos, async () => {
    await db.fotos.where("[data+vista]").equals([data, vista]).delete();
    await db.fotos.add({ data, vista, blob });
  });
}

export function fotosDesde(data: string): Promise<Foto[]> {
  return db.fotos.where("data").aboveOrEqual(data).toArray();
}

/** Da data mais nova pra mais antiga. */
export async function fotosPorData(): Promise<{ data: string; vistas: Partial<Record<Vista, Foto>> }[]> {
  const grupos = new Map<string, Partial<Record<Vista, Foto>>>();
  for (const f of await db.fotos.orderBy("data").reverse().toArray()) {
    const g = grupos.get(f.data) ?? {};
    g[f.vista] = f;
    grupos.set(f.data, g);
  }
  return [...grupos].map(([data, vistas]) => ({ data, vistas }));
}