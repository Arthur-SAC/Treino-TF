import { beforeEach, describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { vi } from "vitest";
import * as contexto from "@/dados/contexto";
import {
  CHAVE_COMEMORAR_NIVEL, CHAVE_RECALCULAR_NIVEIS, aceitarNivel, adiarNivel, chaveAgoraNao, chaveManter, chaveMarcaAntiga, chaveNivelAceito,
  comemoracaoVista, desfazerAceite, desfazerAdiamento, desfazerSilencio, desfazerVolta, lerEstadoNiveis, niveisEfetivos,
  recalcularNiveisAceitos, recalcularOuCalculados, silenciarNivel, voltarNivel,
} from "@/dados/niveis";

const HOJE = "2026-12-16";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

describe("estado dos níveis aceitos", () => {
  it("sem nada gravado: nada aceito, nada adiado, nada pendente; o efetivo de todo atributo é 1", async () => {
    const e = await lerEstadoNiveis();
    expect(e).toEqual({ pendente: false, aceitos: {}, agoraNao: {}, manter: {} });
    const efetivos = niveisEfetivos(e);
    expect(Object.keys(efetivos).sort()).toEqual(CATALOGO.atributos.map((a) => a.id).sort());
    expect(new Set(Object.values(efetivos))).toEqual(new Set([1]));
  });

  it("lê só as chaves válidas (número inteiro ≥ 1 e data); o resto é ignorado", async () => {
    await gravarEstado(chaveNivelAceito("ritmo"), 2);
    await gravarEstado(chaveNivelAceito("jogo"), "2");
    await gravarEstado(chaveNivelAceito("medida"), 0);
    await gravarEstado(chaveAgoraNao("ritmo"), "2026-12-10");
    await gravarEstado(chaveAgoraNao("jogo"), "ontem");
    await gravarEstado("nivel:ritmo", 3); // a marca antiga da comemoração não é o nível aceito
    expect(await lerEstadoNiveis()).toEqual({ pendente: false, aceitos: { ritmo: 2 }, agoraNao: { ritmo: "2026-12-10" }, manter: {} });
  });

  it("aceitar sobe um nível, apaga o \"Agora não\" e devolve o que precisa pro desfazer", async () => {
    await gravarEstado(chaveAgoraNao("ritmo"), "2026-12-01");
    const antes = await aceitarNivel("ritmo", 2);
    expect(antes).toEqual({ nivel: 1, agoraNao: "2026-12-01" });
    expect((await lerEstadoNiveis()).aceitos).toEqual({ ritmo: 2 });
    expect(await lerEstado(chaveAgoraNao("ritmo"), null)).toBeNull();

    await desfazerAceite("ritmo", 2, antes!);
    expect(await lerEstado(chaveNivelAceito("ritmo"), null)).toBe(1);
    expect(await lerEstado(chaveAgoraNao("ritmo"), null)).toBe("2026-12-01");
  });

  it("aceitar duas vezes o mesmo nível (toque duplo) não pula nem repete: a segunda devolve null", async () => {
    expect(await aceitarNivel("ritmo", 2)).not.toBeNull();
    expect(await aceitarNivel("ritmo", 2)).toBeNull();
    expect(await aceitarNivel("ritmo", 4)).toBeNull(); // nunca pula
    expect(await lerEstado(chaveNivelAceito("ritmo"), null)).toBe(2);
  });

  it("desfazer o aceite depois de outro aceite não mexe no nível novo", async () => {
    const antes = await aceitarNivel("ritmo", 2);
    await aceitarNivel("ritmo", 3);
    await desfazerAceite("ritmo", 2, antes!);
    expect(await lerEstado(chaveNivelAceito("ritmo"), null)).toBe(3);
  });

  it("\"Agora não\" grava a data; o desfazer devolve a de antes (ou apaga)", async () => {
    const antes = await adiarNivel("ritmo", HOJE);
    expect(antes).toBeUndefined();
    expect((await lerEstadoNiveis()).agoraNao).toEqual({ ritmo: HOJE });
    await desfazerAdiamento("ritmo", HOJE, antes);
    expect(await lerEstado(chaveAgoraNao("ritmo"), null)).toBeNull();
  });
});

describe("recalcular (migração e backup antigo): o aceito inicial é o nível que ela vê", () => {
  it("com a marca, grava o nível calculado de cada atributo e apaga a marca", async () => {
    await declarar("ritmo-n2", "2026-12-10");
    await declarar("ritmo-n3", "2026-12-11");
    await declarar("jogo-n2", "2026-12-12");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    expect((await lerEstadoNiveis()).pendente).toBe(true);

    await recalcularNiveisAceitos(HOJE);
    const e = await lerEstadoNiveis();
    expect(e.pendente).toBe(false);
    expect(e.aceitos).toMatchObject({ ritmo: 3, jogo: 2, medida: 1 });
    expect(Object.keys(e.aceitos).sort()).toEqual(CATALOGO.atributos.map((a) => a.id).sort());
  });

  it("sem a marca não faz nada (instalação nova começa no 1 e pergunta)", async () => {
    await declarar("ritmo-n2", "2026-12-10");
    await recalcularNiveisAceitos(HOJE);
    expect(await lerEstadoNiveis()).toEqual({ pendente: false, aceitos: {}, agoraNao: {}, manter: {} });
  });

  it("não sobrescreve um aceito que já existe", async () => {
    await declarar("ritmo-n2", "2026-12-10");
    await gravarEstado(chaveNivelAceito("ritmo"), 1);
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    await recalcularNiveisAceitos(HOJE);
    expect((await lerEstadoNiveis()).aceitos.ritmo).toBe(1);
  });

  it("duas chamadas ao mesmo tempo terminam no mesmo estado", async () => {
    await declarar("jogo-n2", "2026-12-12");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    await Promise.all([recalcularNiveisAceitos(HOJE), recalcularNiveisAceitos(HOJE)]);
    const e = await lerEstadoNiveis();
    expect(e.pendente).toBe(false);
    expect(e.aceitos.jogo).toBe(2);
  });
});

describe("recálculo: a marca d'água antiga é o nível aceito (piso e teto)", () => {
  it("com a marca: o aceito é ela, acima ou abaixo do calculado; sem a marca: o calculado", async () => {
    await declarar("ritmo-n2", "2026-12-10"); // calculado 2
    await declarar("jogo-n2", "2026-12-12"); // calculado 2
    await gravarEstado(chaveMarcaAntiga("ritmo"), 3); // ela via 3 (o critério regrediu): não desce
    await gravarEstado(chaveMarcaAntiga("jogo"), 1); // ela via 1: o 2 do catálogo novo não é concedido (vira aviso)
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    await recalcularNiveisAceitos(HOJE);
    expect((await lerEstadoNiveis()).aceitos).toMatchObject({ ritmo: 3, jogo: 1, rabisco: 1 });
  });

  it("marca inválida é ignorada (vale o calculado)", async () => {
    await declarar("jogo-n2", "2026-12-12");
    await gravarEstado(chaveMarcaAntiga("jogo"), "2");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    await recalcularNiveisAceitos(HOJE);
    expect((await lerEstadoNiveis()).aceitos.jogo).toBe(2);
  });
});

describe("recálculo que falha", () => {
  it("tenta de novo e, se continuar falhando, devolve os calculados sem gravar (a marca fica)", async () => {
    await declarar("jogo-n2", "2026-12-12");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    const espiao = vi.spyOn(contexto, "contextoAvaliacao");
    espiao.mockRejectedValueOnce(new Error("x")).mockRejectedValueOnce(new Error("x")).mockRejectedValueOnce(new Error("x"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await recalcularOuCalculados(HOJE, { tentativas: 3, esperaMs: 1 });
    expect(espiao).toHaveBeenCalledTimes(4); // 3 tentativas + a conta da reserva
    expect(r).toMatchObject({ jogo: 2 });
    expect((await lerEstadoNiveis()).pendente).toBe(true);
    vi.restoreAllMocks();
  });

  it("a segunda tentativa dá certo: grava e devolve null", async () => {
    await declarar("jogo-n2", "2026-12-12");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    vi.spyOn(contexto, "contextoAvaliacao").mockRejectedValueOnce(new Error("x"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await recalcularOuCalculados(HOJE, { tentativas: 3, esperaMs: 1 })).toBeNull();
    expect((await lerEstadoNiveis()).aceitos.jogo).toBe(2);
    vi.restoreAllMocks();
  });
});

describe("voltar um nível e \"Manter\"", () => {
  it("voltar desce um, só do aceito, e o desfazer devolve (com o \"Manter\" de antes)", async () => {
    await gravarEstado(chaveNivelAceito("ritmo"), 3);
    await gravarEstado(chaveManter("ritmo"), "2026-12-01");
    expect(await voltarNivel("ritmo", 1)).toBeNull(); // nunca pula
    const antes = await voltarNivel("ritmo", 2);
    expect(antes).toEqual({ nivel: 3, manter: "2026-12-01" });
    expect(await voltarNivel("ritmo", 2)).toBeNull(); // toque duplo
    expect((await lerEstadoNiveis()).aceitos.ritmo).toBe(2);
    expect(await lerEstado(chaveManter("ritmo"), null)).toBeNull();
    await desfazerVolta("ritmo", 2, antes!);
    expect(await lerEstado(chaveNivelAceito("ritmo"), null)).toBe(3);
    expect(await lerEstado(chaveManter("ritmo"), null)).toBe("2026-12-01");
  });

  it("o 1 não volta", async () => {
    expect(await voltarNivel("ritmo", 0)).toBeNull();
  });

  it("\"Manter\" grava a data na chave própria (não mexe no \"Agora não\") e desfaz", async () => {
    const antes = await silenciarNivel("ritmo", HOJE, "manter");
    expect((await lerEstadoNiveis()).manter).toEqual({ ritmo: HOJE });
    expect((await lerEstadoNiveis()).agoraNao).toEqual({});
    await desfazerSilencio("ritmo", HOJE, antes, "manter");
    expect((await lerEstadoNiveis()).manter).toEqual({});
  });
});

describe("comemoração pendente gravada", () => {
  it("aceitar grava a comemoração; vista apaga; desfazer o aceite apaga", async () => {
    const antes = await aceitarNivel("ritmo", 2);
    expect((await lerEstadoNiveis()).comemorar).toEqual({ atributo: "ritmo", nivel: 2 });
    await comemoracaoVista({ atributo: "ritmo", nivel: 2 });
    expect((await lerEstadoNiveis()).comemorar).toBeUndefined();

    await desfazerAceite("ritmo", 2, antes!);
    const de2 = await aceitarNivel("ritmo", 2);
    await desfazerAceite("ritmo", 2, de2!);
    expect(await lerEstado(CHAVE_COMEMORAR_NIVEL, null)).toBeNull();
  });

  it("vista de outra comemoração não apaga a que está lá", async () => {
    await aceitarNivel("jogo", 2);
    await comemoracaoVista({ atributo: "ritmo", nivel: 2 });
    expect((await lerEstadoNiveis()).comemorar).toEqual({ atributo: "jogo", nivel: 2 });
  });
});
