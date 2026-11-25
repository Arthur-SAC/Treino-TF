import { describe, it, expect, beforeEach } from "vitest";
import { db } from "../../src/lib/db";
import { seedPath } from "../../src/lib/path-seed";

// v11: quem já tinha o marco "avaliar começar a usar bralette" (v10) recebe o
// título novo na MESMA linha, sem duplicar e sem perder a conclusão.
describe("migração v11 dos marcos (busto sem bralette)", () => {
  beforeEach(async () => {
    await db.milestones.clear();
    await db.settings.clear();
  });

  it("renomeia a linha da v10 e mantém id e conclusão", async () => {
    await db.settings.put({ key: "pathSeeded", value: true });
    await db.settings.put({ key: "milestoneSeedVersion", value: 10 });
    const id = await db.milestones.add({
      datePlanned: "2027-01-24",
      dateCompleted: "2026-11-20",
      title: "♡ Busto sem hormônio — avaliar começar a usar bralette",
      category: "fisico",
      notes: "texto antigo com bralette DESDE JÁ",
    });

    await seedPath();

    const todos = await db.milestones.toArray();
    const busto = todos.filter((m) => m.title.startsWith("♡"));
    expect(busto).toHaveLength(1);
    expect(busto[0].id).toBe(id);
    expect(busto[0].title).toBe("♡ Busto — conferir peitoral e postura");
    expect(busto[0].dateCompleted).toBe("2026-11-20");
    expect(busto[0].notes).not.toMatch(/DESDE JÁ/);
    expect((await db.settings.get("milestoneSeedVersion"))?.value).toBe(11);
  });
});
