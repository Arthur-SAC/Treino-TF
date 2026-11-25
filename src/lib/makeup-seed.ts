import { db } from "./db";
import { MAKEUP_PRODUCTS } from "../data/makeup-products-seed";
import { MAKEUP_ROUTINES } from "../data/makeup-routines-seed";

// v2 (2026-11-24): rosa nenhum, nem na maquiagem (decisão dela). Blush e batom
// rosados viraram pêssego, terracota e nude quente. Até a v1 o seed era uma flag
// booleana: texto corrigido aqui nunca chegaria em quem já tinha o app.
export const MAKEUP_SEED_VERSION = 2;

/** Produtos renomeados: nome antigo → nome no seed atual. Produto não tem id do
 *  seed; o nome é a chave. */
const RENOMEADOS: ReadonlyArray<readonly [string, string]> = [
  ["Blush Mariana Saad rosado", "Blush pêssego ou terracota"],
];

export async function seedMakeup(): Promise<void> {
  const seeded = await db.settings.get("makeupSeeded");
  if (seeded?.value !== true) {
    await db.transaction("rw", [db.products, db.makeupRoutines, db.settings], async () => {
      for (const p of MAKEUP_PRODUCTS) {
        await db.products.add({ ...p } as never);
      }
      for (const r of MAKEUP_ROUTINES) {
        await db.makeupRoutines.add({ ...r } as never);
      }
      await db.settings.put({ key: "makeupSeeded", value: true });
      await db.settings.put({ key: "makeupSeedVersion", value: MAKEUP_SEED_VERSION });
    });
    return;
  }

  const v = ((await db.settings.get("makeupSeedVersion"))?.value as number) ?? 1;
  if (v >= MAKEUP_SEED_VERSION) return;
  await db.transaction("rw", [db.products, db.makeupRoutines, db.settings], async () => {
    // Só nome e nota: status, compra e o que ela anotou no produto ficam.
    const produtos = await db.products.toArray();
    for (const [antigo, novo] of RENOMEADOS) {
      const seed = MAKEUP_PRODUCTS.find((p) => p.name === novo);
      const linha = produtos.find((p) => p.name === antigo);
      if (seed && linha?.id !== undefined) {
        await db.products.update(linha.id, { name: seed.name, notes: seed.notes });
      }
    }
    const rotinas = await db.makeupRoutines.toArray();
    for (const r of MAKEUP_ROUTINES) {
      const linha = rotinas.find((x) => x.name === r.name);
      if (linha?.id !== undefined) {
        await db.makeupRoutines.update(linha.id, { notes: r.notes, steps: r.steps });
      }
    }
    await db.settings.put({ key: "makeupSeedVersion", value: MAKEUP_SEED_VERSION });
  });
}
