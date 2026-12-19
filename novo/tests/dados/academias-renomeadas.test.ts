import { describe, expect, it } from "vitest";
import { resumoDoId, traduzirEstado, traduzirSessao } from "@/dados/academias-renomeadas";

// Revisão da E6: academia renomeada no perfil (id antigo → novo). O id mora na chave `academia` do estado, no prefixo
// das variantes (`variante:<academia>:<prescrição>`) e na sessão. Ids do exemplo, nunca os dela.
// O mapa é indexado pelo resumo do id antigo (o nome antigo não fica em texto no repositório).
const MAPA = { [resumoDoId("velha")]: "norte", [resumoDoId("antiga")]: "sul" };

describe("traduzir academia renomeada", () => {
  it("resumoDoId: FNV-1a de 32 bits em 8 dígitos hexadecimais, estável", () => {
    expect(resumoDoId("")).toBe("811c9dc5");
    expect(resumoDoId("a")).toBe("e40c292c");
    expect(resumoDoId("velha")).toBe("d40d7c83");
    expect(resumoDoId("velha")).not.toBe(resumoDoId("antiga"));
  });

  it("estado: a academia atual e a chave das variantes; o resto passa igual", () => {
    expect(traduzirEstado({ chave: "academia", valor: "velha" }, MAPA)).toEqual({ chave: "academia", valor: "norte" });
    expect(traduzirEstado({ chave: "academia", valor: "norte" }, MAPA)).toEqual({ chave: "academia", valor: "norte" });
    expect(traduzirEstado({ chave: "variante:antiga:remada", valor: "remada-b" }, MAPA)).toEqual({ chave: "variante:sul:remada", valor: "remada-b" });
    expect(traduzirEstado({ chave: "variante:sul:remada", valor: "remada-b" }, MAPA)).toEqual({ chave: "variante:sul:remada", valor: "remada-b" });
    expect(traduzirEstado({ chave: "som:ligado", valor: "velha" }, MAPA)).toEqual({ chave: "som:ligado", valor: "velha" });
  });

  it("sessão: só o campo academia", () => {
    expect(traduzirSessao({ id: 3, treino: "t", data: "2026-12-17", academia: "antiga", inicioEm: 1 }, MAPA)).toEqual({
      id: 3, treino: "t", data: "2026-12-17", academia: "sul", inicioEm: 1,
    });
    expect(traduzirSessao({ academia: "sul" }, MAPA)).toEqual({ academia: "sul" });
  });

  it("sem mapa (perfil sem renomeadas), nada muda", () => {
    expect(traduzirEstado({ chave: "academia", valor: "velha" }, undefined)).toEqual({ chave: "academia", valor: "velha" });
    expect(traduzirSessao({ academia: "velha" }, {})).toEqual({ academia: "velha" });
    // o mapa não casa pelo id em texto, só pelo resumo
    expect(traduzirSessao({ academia: "velha" }, { velha: "norte" })).toEqual({ academia: "velha" });
  });
});
