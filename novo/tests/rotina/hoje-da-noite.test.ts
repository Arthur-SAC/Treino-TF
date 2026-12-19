import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hojeDaNoite, hojeISO } from "@/rotina/data";

// E6, Task 14c (G9): a noite vira às 4h, como o dia de medir.
describe("hojeDaNoite", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("de 00:00 a 03:59 ainda é a noite do dia anterior", () => {
    vi.setSystemTime(new Date(2026, 11, 18, 0, 0));
    expect(hojeDaNoite()).toBe("2026-12-17");
    vi.setSystemTime(new Date(2026, 11, 18, 0, 30));
    expect(hojeDaNoite()).toBe("2026-12-17");
    vi.setSystemTime(new Date(2026, 11, 18, 3, 59));
    expect(hojeDaNoite()).toBe("2026-12-17");
  });

  it("das 4h em diante é o dia do calendário", () => {
    vi.setSystemTime(new Date(2026, 11, 18, 4, 0));
    expect(hojeDaNoite()).toBe(hojeISO());
    vi.setSystemTime(new Date(2026, 11, 17, 23, 30));
    expect(hojeDaNoite()).toBe("2026-12-17");
  });

  it("vira o ano e o mês certo", () => {
    vi.setSystemTime(new Date(2027, 0, 1, 1, 0));
    expect(hojeDaNoite()).toBe("2026-12-31");
  });
});
