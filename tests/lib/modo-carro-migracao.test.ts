// A migração do modo carro roda uma vez: quem estava em "caminhada" por padrão
// passa a "carro"; depois, a escolha dela (inclusive voltar a "A pé") vale.
import { describe, it, expect, beforeEach } from "vitest";
import { db } from "../../src/lib/db";
import { seedDatabase, MODO_CARRO_MIGRACAO } from "../../src/lib/seed";
import { coletarBackup, restaurarBackup } from "../../src/lib/backup-io";

describe("migração do modo carro", () => {
  beforeEach(async () => {
    await db.settings.delete("modoCarroMigracao");
    await db.settings.delete("modoCaminhada");
  });

  it("MODO_CARRO_MIGRACAO é 1", () => {
    expect(MODO_CARRO_MIGRACAO).toBe(1);
  });

  it("caminhada vira carro e grava a marca", async () => {
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" });
    await seedDatabase();
    expect((await db.settings.get("modoCaminhada"))?.value).toBe("carro");
    expect((await db.settings.get("modoCarroMigracao"))?.value).toBe(1);
  });

  it("não toca em esteira nem pausada", async () => {
    for (const modo of ["esteira", "pausada"]) {
      await db.settings.delete("modoCarroMigracao");
      await db.settings.put({ key: "modoCaminhada", value: modo });
      await seedDatabase();
      expect((await db.settings.get("modoCaminhada"))?.value).toBe(modo);
      expect((await db.settings.get("modoCarroMigracao"))?.value).toBe(1);
    }
  });

  it("rodar de novo depois de ela escolher A pé à mão não muda nada", async () => {
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" });
    await seedDatabase();
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" }); // escolha dela
    await seedDatabase();
    expect((await db.settings.get("modoCaminhada"))?.value).toBe("caminhada");
  });

  it("sem setting gravado, não inventa um (o padrão já é carro)", async () => {
    await seedDatabase();
    expect(await db.settings.get("modoCaminhada")).toBeUndefined();
  });

  it("a marca vai no backup: restaurar com a marca mantém a escolha dela", async () => {
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" });
    await seedDatabase();
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" });
    const p = await coletarBackup();
    await restaurarBackup(p);
    expect((await db.settings.get("modoCaminhada"))?.value).toBe("caminhada");
  });

  it("backup anterior à migração (sem a marca) refaz a troca", async () => {
    await db.settings.put({ key: "modoCaminhada", value: "caminhada" });
    await seedDatabase();
    const p = await coletarBackup();
    p.settings = ((p.settings ?? []) as Array<{ key: string; value: unknown }>)
      .filter((c) => c.key !== "modoCarroMigracao")
      .map((c) => (c.key === "modoCaminhada" ? { ...c, value: "caminhada" } : c));
    await restaurarBackup(p);
    expect((await db.settings.get("modoCaminhada"))?.value).toBe("carro");
  });
});
