import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/dados/banco";
import { lerAncoraFimDeSemana, trocarFimDeSemana } from "../../src/dados/fim-de-semana";
import { ANCORA_PADRAO } from "../../src/rotina/fim-de-semana";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

describe("âncora do fim de semana", () => {
  it("sem nada gravado devolve o padrão", async () => {
    expect(await lerAncoraFimDeSemana()).toEqual(ANCORA_PADRAO);
  });
  it("lê a referência gravada", async () => {
    await db.estado.put({ chave: "fimDeSemana:referenciaA", valor: "2027-W01" });
    expect((await lerAncoraFimDeSemana()).referenciaA).toBe("2027-W01");
  });
  it("trocarFimDeSemana grava a troca e apaga quando volta ao calendário", async () => {
    await trocarFimDeSemana("2026-W52", "A"); // calendário diz B
    expect(await db.estado.get("fimDeSemana:troca:2026-W52")).toBeDefined();
    expect((await lerAncoraFimDeSemana()).trocas).toEqual({ "2026-W52": "A" });
    await trocarFimDeSemana("2026-W52", "B");
    expect(await db.estado.get("fimDeSemana:troca:2026-W52")).toBeUndefined();
    expect((await lerAncoraFimDeSemana()).trocas).toEqual({});
  });
});
