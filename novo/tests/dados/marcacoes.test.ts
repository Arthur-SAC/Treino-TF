import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { db } from "../../src/dados/banco";
import { desmarcar, marcar, useMarcacoesDoDia, useMarcacoesOtimistas } from "../../src/dados/marcacoes";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

describe("marcações", () => {
  it("marcar grava `${itemId}@${data}` e marcar de novo não duplica", async () => {
    await marcar("manha", "2026-12-16");
    await marcar("manha", "2026-12-16");
    expect(await db.marcacoes.count()).toBe(1);
    expect(await db.marcacoes.get("manha@2026-12-16")).toEqual({ id: "manha@2026-12-16", itemId: "manha", data: "2026-12-16" });
  });

  it("desmarcar remove e desmarcar o que não existe não lança", async () => {
    await marcar("manha", "2026-12-16");
    await desmarcar("manha", "2026-12-16");
    expect(await db.marcacoes.count()).toBe(0);
    await expect(desmarcar("manha", "2026-12-16")).resolves.toBeUndefined();
  });

  it("useMarcacoesDoDia só traz o dia pedido e reage a marcar/desmarcar", async () => {
    const { result } = renderHook(() => useMarcacoesDoDia("2026-12-16"));
    expect(result.current.size).toBe(0);
    await act(async () => {
      await marcar("manha", "2026-12-16");
      await marcar("manha", "2026-12-15");
    });
    await waitFor(() => expect([...result.current]).toEqual(["manha"]));
    await act(async () => {
      await desmarcar("manha", "2026-12-16");
    });
    await waitFor(() => expect(result.current.size).toBe(0));
  });

  it("marcação sobrevive a fechar e reabrir o banco", async () => {
    await marcar("manha", "2026-12-16");
    db.close();
    await db.open();
    expect(await db.marcacoes.get("manha@2026-12-16")).toBeTruthy();
  });
});

describe("useMarcacoesOtimistas na virada do dia", () => {
  it("gravação de ontem que termina depois da meia-noite não apaga o toque pendente de hoje", async () => {
    const resolvers: Array<() => void> = [];
    const original = db.marcacoes.put.bind(db.marcacoes);
    const put = vi.spyOn(db.marcacoes, "put").mockImplementation(
      (obj) => new Promise((ok) => resolvers.push(() => void original(obj).then(ok))) as never,
    );
    try {
      const { result, rerender } = renderHook(({ d }) => useMarcacoesOtimistas(d), { initialProps: { d: "2026-12-16" } });
      await waitFor(() => expect(result.current.marcadas).toBeDefined());
      act(() => result.current.alternar("agua", true)); // 23:59, gravação em voo
      rerender({ d: "2026-12-17" }); // meia-noite
      await waitFor(() => expect(result.current.marcadas).toBeDefined());
      act(() => result.current.alternar("manha", true)); // primeiro toque do dia novo, em voo
      expect(result.current.marcadas?.has("manha")).toBe(true);
      await act(async () => {
        resolvers[0](); // a de ontem termina agora
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(result.current.marcadas?.has("manha")).toBe(true);
      expect(result.current.marcadas?.has("agua")).toBe(false);
    } finally {
      for (const r of resolvers.slice(1)) r();
      put.mockRestore();
    }
  });
});
