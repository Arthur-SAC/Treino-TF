import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/dados/banco";
import { VISTAS, fotosDesde, fotosPorData, gravarFoto } from "../../src/dados/fotos";

// O fake-indexeddb não devolve Blob com métodos: os testes conferem data e vista, não os bytes.
beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe("fotos", () => {
  it("as vistas são frente, lado e tras", () => expect(VISTAS).toEqual(["frente", "lado", "tras"]));
  it("uma foto por vista por dia", async () => {
    await gravarFoto("2027-01-13", "frente", new Blob(["a"]));
    await gravarFoto("2027-01-13", "frente", new Blob(["b"]));
    expect(await db.fotos.count()).toBe(1);
  });
  it("vistas diferentes no mesmo dia convivem", async () => {
    await gravarFoto("2027-01-13", "frente", new Blob(["a"]));
    await gravarFoto("2027-01-13", "lado", new Blob(["b"]));
    expect(await db.fotos.count()).toBe(2);
  });
  it("fotosPorData agrupa e ordena da mais nova pra mais antiga", async () => {
    await gravarFoto("2026-12-16", "frente", new Blob(["a"]));
    await gravarFoto("2026-12-16", "lado", new Blob(["b"]));
    await gravarFoto("2027-01-13", "frente", new Blob(["c"]));
    expect((await fotosPorData()).map((g) => [g.data, Object.keys(g.vistas).sort()])).toEqual([
      ["2027-01-13", ["frente"]],
      ["2026-12-16", ["frente", "lado"]],
    ]);
  });
  it("fotosDesde inclui a data", async () => {
    await gravarFoto("2026-12-16", "frente", new Blob(["a"]));
    await gravarFoto("2027-01-13", "frente", new Blob(["c"]));
    expect((await fotosDesde("2027-01-01")).map((f) => f.data)).toEqual(["2027-01-13"]);
  });
});