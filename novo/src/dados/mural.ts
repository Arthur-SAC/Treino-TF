import { useLiveQuery } from "dexie-react-hooks";
import type { Id } from "../catalogo";
import { hojeISO } from "../rotina/data";
import { db } from "./banco";

/** Imagem que ela escolhe no aparelho pra um mural. Fica só aqui (e no backup cifrado), nunca no repositório. */
export interface ImagemMural { id?: number; mural: Id; em: string /* AAAA-MM-DD */; blob: Blob }

/** Grava a imagem (já comprimida pela tela) e devolve o id. */
export function adicionarImagem(mural: Id, blob: Blob): Promise<number> {
  return db.imagensMural.add({ mural, em: hojeISO(), blob });
}

/** Apaga e devolve a linha apagada (pro Desfazer); `undefined` se não existia. */
export function removerImagem(id: number): Promise<ImagemMural | undefined> {
  return db.transaction("rw", db.imagensMural, async () => {
    const linha = await db.imagensMural.get(id);
    if (linha) await db.imagensMural.delete(id);
    return linha;
  });
}

/** Desfazer do remover: regrava a linha com o mesmo id, então a imagem volta ao mesmo lugar. */
export async function restaurarImagem(linha: ImagemMural): Promise<void> {
  await db.imagensMural.put(linha);
}

/**
 * Imagens do mural, da mais nova pra mais antiga (por id), ou `undefined` enquanto carrega. Carimbado com o
 * mural: ao trocar de mural, o resultado do anterior conta como carregando.
 */
export function useImagensDoMural(mural: Id): { id: number; blob: Blob }[] | undefined {
  const r = useLiveQuery(
    async () => ({
      mural,
      imagens: (await db.imagensMural.where("mural").equals(mural).toArray())
        .map((i) => ({ id: i.id as number, blob: i.blob }))
        .sort((a, b) => b.id - a.id),
    }),
    [mural],
  );
  return r && r.mural === mural ? r.imagens : undefined;
}
