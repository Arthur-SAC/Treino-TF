import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Atributo } from "@/catalogo/tipos";
import { db } from "@/dados/banco";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { CHAVE_RECALCULAR_NIVEIS, chaveAgoraNao, chaveManter, chaveNivelAceito } from "@/dados/niveis";
import { PERFIL } from "@perfil";
import type { ContextoAvaliacao } from "@/rotina/niveis";
import { useNivelAceito } from "@/rotina/useNivelAceito";

const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id) as Atributo;
const RITMO = atributo("ritmo");
const JOGO = atributo("jogo");
const HOJE = "2026-12-16";

const ctx = (declaracoes: Record<string, string> = {}): ContextoAvaliacao => ({
  hoje: HOJE,
  medidas: { ...PERFIL.partida.medidas },
  cargas: {},
  treinosPorSemana: {},
  diasFeitos: {},
  declaracoes,
});

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("useNivelAceito", () => {
  it("ctx indefinida: sem aviso e nada gravado; os níveis chegam (todos 1)", async () => {
    const { result } = renderHook(() => useNivelAceito([RITMO], undefined, HOJE));
    await waitFor(() => expect(result.current.niveis).toBeDefined());
    expect(result.current.niveis?.ritmo).toBe(1);
    expect(result.current.oferta).toBeNull();
    expect(await db.estado.count()).toBe(0);
  });

  it("disponível > aceito vira aviso; nunca grava nem comemora sozinho", async () => {
    const { result } = renderHook(() => useNivelAceito([RITMO, JOGO], ctx({ "jogo-n2": "x" }), HOJE));
    await waitFor(() => expect(result.current.oferta).toEqual({ atributo: JOGO, nivel: 2, tipo: "subir" }));
    await espera(50);
    expect(result.current.subiu).toBeNull();
    expect(await db.estado.count()).toBe(0);
  });

  it("aceitar sobe, comemora (gravado) e o desfazer volta tudo", async () => {
    const { result } = renderHook(() => useNivelAceito([RITMO], ctx({ "ritmo-n2": "x" }), HOJE));
    await waitFor(() => expect(result.current.oferta?.nivel).toBe(2));
    let desfazer: (() => Promise<void>) | null = null;
    await act(async () => {
      desfazer = await result.current.aceitar(RITMO, 2);
    });
    await waitFor(() => expect(result.current.subiu).toEqual({ atributo: RITMO, nivel: 2 }));
    expect(result.current.niveis?.ritmo).toBe(2);
    expect(result.current.oferta).toBeNull();
    // aceitar de novo (toque duplo) não muda nada
    await act(async () => expect(await result.current.aceitar(RITMO, 2)).toBeNull());

    await act(async () => desfazer!());
    await waitFor(() => expect(result.current.niveis?.ritmo).toBe(1));
    expect(result.current.subiu).toBeNull();
    expect(result.current.oferta?.nivel).toBe(2);
  });

  it("a comemoração sobrevive a desmontar (fechar o app) e some no visto", async () => {
    const primeiro = renderHook(() => useNivelAceito([RITMO], ctx({ "ritmo-n2": "x" }), HOJE));
    await waitFor(() => expect(primeiro.result.current.oferta?.nivel).toBe(2));
    await act(async () => {
      await primeiro.result.current.aceitar(RITMO, 2);
    });
    primeiro.unmount();
    const segundo = renderHook(() => useNivelAceito([RITMO], ctx({ "ritmo-n2": "x" }), HOJE));
    await waitFor(() => expect(segundo.result.current.subiu).toEqual({ atributo: RITMO, nivel: 2 }));
    act(() => segundo.result.current.visto());
    expect(segundo.result.current.subiu).toBeNull();
    await waitFor(async () => expect(await lerEstado("nivelComemorar", null)).toBeNull());
  });

  it("\"Agora não\" grava hoje e silencia; o desfazer devolve o aviso", async () => {
    const { result } = renderHook(() => useNivelAceito([RITMO], ctx({ "ritmo-n2": "x" }), HOJE));
    await waitFor(() => expect(result.current.oferta?.nivel).toBe(2));
    let desfazer: () => Promise<void> = async () => {};
    await act(async () => {
      desfazer = await result.current.silenciar(RITMO, "subir");
    });
    expect(await lerEstado(chaveAgoraNao("ritmo"), null)).toBe(HOJE);
    await waitFor(() => expect(result.current.oferta).toBeNull());
    await act(async () => desfazer());
    await waitFor(() => expect(result.current.oferta?.nivel).toBe(2));
  });

  it("critério que deixou de valer: pergunta se quer voltar; nunca desce sozinho; voltar desce um e desfaz", async () => {
    await gravarEstado(chaveNivelAceito("ritmo"), 2);
    const { result } = renderHook(() => useNivelAceito([RITMO], ctx(), HOJE));
    await waitFor(() => expect(result.current.oferta).toEqual({ atributo: RITMO, nivel: 1, tipo: "voltar" }));
    await espera(50);
    expect(result.current.niveis?.ritmo).toBe(2); // nunca sozinho
    let desfazer: (() => Promise<void>) | null = null;
    await act(async () => {
      desfazer = await result.current.voltar(RITMO, 1);
    });
    await waitFor(() => expect(result.current.niveis?.ritmo).toBe(1));
    expect(result.current.oferta).toBeNull();
    expect(result.current.subiu).toBeNull(); // voltar não comemora
    await act(async () => desfazer!());
    await waitFor(() => expect(result.current.niveis?.ritmo).toBe(2));
  });

  it("\"Manter\" silencia a pergunta de voltar", async () => {
    await gravarEstado(chaveNivelAceito("ritmo"), 2);
    const { result } = renderHook(() => useNivelAceito([RITMO], ctx(), HOJE));
    await waitFor(() => expect(result.current.oferta?.tipo).toBe("voltar"));
    await act(async () => {
      await result.current.silenciar(RITMO, "voltar");
    });
    await waitFor(() => expect(result.current.oferta).toBeNull());
    expect(await lerEstado(chaveManter("ritmo"), null)).toBe(HOJE);
    expect(result.current.niveis?.ritmo).toBe(2);
  });

  it("com a marca de recalcular, espera o recálculo: nada de aviso do nível que ela já via", async () => {
    await db.declaracoes.put({ criterioId: "ritmo-n2", em: "2026-12-10" });
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    const { result } = renderHook(() => useNivelAceito([RITMO], ctx({ "ritmo-n2": "2026-12-10" }), HOJE));
    expect(result.current.niveis).toBeUndefined();
    await waitFor(() => expect(result.current.niveis?.ritmo).toBe(2));
    expect(result.current.oferta).toBeNull();
    expect(await lerEstado(chaveNivelAceito("ritmo"), null)).toBe(2);
  });
});
