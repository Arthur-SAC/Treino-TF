import Dexie from "dexie";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";

// M7 (revisão final da E6): quem já tem o app da E5 instalado tem o banco na versão 4. Abrir a versão 5 (a tabela
// `lembretes`) não pode perder nada das tabelas da v4: fotos e imagens com Blob, medições e comprados. O banco "antigo"
// é montado aqui com o esquema da v4 copiado de dados/banco.ts (que nunca é editado depois de publicado).

const NOME = db.name;
const MEDIDA = PERFIL.medidas.ids[0];

async function abrirComoV4(): Promise<void> {
  const v4 = new Dexie(NOME);
  v4.version(1).stores({ marcacoes: "id, itemId, data", declaracoes: "criterioId, em", estado: "chave" });
  v4.version(2).stores({ sessoes: "++id, treino, data, fimEm", series: "++id, sessaoId, [sessaoId+prescricao+ordem], exercicio, feitoEm" });
  v4.version(3).stores({ medicoes: "++id, data, [medida+data]", fotos: "++id, data, [data+vista]" });
  v4.version(4).stores({ comprados: "id, produto, semana", imagensMural: "++id, mural, em" });
  await v4.open();
  expect(v4.verno).toBe(4);
  await v4.table("fotos").add({ data: "2026-12-10", vista: "frente", blob: new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }) });
  await v4.table("medicoes").bulkAdd([
    { medida: MEDIDA, valor: 80.5, data: "2026-12-01" },
    { medida: MEDIDA, valor: 80.1, data: "2026-12-08" },
  ]);
  await v4.table("comprados").add({ id: "produto-a@2026-W50", produto: "produto-a", semana: "2026-W50", em: "2026-12-09", valor: 7.5 });
  await v4.table("imagensMural").add({ mural: "mural-a", em: "2026-12-05", blob: new Blob([new Uint8Array([9, 9])], { type: "image/png" }) });
  await v4.table("marcacoes").add({ id: "x@2026-12-10", itemId: "x", data: "2026-12-10" });
  v4.close();
}

beforeAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await abrirComoV4();
  await db.open();
});

afterAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await db.open();
});

describe("upgrade do banco da v4 pra v5", () => {
  it("abre na versão atual (5 ou depois), com a tabela nova vazia", async () => {
    expect(db.verno).toBeGreaterThanOrEqual(5);
    expect(await db.lembretes.count()).toBe(0);
  });

  // O fake-indexeddb não devolve Blob com métodos (ver tests/dados/fotos.test.ts): confere que o campo continua lá,
  // não os bytes. A ida e volta dos bytes é do teste do backup.
  it("fotos e imagens do mural continuam, com o campo do Blob", async () => {
    const fotos = await db.fotos.toArray();
    expect(fotos).toHaveLength(1);
    expect(fotos[0]).toMatchObject({ data: "2026-12-10", vista: "frente" });
    expect(fotos[0].blob).toBeDefined();
    expect(await db.fotos.where("[data+vista]").equals(["2026-12-10", "frente"]).count()).toBe(1);
    const imgs = await db.imagensMural.toArray();
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toMatchObject({ mural: "mural-a", em: "2026-12-05" });
    expect(imgs[0].blob).toBeDefined();
  });

  it("medições e comprados continuam, e os índices respondem", async () => {
    expect(await db.medicoes.where("[medida+data]").equals([MEDIDA, "2026-12-08"]).first()).toMatchObject({ valor: 80.1 });
    expect(await db.medicoes.count()).toBe(2);
    expect(await db.comprados.where("semana").equals("2026-W50").toArray()).toEqual([
      { id: "produto-a@2026-W50", produto: "produto-a", semana: "2026-W50", em: "2026-12-09", valor: 7.5 },
    ]);
    expect(await db.marcacoes.where("data").equals("2026-12-10").count()).toBe(1);
  });
});
