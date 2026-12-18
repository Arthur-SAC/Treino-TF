import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { agoraMs, diaMes, diaSemana, diasEntre, hojeDeMedir, hojeISO, inicioDaSemanaISO, semanaISO, semanasEntre, somarDias } from "@/rotina/data";

describe("data", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("hojeISO usa a data local: 22:30 do dia 16 em UTC−3 ainda é 16", () => {
    vi.setSystemTime(new Date("2026-12-17T01:30:00Z")); // 22:30 em UTC−3
    expect(hojeISO()).toBe("2026-12-16");
  });
  it("hojeDeMedir: o dia de medir começa às 4h (00:20 e 03:59 ainda são o dia anterior)", () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 20));
    expect(hojeDeMedir()).toBe("2026-12-22");
    vi.setSystemTime(new Date(2026, 11, 23, 3, 59));
    expect(hojeDeMedir()).toBe("2026-12-22");
    vi.setSystemTime(new Date(2026, 11, 23, 4, 0));
    expect(hojeDeMedir()).toBe("2026-12-23");
    vi.setSystemTime(new Date(2027, 0, 1, 1, 0));
    expect(hojeDeMedir()).toBe("2026-12-31");
  });
  it("agoraMs devolve o instante", () => {
    vi.setSystemTime(new Date("2026-12-17T01:30:00Z"));
    expect(agoraMs()).toBe(Date.parse("2026-12-17T01:30:00Z"));
  });
  it("semanaISO", () => {
    expect(semanaISO("2026-12-16")).toBe("2026-W51");
    expect(semanaISO("2027-01-01")).toBe("2026-W53"); // 2026 tem 53 semanas
    expect(semanaISO("2027-01-04")).toBe("2027-W01");
    expect(semanaISO("2026-12-20")).toBe("2026-W51"); // domingo fecha a semana
  });
  it("semanasEntre atravessa o ano e aceita negativo", () => {
    expect(semanasEntre("2026-W51", "2027-W02")).toBe(4); // W51, W52, W53, W01, W02
    expect(semanasEntre("2026-W51", "2026-W49")).toBe(-2);
    expect(() => semanasEntre("2026-51", "2026-W51")).toThrow('Semana inválida: "2026-51"');
  });
  it("inicioDaSemanaISO devolve a segunda da semana, também na que atravessa o ano", () => {
    expect(inicioDaSemanaISO("2026-W51")).toBe("2026-12-14");
    expect(inicioDaSemanaISO("2026-W53")).toBe("2026-12-28");
    expect(inicioDaSemanaISO("2026-W01")).toBe("2025-12-29"); // 1/1/2026 é quinta
    expect(inicioDaSemanaISO("2027-W01")).toBe("2027-01-04");
    expect(() => inicioDaSemanaISO("2026-W5")).toThrow('Semana inválida: "2026-W5"');
  });
  it("diaSemana, somarDias e diasEntre", () => {
    expect(diaSemana("2026-12-16")).toBe(3);
    expect(diaSemana("2026-12-18")).toBe(5);
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2026-12-16", -28)).toBe("2026-11-18");
    expect(diasEntre("2026-12-16", "2027-01-01")).toBe(16);
  });
});

describe("diaMes", () => {
  it("2026-12-15 vira 15/12", () => expect(diaMes("2026-12-15")).toBe("15/12"));
});
