// tests/lib/today-routine-carro.test.ts
// Modo "carro" (spec 2026-12-10 §3.4): sai do trabalho 16:00, come o lanche no
// carro parado, treina 16:30; sem a caminhada do dia útil.
import { describe, it, expect } from "vitest";
import { buildDayRoutine, metaCaminhadaMin } from "../../src/lib/today-routine";

const itens = (dow: number, modo?: Parameters<typeof buildDayRoutine>[3]) =>
  buildDayRoutine(dow, 2, [], modo).blocks.flatMap((b) => b.items);
const acha = (dow: number, id: string, modo?: Parameters<typeof buildDayRoutine>[3]) => itens(dow, modo).find((i) => i.id === id);

describe("dia útil no modo carro", () => {
  it("segunda: lanche 16:00 no carro, treino 16:30, cães 18:15, sem caminhada do trabalho", () => {
    const lanche = acha(1, "lanche-saida", "carro")!;
    expect(lanche.defaultTime).toBe("16:00");
    expect(lanche.subtitle).toBe("No carro, parada, antes de dirigir");
    const treino = acha(1, "treino", "carro")!;
    expect(treino.defaultTime).toBe("16:30");
    expect(treino.subtitle).toBe("Aquecimento, força, cardio e alongamento");
    expect(acha(1, "caes", "carro")!.defaultTime).toBe("18:15");
    expect(acha(1, "caminhada-trabalho", "carro")).toBeUndefined();
  });

  it("nenhum texto do dia útil de carro manda andar até a academia", () => {
    const textos = itens(1, "carro").map((i) => `${i.label} ${i.subtitle ?? ""}`).join(" | ");
    expect(textos).not.toMatch(/a pé|50 min a pé|caminhada até|sair às 16h/i);
  });

  it("sábado e domingo são iguais aos do modo caminhada", () => {
    expect(itens(6, "carro")).toEqual(itens(6, "caminhada"));
    expect(itens(0, "carro")).toEqual(itens(0, "caminhada"));
  });

  it("o modo caminhada (A pé) continua como era", () => {
    expect(acha(1, "lanche-saida", "caminhada")!.defaultTime).toBe("15:30");
    expect(acha(1, "treino", "caminhada")!.defaultTime).toBe("17:00");
    expect(acha(1, "caminhada-trabalho", "caminhada")).toBeDefined();
  });

  it("a meta de caminhada do dia útil de carro é só a dos cães; no fim de semana é a cheia", () => {
    expect(metaCaminhadaMin(120, "carro", 1)).toBe(60);
    expect(metaCaminhadaMin(120, "carro", 6)).toBe(120);
    expect(metaCaminhadaMin(120, "carro", 0)).toBe(120);
    expect(metaCaminhadaMin(120, "caminhada", 1)).toBe(120);
  });
});
