import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { db } from "../../src/dados/banco";
import { adicionarImagem, removerImagem, restaurarImagem, useImagensDoMural } from "../../src/dados/mural";

// O fake-indexeddb não devolve Blob com métodos: os testes conferem id, mural e data, não os bytes.
// Murais inventados ("quadro-a", "quadro-b"), nada do conteúdo dela.
beforeEach(async () => {
  cleanup();
  vi.useRealTimers();
  db.close();
  await db.delete();
  await db.open();
});

const blob = (s: string) => new Blob([s], { type: "image/jpeg" });

describe("imagens do mural", () => {
  it("adicionar grava mural, a data de hoje e o Blob, e devolve o id", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 10));
    const id = await adicionarImagem("quadro-a", blob("a"));
    vi.useRealTimers();
    expect(typeof id).toBe("number");
    expect(await db.imagensMural.get(id)).toMatchObject({ id, mural: "quadro-a", em: "2026-12-18" });
    expect(await db.imagensMural.count()).toBe(1);
  });

  it("adicionar, listar (mais nova primeiro, só do mural pedido) e remover", async () => {
    const a = await adicionarImagem("quadro-a", blob("a"));
    const b = await adicionarImagem("quadro-a", blob("b"));
    await adicionarImagem("quadro-b", blob("c"));
    const { result } = renderHook(() => useImagensDoMural("quadro-a"));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current?.map((i) => i.id)).toEqual([b, a]));
    expect(result.current!.every((i) => "blob" in i)).toBe(true);
    await act(async () => {
      await removerImagem(b);
    });
    await waitFor(() => expect(result.current?.map((i) => i.id)).toEqual([a]));
  });

  it("remover devolve a linha e restaurar a põe de volta com o mesmo id (Desfazer volta ao mesmo lugar)", async () => {
    const a = await adicionarImagem("quadro-a", blob("a"));
    const b = await adicionarImagem("quadro-a", blob("b"));
    const c = await adicionarImagem("quadro-a", blob("c"));
    const linha = await removerImagem(b);
    expect(linha).toMatchObject({ id: b, mural: "quadro-a" });
    await restaurarImagem(linha!);
    expect((await db.imagensMural.where("mural").equals("quadro-a").toArray()).map((i) => i.id).sort()).toEqual([a, b, c].sort());
  });

  it("remover o que não existe devolve undefined e não lança", async () =>
    await expect(removerImagem(999)).resolves.toBeUndefined());

  it("mural sem imagem: lista vazia depois de carregar", async () => {
    const { result } = renderHook(() => useImagensDoMural("quadro-a"));
    await waitFor(() => expect(result.current).toEqual([]));
  });

  it("trocar de mural não mostra as imagens do anterior: volta a carregar", async () => {
    await adicionarImagem("quadro-a", blob("a"));
    const { result, rerender } = renderHook(({ m }) => useImagensDoMural(m), { initialProps: { m: "quadro-a" } });
    await waitFor(() => expect(result.current).toHaveLength(1));
    rerender({ m: "quadro-b" });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toEqual([]));
  });
});
