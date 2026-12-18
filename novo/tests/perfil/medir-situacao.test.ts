import { beforeEach, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";
import { lerDiaDeMedir, situacaoDoDia } from "@/medir/situacao";

const FITA = ["pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"] as const;

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});

describe("o dia de medir dela", () => {
  it("quarta é o padrão", async () => expect(await lerDiaDeMedir()).toBe(3));
  it("13/01/2027 é completo: peso, 3 fotos e as 11 da fita na ordem", async () => {
    const hoje = "2027-01-13";
    expect(await situacaoDoDia(hoje)).toMatchObject({ status: "pendente", tipo: "completo", inicio: hoje, proxima: { etapa: "pesagem" } });
    await gravarMedicao("peso", 95, hoje);
    expect(await situacaoDoDia(hoje)).toMatchObject({ proxima: { etapa: "fotos" } });
    for (const v of VISTAS) await gravarFoto(hoje, v, new Blob([v]));
    const pedidas: string[] = [];
    for (;;) {
      const s = await situacaoDoDia(hoje);
      if (s.status !== "pendente" || s.proxima.etapa !== "fita" || pedidas.length > FITA.length) break;
      pedidas.push(s.proxima.medida);
      await gravarMedicao(s.proxima.medida, PERFIL.partida.medidas[s.proxima.medida], hoje);
    }
    expect(pedidas).toEqual(FITA);
    expect(await situacaoDoDia(hoje)).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2027-01-20" } });
  });
});
