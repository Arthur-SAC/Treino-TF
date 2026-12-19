import { afterEach, describe, expect, it, vi } from "vitest";
import { PERFIL } from "@perfil";
import { hojeDaNoite, hojeISO, somarDias } from "@/rotina/data";
import { ehData, horaDeDormir, horaPcDesliga, semanasCumpridas, situacaoDaRampa } from "@/rotina/sono";

// E6, Task 14c (G9): a rampa do sono com a `sonoRampa` do exemplo (começa depois da meia-noite e chega antes dela),
// nunca com os horários dela.
const rampa = PERFIL.metas.sonoRampa!;

/** "HH:MM" → minutos contados do meio-dia (a noite inteira fica crescente, passando da meia-noite). */
const daNoite = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return ((hh * 60 + mm - 12 * 60 + 24 * 60) % (24 * 60));
};
/** Semanas até o alvo, pelas contas do próprio exemplo. */
const ATE_O_ALVO = Math.ceil((daNoite(rampa.inicio) - daNoite(rampa.alvo)) / rampa.passoMin);

const INICIO = "2026-12-07"; // uma segunda
const dias = (de: string, n: number) => Array.from({ length: n }, (_, k) => somarDias(de, k));

describe("horaDeDormir", () => {
  it("começa no inicio da rampa", () => expect(horaDeDormir(rampa, 0)).toBe(rampa.inicio));

  it("cada semana cumprida adianta passoMin (passando pela meia-noite)", () => {
    expect(ATE_O_ALVO).toBeGreaterThan(2);
    for (let s = 1; s < ATE_O_ALVO; s++) {
      expect(daNoite(horaDeDormir(rampa, s - 1)) - daNoite(horaDeDormir(rampa, s))).toBe(rampa.passoMin);
    }
  });

  it("as semanas cumpridas chegam ao alvo e não passam", () => {
    expect(horaDeDormir(rampa, ATE_O_ALVO)).toBe(rampa.alvo);
    expect(horaDeDormir(rampa, ATE_O_ALVO + 1)).toBe(rampa.alvo);
    expect(horaDeDormir(rampa, 1000)).toBe(rampa.alvo);
    expect(daNoite(horaDeDormir(rampa, ATE_O_ALVO - 1))).toBeGreaterThan(daNoite(rampa.alvo));
  });
});

describe("semanasCumpridas", () => {
  it("semana com diasPraAvancar dias feitos avança quando termina", () => {
    const feitos = dias(INICIO, rampa.diasPraAvancar);
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 7), feitos)).toBe(1);
  });

  it("semana com menos de diasPraAvancar dias feitos não avança", () => {
    const feitos = dias(INICIO, rampa.diasPraAvancar - 1);
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 7), feitos)).toBe(0);
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 30), feitos)).toBe(0);
  });

  it("a semana em curso só conta quando fecha, mesmo já com os dias", () => {
    const feitos = dias(INICIO, rampa.diasPraAvancar);
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 6), feitos)).toBe(0);
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 7), feitos)).toBe(1);
  });

  it("semana falhada no meio não zera as outras", () => {
    const feitos = [...dias(INICIO, rampa.diasPraAvancar), ...dias(somarDias(INICIO, 14), rampa.diasPraAvancar)];
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 21), feitos)).toBe(2);
  });

  it("dia feito antes do início ou repetido não conta", () => {
    const feitos = [somarDias(INICIO, -1), somarDias(INICIO, -2), ...dias(INICIO, rampa.diasPraAvancar - 1), INICIO];
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, 7), feitos)).toBe(0);
  });

  it("hoje antes do início dá zero", () => {
    expect(semanasCumpridas(rampa, INICIO, somarDias(INICIO, -3), [])).toBe(0);
  });
});

describe("início inválido ou ausente (revisão)", () => {
  it("semanasCumpridas com início que não é data dá zero, sem quebrar", () => {
    for (const lixo of ["", "ontem", "2026-12-1", "2026/12/07"]) {
      expect(semanasCumpridas(rampa, lixo, "2026-12-30", dias(INICIO, 20))).toBe(0);
    }
  });

  it("situacaoDaRampa sem início (bloco nunca aberto): semana 0, hora do início da rampa", () => {
    const s = situacaoDaRampa(rampa, null, "2026-12-16", dias(INICIO, 20));
    expect(s).toEqual({
      semana: 0, cumpridas: 0, nestaSemana: 0, deitar: rampa.inicio, pc: horaPcDesliga(rampa.inicio, rampa.leituraMin), noAlvo: false,
    });
    expect(situacaoDaRampa(rampa, "lixo", "2026-12-16", [])).toEqual(s);
  });

  it("situacaoDaRampa com início: a semana de agora, as noites dela e a hora", () => {
    const feitos = [...dias(INICIO, rampa.diasPraAvancar), "2026-12-14", "2026-12-15", "2026-12-17"];
    const s = situacaoDaRampa(rampa, INICIO, "2026-12-16", feitos);
    expect(s.semana).toBe(1);
    expect(s.cumpridas).toBe(1);
    expect(s.nestaSemana).toBe(2); // a do dia 17 ainda não chegou
    expect(s.deitar).toBe(horaDeDormir(rampa, 1));
    expect(s.noAlvo).toBe(false);
  });
});

describe("horaPcDesliga", () => {
  it("PC desliga leituraMin antes da hora de deitar", () => {
    const deitar = horaDeDormir(rampa, 0);
    expect(daNoite(deitar) - daNoite(horaPcDesliga(deitar, rampa.leituraMin))).toBe(rampa.leituraMin);
    expect(horaPcDesliga("23:10", 20)).toBe("22:50");
    expect(horaPcDesliga("00:10", 20)).toBe("23:50"); // volta pro dia anterior
  });
});

describe("a noite que passa da meia-noite", () => {
  afterEach(() => vi.useRealTimers());

  it("luz apagada marcada às 00:30 conta pra noite anterior (hojeDaNoite) e soma na semana certa", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Domingo à noite (último dia da 1ª semana), luz apagada às 00:30 da segunda.
    vi.setSystemTime(new Date(2026, 11, 14, 0, 30));
    const marca = hojeDaNoite();
    expect(marca).toBe("2026-12-13");
    expect(hojeISO()).toBe("2026-12-14"); // pelo calendário, já é a 2ª semana
    const feitos = [...dias(INICIO, rampa.diasPraAvancar - 1), marca];
    expect(semanasCumpridas(rampa, INICIO, "2026-12-14", feitos)).toBe(1);
    // Com a data do calendário, a mesma noite cairia na semana errada e a 1ª não avançaria.
    expect(semanasCumpridas(rampa, INICIO, "2026-12-14", [...dias(INICIO, rampa.diasPraAvancar - 1), hojeISO()])).toBe(0);
  });
});

// Task 26: Date.parse rola a data impossível pro mês seguinte (31/02 vira 03/03) e o início da rampa andava sozinho.
describe("ehData", () => {
  it("aceita data de calendário, inclusive 29/02 de ano bissexto", () => {
    expect(ehData("2026-12-18")).toBe(true);
    expect(ehData("2028-02-29")).toBe(true);
  });
  it("recusa data impossível, forma errada e o que não é texto", () => {
    for (const v of ["2026-02-31", "2026-02-29", "2026-13-01", "2026-04-31", "2026-00-10", "2026-12-00", "18/12/2026", "2026-12-1", 20261218, null]) {
      expect(ehData(v), String(v)).toBe(false);
    }
  });
});
