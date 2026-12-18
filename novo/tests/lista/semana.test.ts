import { describe, expect, it } from "vitest";
import { diasDaSemanaISO, mesDaSemana, rotuloDaSemana, semanaSeguinte } from "@/lista/semana";

describe("semana da lista", () => {
  it("dias da 2026-W51, de segunda a domingo", () =>
    expect(diasDaSemanaISO("2026-W51")).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]));
  it("2026-W53 atravessa o ano", () => {
    expect(diasDaSemanaISO("2026-W53")[0]).toBe("2026-12-28");
    expect(diasDaSemanaISO("2026-W53")[6]).toBe("2027-01-03");
  });
  it("semana seguinte à 2026-W53 é 2027-W01", () => expect(semanaSeguinte("2026-W53")).toBe("2027-W01"));
  it("semanaSeguinte anda n semanas, pra frente e pra trás", () => {
    expect(semanaSeguinte("2026-W51", 3)).toBe("2027-W01");
    expect(semanaSeguinte("2027-W01", -2)).toBe("2026-W52");
    expect(semanaSeguinte("2026-W51", 0)).toBe("2026-W51");
  });
  it("mês da semana é o da segunda", () => {
    expect(mesDaSemana("2026-W53")).toBe("2026-12");
    expect(mesDaSemana("2027-W01")).toBe("2027-01");
  });
  it("semana mal formada lança erro legível", () => {
    expect(() => diasDaSemanaISO("2026-51")).toThrow('Semana inválida: "2026-51"');
    expect(() => mesDaSemana("W51")).toThrow('Semana inválida: "W51"');
    expect(() => semanaSeguinte("")).toThrow('Semana inválida: ""');
  });
});

describe("rotuloDaSemana", () => {
  it("no mesmo mês, o mês sai uma vez: '14 a 20/12'", () => expect(rotuloDaSemana("2026-W51")).toBe("14 a 20/12"));
  it("a semana que atravessa o mês (e o ano) mostra os dois: '28/12 a 3/1'", () => expect(rotuloDaSemana("2026-W53")).toBe("28/12 a 3/1"));
  it("dia e mês sem zero à esquerda: '1 a 7/3'", () => expect(rotuloDaSemana("2027-W09")).toBe("1 a 7/3"));
});
