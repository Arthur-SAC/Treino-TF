import type { Id } from "../catalogo";
import { db } from "./banco";

export async function declarar(criterioId: Id, em: string): Promise<void> {
  await db.declaracoes.put({ criterioId, em });
}

export async function desdeclarar(criterioId: Id): Promise<void> {
  await db.declaracoes.delete(criterioId);
}
