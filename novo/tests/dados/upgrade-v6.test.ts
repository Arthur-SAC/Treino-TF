import Dexie from "dexie";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { lerAcademia, lerVariantes } from "@/dados/academia";
import { resumoDoId } from "@/dados/academias-renomeadas";

// Revisão da E6: academia renomeada no perfil (`academias.renomeadas`, id antigo → novo). Quem já tem o banco da v5
// com o id antigo abre a v6 com tudo traduzido: a academia atual, as variantes escolhidas e as sessões. O exemplo
// renomeia "velha" → "norte" e "antiga" → "sul". O esquema antigo é copiado de dados/banco.ts.

const NOME = db.name;

async function abrirComoV5(): Promise<void> {
  const v5 = new Dexie(NOME);
  v5.version(1).stores({ marcacoes: "id, itemId, data", declaracoes: "criterioId, em", estado: "chave" });
  v5.version(2).stores({ sessoes: "++id, treino, data, fimEm", series: "++id, sessaoId, [sessaoId+prescricao+ordem], exercicio, feitoEm" });
  v5.version(3).stores({ medicoes: "++id, data, [medida+data]", fotos: "++id, data, [data+vista]" });
  v5.version(4).stores({ comprados: "id, produto, semana", imagensMural: "++id, mural, em" });
  v5.version(5).stores({ lembretes: "id" });
  await v5.open();
  await v5.table("estado").bulkPut([
    { chave: "academia", valor: "antiga" },
    { chave: "variante:velha:remada", valor: "remada-b" },
    { chave: "variante:antiga:supino", valor: "supino-b" },
    { chave: "som:ligado", valor: false },
  ]);
  await v5.table("sessoes").bulkAdd([
    { treino: "t-a", data: "2026-12-14", academia: "velha", inicioEm: 1, fimEm: 2 },
    { treino: "t-b", data: "2026-12-15", academia: "antiga", inicioEm: 3, fimEm: 4 },
    { treino: "t-c", data: "2026-12-16", academia: "norte", inicioEm: 5 },
  ]);
  await v5.table("series").add({ sessaoId: 1, prescricao: "remada", exercicio: "remada-b", ordem: 1, kg: 20, reps: 10 });
  v5.close();
}

beforeAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await abrirComoV5();
  await db.open();
});

afterAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await db.open();
});

describe("upgrade do banco da v5 pra v6 (academia renomeada)", () => {
  it("o exemplo renomeia as duas academias pra ids da lista", () => {
    expect(PERFIL.academias.renomeadas).toEqual({ [resumoDoId("velha")]: "norte", [resumoDoId("antiga")]: "sul" });
  });

  it("abre na versão 6 ou mais nova", () => expect(db.verno).toBeGreaterThanOrEqual(6));

  it("a academia atual e as variantes de cada academia vêm com o id novo; as chaves velhas somem", async () => {
    expect(await lerAcademia()).toBe("sul");
    expect(await lerVariantes("norte")).toEqual({ remada: "remada-b" });
    expect(await lerVariantes("sul")).toEqual({ supino: "supino-b" });
    expect(await db.estado.get("variante:velha:remada")).toBeUndefined();
    expect(await db.estado.get("variante:antiga:supino")).toBeUndefined();
    expect(await db.estado.get("som:ligado")).toEqual({ chave: "som:ligado", valor: false });
  });

  it("as sessões trocam o id da academia e mantêm o resto (e as séries continuam)", async () => {
    const s = await db.sessoes.orderBy("id").toArray();
    expect(s.map((x) => x.academia)).toEqual(["norte", "sul", "norte"]);
    expect(s[0]).toMatchObject({ id: 1, treino: "t-a", data: "2026-12-14", inicioEm: 1, fimEm: 2 });
    expect(await db.series.count()).toBe(1);
  });
});
