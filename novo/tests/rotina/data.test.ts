import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  agoraMs, diaMes, diaSemana, diasEntre, ehData, HHMM, hojeDeMedir, hojeISO, inicioDaSemanaISO, minutosDoDia, semanaISO, semanasEntre, somarDias,
} from "@/rotina/data";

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

// M6 (revisão final da E6): a hora HH:MM, os minutos do dia e a data válida moram num lugar só.
describe("HHMM, minutosDoDia e ehData (um só, em rotina/data)", () => {
  it("HHMM aceita 00:00 a 23:59 e recusa o resto", () => {
    for (const h of ["00:00", "06:40", "23:59"]) expect(HHMM.test(h), h).toBe(true);
    for (const h of ["24:00", "7:00", "07:60", "07:00 ", "", "0700"]) expect(HHMM.test(h), h).toBe(false);
  });
  it("minutosDoDia: HH:MM em minutos desde a meia-noite", () => {
    expect(minutosDoDia("00:00")).toBe(0);
    expect(minutosDoDia("06:40")).toBe(400);
    expect(minutosDoDia("23:59")).toBe(1439);
  });
  it("ehData: AAAA-MM-DD de um dia que existe", () => {
    expect(ehData("2026-12-18")).toBe(true);
    expect(ehData("2028-02-29")).toBe(true);
    for (const v of ["2026-02-31", "2027-02-29", "2026-13-01", "2026-1-01", 20261218, null]) expect(ehData(v), String(v)).toBe(false);
  });
});

describe("as regras de hora e data não voltam a se repetir (M6)", () => {
  const SRC = join(__dirname, "../../src");
  const listar = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
  it("o regex de HH:MM, a conta de minutos e o teste de data só existem em rotina/data.ts", () => {
    const fora = listar(SRC)
      .filter((f) => !f.replaceAll("\\", "/").endsWith("rotina/data.ts"))
      .filter((f) => {
        const t = readFileSync(f, "utf8");
        return t.includes("[0-5]\\d$/") || /slice\(0, 2\)\) \* 60/.test(t) || /split\(":"\)\.map\(Number\)/.test(t) || /\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$/.test(t);
      })
      .map((f) => f.slice(SRC.length + 1));
    expect(fora).toEqual([]);
  });
});
