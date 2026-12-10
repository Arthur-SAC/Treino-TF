import { describe, it, expect, beforeEach } from "vitest";
import { db } from "../../src/lib/db";
import { hojeISO } from "../../src/lib/today-date";
import { coletarBackup, restaurarBackup, blobParaBase64, base64ParaBlob, unirDesbloqueios } from "../../src/lib/backup-io";

// Auditoria de 2026-09-23: o backup deixava de fora as configurações (ciclo
// atual, contagem de sessões do ciclo, horários, altura, início da
// vitalidade), as marcações do Hoje e as tabelas de estilo, produtos e
// depilação. É o único lugar onde os dados dela existem fora do celular:
// restaurar num aparelho novo voltava pra Entrada 1.
async function limpar() {
  await Promise.all(db.tables.map((t) => t.clear()));
}

beforeEach(limpar);

describe("backup completo — ida e volta", () => {
  it("leva e traz configurações, marcações do Hoje, looks, depilação e produtos", async () => {
    await db.settings.bulkPut([
      { key: "activeCycle", value: "variacao" },
      { key: "cycleStartSessionCount", value: 23 },
      { key: "heightCm", value: 173 },
      // Backup já pós-migração da Smartfit (sem a chave, restaurar refaz a migração).
      { key: "smartfitMigration", value: 1 },
      { key: "entradaMigration", value: 1 },
    ]);
    await db.routineChecks.put({ date: "2026-09-24", itemId: "creatina", done: true });
    await db.looks.add({ date: "2026-09-24", blob: new Blob(["foto"], { type: "image/jpeg" }), occasion: "casa", rating: "love" });
    await db.hairRemovalSessions.add({ date: "2026-09-20", area: "rosto", method: "lamina" } as never);
    await db.products.add({ name: "Protetor", category: "skincare" } as never);
    await db.measurements.add({ date: "2026-09-24", weightKg: 96 } as never);

    const payload = await coletarBackup();
    await limpar();
    await restaurarBackup(payload);

    expect((await db.settings.get("activeCycle"))?.value).toBe("variacao");
    expect((await db.settings.get("cycleStartSessionCount"))?.value).toBe(23);
    expect(await db.routineChecks.get(["2026-09-24", "creatina"])).toBeDefined();
    const looks = await db.looks.toArray();
    expect(looks).toHaveLength(1);
    expect(looks[0].occasion).toBe("casa");
    expect(await db.hairRemovalSessions.count()).toBe(1);
    expect(await db.products.count()).toBe(1);
    expect(await db.measurements.count()).toBe(1);
  });

  it("depois de restaurar, ultimoBackupEm é hoje (o arquivo restaurado é um backup)", async () => {
    await db.settings.put({ key: "ultimoBackupEm", value: "" });
    const payload = await coletarBackup();
    await limpar();
    await restaurarBackup(payload);
    expect((await db.settings.get("ultimoBackupEm"))?.value).toBe(hojeISO());
  });

  it("restaurar por cima de um app recém-instalado substitui as configurações do seed", async () => {
    await db.settings.put({ key: "activeCycle", value: "adaptacao" });
    await db.settings.bulkPut([
      { key: "smartfitMigration", value: 1 },
      { key: "entradaMigration", value: 1 },
    ]);
    const payload = await coletarBackup();
    await db.settings.put({ key: "activeCycle", value: "entrada-1" }); // o seed de um aparelho novo
    await restaurarBackup(payload);
    expect((await db.settings.get("activeCycle"))?.value).toBe("adaptacao");
  });

  it("restaurar não retranca o que já abriu nem traz placa já vista de volta", async () => {
    await db.settings.bulkPut([
      { key: "smartfitMigration", value: 1 },
      { key: "entradaMigration", value: 1 },
      { key: "rotinaLinhaMigracao", value: 1 },
      { key: "desbloqueios", value: { "manha-completa": "2026-11-03", "assoalho-1": "2026-11-03" } },
      { key: "conquistasVistas", value: ["cintura-88"] },
    ]);
    const payload = await coletarBackup(); // backup velho
    // Depois do backup, o aparelho andou: abriu mais coisa e viu outra placa.
    await db.settings.bulkPut([
      { key: "desbloqueios", value: { "manha-completa": "2026-11-01", "skincare-2": "2026-11-10" } },
      { key: "conquistasVistas", value: ["cintura-84"] },
    ]);
    await restaurarBackup(payload);
    expect((await db.settings.get("desbloqueios"))?.value).toEqual({
      "manha-completa": "2026-11-01", // a mais antiga
      "assoalho-1": "2026-11-03",
      "skincare-2": "2026-11-10",
    });
    expect([...((await db.settings.get("conquistasVistas"))?.value as string[])].sort()).toEqual(["cintura-84", "cintura-88"]);
  });

  it("unirDesbloqueios: união com a data mais antiga", () => {
    expect(unirDesbloqueios({ a: "2026-11-05", b: "2026-11-01" }, { a: "2026-11-02", c: "2026-11-09" })).toEqual({
      a: "2026-11-02", b: "2026-11-01", c: "2026-11-09",
    });
  });

  // O banco falso dos testes não guarda Blob; a conversão é testada à parte,
  // com um Blob de verdade.
  it("a refeição trocada leva e traz o variantId e as linhas trocadas", async () => {
    await db.meals.add({
      date: hojeISO(), mealType: "jantar", checked: false, variantId: "jantar-1",
      foods: [{ name: "Atum em água (lata) (180g)", qtyG: 180, kcal: 212, troca: { grupo: "proteina-magra", porcoes: 2 } }],
    });
    const backup = await coletarBackup();
    await limpar();
    await restaurarBackup(backup);
    const m = (await db.meals.toArray())[0];
    expect(m.variantId).toBe("jantar-1");
    expect(m.foods[0].troca).toEqual({ grupo: "proteina-magra", porcoes: 2 });
  });

  it("a foto vai e volta byte a byte, com o tipo", async () => {
    const original = new Blob([new Uint8Array([0, 1, 2, 250, 255])], { type: "image/jpeg" });
    const volta = base64ParaBlob(await blobParaBase64(original), "image/jpeg");
    expect(volta.type).toBe("image/jpeg");
    expect([...new Uint8Array(await volta.arrayBuffer())]).toEqual([0, 1, 2, 250, 255]);
  });

  it("restaurar no mesmo aparelho, com os mesmos ids, não aborta", async () => {
    await db.measurements.add({ date: "2026-09-24", weightKg: 96 } as never);
    const payload = await coletarBackup();
    await restaurarBackup(payload);
    expect(await db.measurements.count()).toBe(1);
  });

  it("num aparelho recém-semeado, marcos e produtos do backup SUBSTITUEM os do seed — sem sobras duplicadas", async () => {
    await db.milestones.bulkAdd([
      { datePlanned: "2026-10-01", title: "Marco A", category: "fisico" },
      { datePlanned: "2026-11-01", title: "Marco B", category: "fisico" },
    ] as never);
    await db.products.add({ name: "Produto dela", category: "skincare" } as never);
    const payload = await coletarBackup();
    await limpar();
    // o aparelho novo: seed com ids e conteúdos que não batem com os dela
    await db.milestones.bulkAdd([
      { datePlanned: "2026-10-01", title: "Seed 1", category: "fisico" },
      { datePlanned: "2026-10-02", title: "Seed 2", category: "fisico" },
      { datePlanned: "2026-10-03", title: "Seed 3", category: "fisico" },
    ] as never);
    await db.products.bulkAdd([{ name: "Seed P1", category: "skincare" }, { name: "Seed P2", category: "skincare" }] as never);
    await restaurarBackup(payload);
    expect((await db.milestones.toArray()).map((m) => m.title).sort()).toEqual(["Marco A", "Marco B"]);
    expect((await db.products.toArray()).map((p) => p.name)).toEqual(["Produto dela"]);
  });
});
