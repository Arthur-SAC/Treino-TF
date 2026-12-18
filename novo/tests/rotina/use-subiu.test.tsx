import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Atributo } from "@/catalogo/tipos";
import { db } from "@/dados/banco";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { PERFIL } from "@perfil";
import type { ContextoAvaliacao } from "@/rotina/niveis";
import { useSubiuDeNivel } from "@/rotina/useSubiuDeNivel";

const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id) as Atributo;
const RITMO = atributo("ritmo");
const JOGO = atributo("jogo");

const ctx = (declaracoes: Record<string, string> = {}): ContextoAvaliacao => ({
  hoje: "2026-12-16",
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

describe("useSubiuDeNivel", () => {
  it("ctx indefinida não grava nem comemora", async () => {
    const { result } = renderHook(() => useSubiuDeNivel([RITMO], undefined));
    await espera(50);
    expect(result.current.subiu).toBeNull();
    expect(await db.estado.count()).toBe(0);
  });

  it("sem registro grava em silêncio; cair não abaixa a marca", async () => {
    const { result, rerender } = renderHook(({ c }) => useSubiuDeNivel([RITMO], c), {
      initialProps: { c: ctx({ "ritmo-n2": "2026-12-10" }) },
    });
    // primeira vez (sem registro): grava o 2 e não comemora, mesmo já no nível 2
    await waitFor(async () => expect(await lerEstado("nivel:ritmo", null)).toBe(2));
    expect(result.current.subiu).toBeNull();
    rerender({ c: ctx() });
    await espera(50);
    expect(result.current.subiu).toBeNull();
    expect(await lerEstado("nivel:ritmo", null)).toBe(2); // cair não abaixa a marca
  });

  it("maior que a marca comemora; o registro só muda quando ela viu", async () => {
    await gravarEstado("nivel:ritmo", 1);
    const { result, rerender } = renderHook(({ c }) => useSubiuDeNivel([RITMO], c), {
      initialProps: { c: ctx() },
    });
    await espera(50);
    expect(result.current.subiu).toBeNull();
    rerender({ c: ctx({ "ritmo-n2": "2026-12-16" }) });
    await waitFor(() => expect(result.current.subiu).toEqual({ atributo: RITMO, nivel: 2 }));
    await espera(50);
    expect(await lerEstado("nivel:ritmo", null)).toBe(1);

    act(() => result.current.visto());
    expect(result.current.subiu).toBeNull();
    await waitFor(async () => expect(await lerEstado("nivel:ritmo", null)).toBe(2));
    await espera(50);
    expect(result.current.subiu).toBeNull(); // visto não volta
  });

  it("a marca é a maior já comemorada: cair e voltar ao mesmo nível não comemora de novo", async () => {
    await gravarEstado("nivel:ritmo", 2);
    const { result, rerender } = renderHook(({ c }) => useSubiuDeNivel([RITMO], c), {
      initialProps: { c: ctx({ "ritmo-n2": "x" }) },
    });
    await espera(50);
    rerender({ c: ctx() }); // caiu pro 1
    await espera(50);
    expect(await lerEstado("nivel:ritmo", null)).toBe(2);
    rerender({ c: ctx({ "ritmo-n2": "x" }) }); // voltou pro 2
    await espera(100);
    expect(result.current.subiu).toBeNull();
    expect(await lerEstado("nivel:ritmo", null)).toBe(2);
  });

  it("passar da marca depois de cair comemora", async () => {
    await gravarEstado("nivel:ritmo", 2);
    const { result, rerender } = renderHook(({ c }) => useSubiuDeNivel([RITMO], c), {
      initialProps: { c: ctx() }, // está no 1, marca 2
    });
    await espera(50);
    expect(result.current.subiu).toBeNull();
    rerender({ c: ctx({ "ritmo-n2": "x", "ritmo-n3": "x" }) });
    await waitFor(() => expect(result.current.subiu).toEqual({ atributo: RITMO, nivel: 3 }));
    act(() => result.current.visto());
    await waitFor(async () => expect(await lerEstado("nivel:ritmo", null)).toBe(3));
  });

  it("um de cada vez, na ordem dos atributos", async () => {
    await gravarEstado("nivel:ritmo", 1);
    await gravarEstado("nivel:jogo", 1);
    const { result } = renderHook(() => useSubiuDeNivel([RITMO, JOGO], ctx({ "ritmo-n2": "x", "jogo-n2": "x" })));
    await waitFor(() => expect(result.current.subiu?.atributo.id).toBe("ritmo"));
    act(() => result.current.visto());
    await waitFor(() => expect(result.current.subiu?.atributo.id).toBe("jogo"));
    act(() => result.current.visto());
    await espera(50);
    expect(result.current.subiu).toBeNull();
  });

  it("detectou e o app fechou antes de ver: ao reabrir comemora de novo, uma vez", async () => {
    await gravarEstado("nivel:ritmo", 1);
    const c = ctx({ "ritmo-n2": "x" });
    const primeiro = renderHook(() => useSubiuDeNivel([RITMO], c));
    await waitFor(() => expect(primeiro.result.current.subiu?.nivel).toBe(2));
    primeiro.unmount(); // morreu sem visto

    const segundo = renderHook(() => useSubiuDeNivel([RITMO], c));
    await waitFor(() => expect(segundo.result.current.subiu?.nivel).toBe(2));
    act(() => segundo.result.current.visto());
    await waitFor(async () => expect(await lerEstado("nivel:ritmo", null)).toBe(2));
    segundo.unmount();

    const terceiro = renderHook(() => useSubiuDeNivel([RITMO], c));
    await espera(100);
    expect(terceiro.result.current.subiu).toBeNull();
  });

  it("se o nível cai antes de a comemoração ser vista, ela some e o registro volta", async () => {
    await gravarEstado("nivel:ritmo", 1);
    const { result, rerender } = renderHook(({ c }) => useSubiuDeNivel([RITMO], c), {
      initialProps: { c: ctx({ "ritmo-n2": "x" }) },
    });
    await waitFor(() => expect(result.current.subiu).not.toBeNull());
    rerender({ c: ctx() });
    await waitFor(() => expect(result.current.subiu).toBeNull());
    await waitFor(async () => expect(await lerEstado("nivel:ritmo", null)).toBe(1));
  });
});
