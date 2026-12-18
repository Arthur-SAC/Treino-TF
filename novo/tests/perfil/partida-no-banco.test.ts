import { beforeEach, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { contextoAvaliacao } from "@/dados/contexto";
import { gravarMedicao, semearPartida, ultimaMedicao } from "@/dados/medicoes";

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe("a partida dela no banco", () => {
  it("semeia as 12 medições de 16/12", async () => {
    await semearPartida();
    expect(await db.medicoes.count()).toBe(12);
    expect(PERFIL.partida.data).toBe("2026-12-16");
    expect(await ultimaMedicao()).toEqual(PERFIL.partida.medidas);
  });
  it("o contexto de avaliação usa a última medição de cada uma", async () => {
    await semearPartida();
    await gravarMedicao("peso", 94.8, "2026-12-23");
    const m = (await contextoAvaliacao("2026-12-23")).medidas;
    expect(m.peso).toBe(94.8);
    expect(m.cinturaFina).toBe(102);
  });
});