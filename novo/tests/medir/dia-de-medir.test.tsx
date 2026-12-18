import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/dados/banco";
import { semearPartida } from "@/dados/medicoes";
import { useSituacaoDoDia } from "@/medir/useSituacaoDoDia";

// Sem mock do relógio: só o Date falso. Partida do exemplo na quarta 16/12; a próxima é a quarta 23/12.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});
afterEach(() => vi.useRealTimers());

const voltarPraFrente = () =>
  act(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

describe("o dia de medir começa às 4h", () => {
  it("00:20 da quarta ainda é terça: livre; às 04:00 trava", async () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 20));
    const { result } = renderHook(() => useSituacaoDoDia());
    await waitFor(() => expect(result.current).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-23" } }));
    vi.setSystemTime(new Date(2026, 11, 23, 4, 0));
    voltarPraFrente();
    await waitFor(() => expect(result.current).toMatchObject({ status: "pendente", ciclo: "2026-12-23", atrasado: false }));
  });
});
