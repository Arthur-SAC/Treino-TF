import { describe, it, expect, beforeEach } from "vitest";
import { db } from "../../src/lib/db";
import { seedStyle, STYLE_SEED_VERSION } from "../../src/lib/style-seed";
import { GARMENTS } from "../../src/data/garments-seed";
import { OUTFITS } from "../../src/data/outfits-seed";
import { ESTILO_DISCRETO } from "../../src/data/estilo-discreto-seed";
import { NAILS_GUIDE } from "../../src/data/nails-guide-seed";

// Decisões dela de 2026-11-23: só calcinha por agora (sutiã depois) e rosa
// nenhum. A rede não proíbe a palavra "sutiã": exige que, onde ela aparece numa
// peça, a ficha diga que é pra depois.
describe("sutiã fica pra depois, rosa nenhum", () => {
  beforeEach(async () => {
    await db.garments.clear();
    await db.outfits.clear();
    await db.settings.clear();
  });

  it("toda peça de sutiã avisa que é pra depois e não é de uso diário", () => {
    const sutias = GARMENTS.filter((g) => /suti[ãa]/i.test(g.name));
    expect(sutias.length).toBeGreaterThan(0);
    for (const g of sutias) {
      expect(g.cautions, g.id).toMatch(/pra depois/);
      expect(g.occasion, g.id).not.toContain("diario");
    }
  });

  it("nenhum look leva sutiã nem bralette", () => {
    for (const o of OUTFITS) expect(o.pieces.join(" "), o.name).not.toMatch(/suti[ãa]|bralette/i);
  });

  it("o guia discreto não manda comprar bralette nem cita rosa", () => {
    const t = JSON.stringify(ESTILO_DISCRETO);
    expect(t).not.toMatch(/bralette/i);
    expect(t).not.toMatch(/rosad|\brosa\b|rosé/i);
  });

  it("o guia de unhas não sugere rosado", () => {
    expect(JSON.stringify(NAILS_GUIDE)).not.toMatch(/rosad/i);
  });

  it("a v6 tira o sutiã dos looks de quem já estava na v5", async () => {
    await db.settings.put({ key: "styleSeeded", value: true });
    await db.settings.put({ key: "styleSeededV2", value: true });
    await db.settings.put({ key: "styleSeedVersion", value: STYLE_SEED_VERSION - 1 });
    await db.outfits.add({ name: "Noite com a noiva", context: "livre", occasion: "casa", pieces: ["Vestido envelope (wrap)", "Sutiã balconet"], whyItWorks: "x", status: "testado" } as never);
    await seedStyle();
    const o = (await db.outfits.toArray()).find((x) => x.name === "Noite com a noiva")!;
    expect(o.pieces.join(" ")).not.toMatch(/suti/i);
    expect(o.status).toBe("testado");
  });
});
