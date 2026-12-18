import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useHoje } from "@/rotina/useHoje";

afterEach(() => vi.useRealTimers());

describe("useHoje", () => {
  it("troca de dia ao voltar do fundo depois da meia-noite", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59));
    const { result } = renderHook(() => useHoje());
    expect(result.current).toBe("2026-12-16");
    vi.setSystemTime(new Date(2026, 11, 17, 0, 5));
    act(() => {
      Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current).toBe("2026-12-17");
  });
  it("troca de dia com o app aberto atravessando a meia-noite (intervalo de 60 s)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59, 30));
    const { result } = renderHook(() => useHoje());
    expect(result.current).toBe("2026-12-16");
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(result.current).toBe("2026-12-17");
  });
  it("troca de dia no focus da janela", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59));
    const { result } = renderHook(() => useHoje());
    vi.setSystemTime(new Date(2026, 11, 17, 8, 0));
    act(() => { window.dispatchEvent(new Event("focus")); });
    expect(result.current).toBe("2026-12-17");
  });
  it("não re-renderiza quando o dia não mudou", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 10, 0));
    let renders = 0;
    renderHook(() => { renders++; return useHoje(); });
    const antes = renders;
    act(() => { vi.advanceTimersByTime(180_000); });
    expect(renders).toBe(antes);
  });
});
