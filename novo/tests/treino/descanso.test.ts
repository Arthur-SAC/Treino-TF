import { describe, expect, it } from "vitest";
import { pausarContagem, restanteMs, retomarContagem } from "@/rotina/contagem";
import { iniciarDescanso, type Descanso } from "@/treino/descanso";

const o: Descanso["origem"] = { prescricao: "elevacao-maquina", ordem: 1 };

describe("descanso (puro)", () => {
  it("90 s: aos 30 s restam 60 s, e a origem vem junto", () => {
    const d = iniciarDescanso(0, 90, o);
    expect(restanteMs(d, 30_000)).toBe(60_000);
    expect(d.origem).toEqual(o);
  });

  it("pausar e retomar (da contagem) preservam a origem no tipo e no valor", () => {
    const p: Descanso = pausarContagem(iniciarDescanso(0, 90, o), 30_000);
    expect(p.origem).toEqual(o);
    const r: Descanso = retomarContagem(p, 100_000);
    expect(restanteMs(r, 130_000)).toBe(30_000);
  });
  // "nunca negativo" e "m:ss arredondando pra cima" já são testados em tests/rotina/contagem.test.ts.
});
