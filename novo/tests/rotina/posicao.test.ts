import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { hhmmDe, posicaoDaVez } from "@/rotina/posicao";

// E6, Task 11c (G8): a posição da vez com o exemplo (3 instruções; início e intervalo do exemplo, nunca os dela).
const p = PERFIL.posicoes!;
const ORDEM = p.ordem;
const n = ORDEM.length;
const DIA = "2026-12-16";

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
/** A hora da k-ésima pausa do dia (k = 0 é a primeira), no meio do intervalo. */
const pausa = (k: number, intervalo = p.intervaloMin) => hhmm(p.inicioMin + k * intervalo + Math.floor(intervalo / 2));

describe("posicaoDaVez", () => {
  it("o exemplo tem 3 posições (com 3, um passo de 3 por dia repetiria o começo)", () => {
    expect(n).toBe(3);
  });

  it("a posição muda a cada pausa do intervalo dado", () => {
    const a = posicaoDaVez(p, DIA, pausa(1));
    const b = posicaoDaVez(p, DIA, pausa(2));
    expect(a.agora).not.toBe(b.agora);
    // A seguinte pausa é exatamente a "depois" da anterior.
    expect(b.agora).toBe(a.depois);
    // Dentro da mesma pausa, não muda.
    expect(posicaoDaVez(p, DIA, hhmm(p.inicioMin + p.intervaloMin)).agora).toBe(a.agora);
    expect(posicaoDaVez(p, DIA, hhmm(p.inicioMin + 2 * p.intervaloMin - 1)).agora).toBe(a.agora);
  });

  it("'depois' é a seguinte na ordem, com volta ao início", () => {
    for (let k = 0; k < n + 1; k++) {
      const { agora, depois } = posicaoDaVez(p, DIA, pausa(k));
      expect(depois).toBe(ORDEM[(ORDEM.indexOf(agora) + 1) % n]);
    }
    // Alguma pausa do dia cai na última da ordem, e o "depois" dela é a primeira.
    const ultima = Array.from({ length: n }, (_, k) => posicaoDaVez(p, DIA, pausa(k))).find((x) => x.agora === ORDEM[n - 1])!;
    expect(ultima.depois).toBe(ORDEM[0]);
  });

  it("antes de p.inicioMin usa a primeira pausa do dia", () => {
    const primeira = posicaoDaVez(p, DIA, hhmm(p.inicioMin));
    expect(posicaoDaVez(p, DIA, "00:00")).toEqual(primeira);
    expect(posicaoDaVez(p, DIA, hhmm(p.inicioMin - 1))).toEqual(primeira);
    expect(posicaoDaVez(p, DIA, pausa(1))).not.toEqual(primeira);
  });

  it("dias seguidos não começam na mesma posição", () => {
    const comecos = Array.from({ length: 7 }, (_, d) => {
      const data = `2026-12-${String(14 + d).padStart(2, "0")}`;
      return posicaoDaVez(p, data, hhmm(p.inicioMin)).agora;
    });
    for (let d = 1; d < comecos.length; d++) expect(comecos[d]).not.toBe(comecos[d - 1]);
    // Na virada do ano e do mês também (a conta é por dias de calendário, não pelo dia do mês).
    expect(posicaoDaVez(p, "2027-01-01", hhmm(p.inicioMin)).agora).not.toBe(posicaoDaVez(p, "2026-12-31", hhmm(p.inicioMin)).agora);
  });

  it("intervalo diferente muda a sequência (o planejador e o bloco passam o mesmo)", () => {
    const outro = { ...p, intervaloMin: p.intervaloMin * 2 };
    // Na 3ª pausa do intervalo do perfil, o intervalo dobrado ainda está na 2ª.
    const hora = pausa(2);
    expect(posicaoDaVez(outro, DIA, hora).agora).not.toBe(posicaoDaVez(p, DIA, hora).agora);
    // Mesmos parâmetros, mesma resposta: é só conta.
    expect(posicaoDaVez({ ...p }, DIA, hora)).toEqual(posicaoDaVez(p, DIA, hora));
  });

  it("data antes da âncora do motor não quebra o índice", () => {
    const r = posicaoDaVez(p, "1990-05-05", pausa(1));
    expect(ORDEM).toContain(r.agora);
    expect(ORDEM).toContain(r.depois);
  });

  it("hhmmDe dá a hora local do instante", () => {
    expect(hhmmDe(new Date(2026, 11, 16, 7, 5).getTime())).toBe("07:05");
    expect(hhmmDe(new Date(2026, 11, 16, 23, 59).getTime())).toBe("23:59");
  });
});
