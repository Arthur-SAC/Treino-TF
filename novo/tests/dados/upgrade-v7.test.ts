import Dexie from "dexie";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { contextoAvaliacao } from "@/dados/contexto";
import { CHAVE_RECALCULAR_NIVEIS, lerEstadoNiveis, recalcularNiveisAceitos } from "@/dados/niveis";
import { nivelAtual } from "@/rotina/niveis";

// Lote 3 (decisão dela, 2026-12-21): subir de nível pede aceite. Quem já tem o banco da v6 abre a v7 com a marca de
// recalcular, e o nível aceito inicial de cada atributo é o que ela via (o calculado): nada "desce" na tela dela.
// O esquema antigo é copiado de dados/banco.ts.

const NOME = db.name;
const HOJE = "2026-12-16";

async function abrirComoV6(): Promise<void> {
  const v6 = new Dexie(NOME);
  v6.version(1).stores({ marcacoes: "id, itemId, data", declaracoes: "criterioId, em", estado: "chave" });
  v6.version(2).stores({ sessoes: "++id, treino, data, fimEm", series: "++id, sessaoId, [sessaoId+prescricao+ordem], exercicio, feitoEm" });
  v6.version(3).stores({ medicoes: "++id, data, [medida+data]", fotos: "++id, data, [data+vista]" });
  v6.version(4).stores({ comprados: "id, produto, semana", imagensMural: "++id, mural, em" });
  v6.version(5).stores({ lembretes: "id" });
  v6.version(6).stores({});
  await v6.open();
  await v6.table("declaracoes").bulkPut([
    { criterioId: "ritmo-n2", em: "2026-12-10" },
    { criterioId: "ritmo-n3", em: "2026-12-11" },
    { criterioId: "jogo-n2", em: "2026-12-12" },
  ]);
  await v6.table("estado").bulkPut([
    { chave: "nivel:ritmo", valor: 3 }, // a marca antiga da comemoração: fica, mas não é o aceito
    { chave: "som:ligado", valor: false },
  ]);
  v6.close();
}

beforeAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await abrirComoV6();
  await db.open();
});

afterAll(async () => {
  db.close();
  await Dexie.delete(NOME);
  await db.open();
});

describe("upgrade do banco da v6 pra v7 (nível aceito)", () => {
  it("abre na versão 7, com a marca de recalcular e o resto intacto", async () => {
    expect(db.verno).toBe(7);
    expect(await db.estado.get(CHAVE_RECALCULAR_NIVEIS)).toEqual({ chave: CHAVE_RECALCULAR_NIVEIS, valor: true });
    expect(await db.estado.get("som:ligado")).toEqual({ chave: "som:ligado", valor: false });
    expect(await db.declaracoes.count()).toBe(3);
    expect((await lerEstadoNiveis()).pendente).toBe(true);
  });

  it("o recálculo grava como aceito o nível que ela via em cada atributo", async () => {
    const ctx = await contextoAvaliacao(HOJE);
    const visto = Object.fromEntries(CATALOGO.atributos.map((a) => [a.id, nivelAtual(a, ctx)]));
    expect(visto).toMatchObject({ ritmo: 3, jogo: 2 });

    await recalcularNiveisAceitos(HOJE);
    const e = await lerEstadoNiveis();
    expect(e.pendente).toBe(false);
    expect(e.aceitos).toEqual(visto);
  });
});
