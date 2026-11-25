import { describe, it, expect } from "vitest";
import { seedMakeup, MAKEUP_SEED_VERSION } from "../../src/lib/makeup-seed";
import { MAKEUP_PRODUCTS } from "../../src/data/makeup-products-seed";
import { MAKEUP_ROUTINES } from "../../src/data/makeup-routines-seed";
import { db } from "../../src/lib/db";

describe("seedMakeup", () => {
  it("popula produtos e rotinas de maquiagem", async () => {
    await seedMakeup();
    const products = await db.products.where("category").equals("makeup").toArray();
    const routines = await db.makeupRoutines.toArray();
    expect(products.length).toBeGreaterThanOrEqual(10);
    expect(routines.length).toBeGreaterThanOrEqual(5);
  });

  it("é idempotente", async () => {
    await seedMakeup();
    const a = (await db.products.where("category").equals("makeup").toArray()).length;
    await seedMakeup();
    expect((await db.products.where("category").equals("makeup").toArray()).length).toBe(a);
  });

  it("v2 tira o rosa de quem já tinha a v1, sem duplicar e sem perder a compra", async () => {
    await db.products.clear();
    await db.makeupRoutines.clear();
    await db.settings.clear();
    await db.settings.put({ key: "makeupSeeded", value: true });
    const idBlush = await db.products.add({ name: "Blush Mariana Saad rosado", category: "makeup", notes: "Cor rosada favorece subtom quente.", boughtAt: "2026-10-01" });
    await db.makeupRoutines.add({ name: "Natural · diário (5 min)", occasion: "diario", durationMin: 5, notes: "x", steps: [{ productName: "Blush Mariana Saad rosado", technique: "t" }] });

    await seedMakeup();

    const blush = await db.products.get(idBlush);
    expect(blush?.name).toBe("Blush pêssego ou terracota");
    expect(blush?.boughtAt).toBe("2026-10-01");
    expect(await db.products.count()).toBe(1);
    const tudo = JSON.stringify([await db.products.toArray(), await db.makeupRoutines.toArray()]);
    expect(tudo).not.toMatch(/rosad|\brosa\b|rosé/i);
    expect((await db.settings.get("makeupSeedVersion"))?.value).toBe(MAKEUP_SEED_VERSION);
  });

  it("o seed de maquiagem não tem rosa", () => {
    expect(JSON.stringify([MAKEUP_PRODUCTS, MAKEUP_ROUTINES])).not.toMatch(/rosad|\brosa\b|rosé/i);
  });

  it("rotinas têm passos não-vazios", async () => {
    await seedMakeup();
    for (const r of await db.makeupRoutines.toArray()) {
      expect(r.steps.length).toBeGreaterThan(0);
      expect(r.durationMin).toBeGreaterThan(0);
    }
  });
});
