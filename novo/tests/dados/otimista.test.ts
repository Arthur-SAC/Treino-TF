import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { Id } from "../../src/catalogo";
import { useOtimista } from "../../src/dados/otimista";

// O núcleo do marcar otimista, sem tabela: quem chama passa o que o banco diz e como gravar.
// Os casos com Dexie de verdade (virada do dia etc.) estão em marcacoes.test.ts, via useMarcacoesOtimistas.

const vazio: ReadonlySet<Id> = new Set<Id>();

describe("useOtimista", () => {
  it("enquanto o banco carrega, nada aparece marcado nem desmarcado", () => {
    const { result } = renderHook(() => useOtimista("k", undefined, vi.fn(async () => {})));
    expect(result.current.marcadas).toBeUndefined();
  });

  it("o toque aparece na hora e grava com a chave do toque", () => {
    const gravar = vi.fn(() => new Promise<void>(() => {})); // em voo pra sempre
    const { result } = renderHook(() => useOtimista("2026-W51", vazio, gravar));
    act(() => result.current.alternar("x", true));
    expect(result.current.marcadas?.has("x")).toBe(true);
    expect(gravar).toHaveBeenCalledWith("x", true, "2026-W51");
  });

  it("se a gravação falha, o toque volta e aoFalhar é chamado", async () => {
    const aoFalhar = vi.fn();
    const { result } = renderHook(() => useOtimista("k", vazio, () => Promise.reject(new Error("disco cheio"))));
    await act(async () => {
      result.current.alternar("x", true, aoFalhar);
      await Promise.resolve();
    });
    expect(result.current.marcadas?.has("x")).toBe(false);
    expect(aoFalhar).toHaveBeenCalledTimes(1);
  });

  it("quando o banco confirma, o pendente sai e o banco volta a ser a verdade", async () => {
    let banco: ReadonlySet<Id> = vazio;
    const { result, rerender } = renderHook(() => useOtimista("k", banco, async () => {}));
    await act(async () => {
      result.current.alternar("x", true);
      await Promise.resolve();
    });
    banco = new Set(["x"]);
    rerender();
    expect(result.current.marcadas).toBe(banco);
  });
});
