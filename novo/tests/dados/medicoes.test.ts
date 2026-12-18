import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "../../src/dados/banco";
import { contextoAvaliacao } from "../../src/dados/contexto";
import {
  SEMENTE_MEDIDAS_VERSAO, desfazerMedicao, gravarMedicao, historico, historicoPorMedida, medicoesDesde, semearPartida,
  semearPartidaNoMaximo, ultimaMedicao,
} from "../../src/dados/medicoes";

const IDS = PERFIL.medidas.ids;
const [A, B] = IDS; // massa e volta-cintura no perfil de exemplo

beforeEach(async () => {
  vi.restoreAllMocks();
  db.close();
  await db.delete();
  await db.open();
});

describe("partida semeada", () => {
  it("a partida entra como primeira medição", async () => {
    await semearPartida();
    expect(await ultimaMedicao()).toEqual(PERFIL.partida.medidas);
    expect(await db.medicoes.count()).toBe(IDS.length);
  });
  it("semear duas vezes não duplica", async () => {
    await semearPartida();
    await semearPartida();
    expect(await db.medicoes.count()).toBe(IDS.length);
  });
  it("semente com versão antiga é refeita só na data da partida", async () => {
    await semearPartida();
    await gravarMedicao(A, 74, "2026-12-23");
    await db.estado.put({ chave: "semente:medidas", valor: 0 });
    await semearPartida();
    expect(await db.medicoes.count()).toBe(IDS.length + 1);
    expect(await db.estado.get("semente:medidas")).toEqual({ chave: "semente:medidas", valor: SEMENTE_MEDIDAS_VERSAO });
  });
  it("a semente refeita volta o valor da partida, sem tocar nas outras datas", async () => {
    await semearPartida();
    await gravarMedicao(A, 70, PERFIL.partida.data); // editou o dia da partida
    await db.estado.put({ chave: "semente:medidas", valor: 0 });
    await semearPartida();
    expect((await historico(A)).map((m) => m.valor)).toEqual([PERFIL.partida.medidas[A]]);
  });
});

describe("gravar e ler", () => {
  it("gravar duas vezes no mesmo dia substitui", async () => {
    await gravarMedicao(A, 76.8, "2026-12-23");
    await gravarMedicao(A, 76.5, "2026-12-23");
    expect((await historico(A)).filter((m) => m.data === "2026-12-23")).toEqual([expect.objectContaining({ valor: 76.5 })]);
  });
  it("gravarMedicao devolve o valor anterior do mesmo dia, ou null", async () => {
    expect(await gravarMedicao(A, 76.8, "2026-12-23")).toBeNull();
    expect(await gravarMedicao(A, 76.5, "2026-12-23")).toBe(76.8);
    expect(await gravarMedicao(A, 76, "2026-12-30")).toBeNull(); // outro dia não conta
  });
  it("desfazer: com anterior regrava, sem anterior apaga a linha", async () => {
    const a1 = await gravarMedicao(A, 76.8, "2026-12-23");
    const a2 = await gravarMedicao(A, 76.5, "2026-12-23");
    await desfazerMedicao(A, "2026-12-23", a2);
    expect((await historico(A)).map((m) => m.valor)).toEqual([76.8]);
    await desfazerMedicao(A, "2026-12-23", a1);
    expect(await historico(A)).toEqual([]);
  });
  it("ultimaMedicao pega a mais recente de cada medida", async () => {
    await semearPartida();
    await gravarMedicao(A, 76.5, "2026-12-23");
    expect(await ultimaMedicao()).toMatchObject({ [A]: 76.5, [B]: PERFIL.partida.medidas[B] });
  });
  it("ultimaMedicao é vazia sem medição", async () => expect(await ultimaMedicao()).toEqual({}));
  it("historico vem em ordem de data", async () => {
    await gravarMedicao(A, 75, "2026-12-30");
    await gravarMedicao(A, 76.5, "2026-12-23");
    await semearPartida();
    expect((await historico(A)).map((m) => m.data)).toEqual(["2026-12-16", "2026-12-23", "2026-12-30"]);
  });
  it("historicoPorMedida traz todas as chaves do perfil, em ordem de data", async () => {
    await gravarMedicao(A, 75, "2026-12-30");
    await gravarMedicao(A, 76.5, "2026-12-23");
    const h = await historicoPorMedida();
    expect(Object.keys(h).sort()).toEqual([...IDS].sort());
    expect(h[A].map((m) => m.data)).toEqual(["2026-12-23", "2026-12-30"]);
    expect(h[B]).toEqual([]);
  });
  it("medicoesDesde inclui a data", async () => {
    await semearPartida();
    await gravarMedicao(A, 76.5, "2026-12-23");
    expect((await medicoesDesde("2026-12-23")).map((m) => [m.medida, m.data])).toEqual([[A, "2026-12-23"]]);
  });
});

describe("contexto e banco", () => {
  it("contextoAvaliacao traz as últimas medidas", async () => {
    await semearPartida();
    await gravarMedicao(A, 76.5, "2026-12-23");
    expect((await contextoAvaliacao("2026-12-23")).medidas).toEqual({ ...PERFIL.partida.medidas, [A]: 76.5 });
  });
  it("sem semente o contexto cai na partida do perfil", async () => {
    expect((await contextoAvaliacao("2026-12-16")).medidas).toEqual(PERFIL.partida.medidas);
  });
  it("as tabelas da E2 e da E3 continuam lá", () => {
    expect(db.tables.map((t) => t.name)).toEqual(expect.arrayContaining(["marcacoes", "estado", "sessoes", "medicoes", "fotos"]));
  });
});

describe("semearPartidaNoMaximo", () => {
  it("resolve mesmo com o banco rejeitando", async () => {
    vi.spyOn(db, "transaction").mockRejectedValue(new Error("banco quebrou"));
    await expect(semearPartidaNoMaximo(50)).resolves.toBeUndefined();
  });
  it("resolve no teto quando o banco nunca responde, e limpa o timer", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(db, "transaction").mockReturnValue(new Promise(() => {}) as never);
      let fim = false;
      const p = semearPartidaNoMaximo(1500).then(() => (fim = true));
      await vi.advanceTimersByTimeAsync(1499);
      expect(fim).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await p;
      expect(fim).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
  it("com o banco bom, semeia", async () => {
    await semearPartidaNoMaximo(1500);
    expect(await db.medicoes.count()).toBe(IDS.length);
  });
});