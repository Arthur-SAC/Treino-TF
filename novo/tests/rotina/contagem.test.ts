import { describe, expect, it } from "vitest";
import { AVISO_ATE_MS, avisoDoFim, formatarTempo, iniciarContagem, pausarContagem, restanteMs, retomarContagem } from "@/rotina/contagem";

describe("contagem (pura)", () => {
  it("contagem: iniciar(agora=0, 120) → restante 120000; pausar em 30000 e retomar em 90000 → restante em 100000 é 80000; nunca negativo", () => {
    const c = iniciarContagem(0, 120);
    expect(restanteMs(c, 0)).toBe(120_000);
    expect(restanteMs(c, 30_000)).toBe(90_000);

    const pausada = pausarContagem(c, 30_000);
    expect(pausada.fimEm).toBeNull();
    expect(restanteMs(pausada, 60_000)).toBe(90_000); // pausada não anda
    expect(pausarContagem(pausada, 70_000)).toEqual(pausada); // pausar de novo não muda

    const retomada = retomarContagem(pausada, 90_000);
    expect(restanteMs(retomada, 100_000)).toBe(80_000);
    expect(retomarContagem(retomada, 95_000)).toEqual(retomada); // retomar correndo não muda

    expect(restanteMs(retomada, 10_000_000)).toBe(0);
    expect(restanteMs(pausarContagem(retomada, 10_000_000), 10_000_001)).toBe(0);
  });

  it("formatarTempo: 120000 → '2:00'; 4001 → '0:05' (arredonda pra cima); 3600000 → '60:00'", () => {
    expect(formatarTempo(120_000)).toBe("2:00");
    expect(formatarTempo(4001)).toBe("0:05");
    expect(formatarTempo(3_600_000)).toBe("60:00");
    expect(formatarTempo(59_001)).toBe("1:00");
    expect(formatarTempo(0)).toBe("0:00");
    expect(formatarTempo(-500)).toBe("0:00");
  });
});

describe("avisoDoFim (regra única do aviso no fim)", () => {
  it("antes do fim e pausada → null; no fim e até 10 s depois → 'avisar'; mais de 10 s depois → 'tarde'", () => {
    const c = iniciarContagem(0, 20);
    expect(avisoDoFim(c, 0)).toBeNull();
    expect(avisoDoFim(c, 19_999)).toBeNull();
    expect(avisoDoFim(c, 20_000)).toBe("avisar");
    expect(avisoDoFim(c, 30_000)).toBe("avisar"); // 10 s depois ainda vale
    expect(avisoDoFim(c, 30_001)).toBe("tarde");
    expect(avisoDoFim(pausarContagem(c, 5_000), 100_000)).toBeNull(); // pausada não acaba
    expect(AVISO_ATE_MS).toBe(10_000);
  });

  it("pausar depois do fim não pausa: a contagem segue acabada e o aviso do fim ainda vale", () => {
    const c = iniciarContagem(0, 20);
    expect(pausarContagem(c, 20_000)).toBe(c);
    expect(pausarContagem(c, 20_150)).toBe(c);
    expect(avisoDoFim(pausarContagem(c, 20_150), 20_200)).toBe("avisar");
    expect(pausarContagem(c, 19_999).fimEm).toBeNull(); // antes do fim pausa como sempre
  });

  it("pausar/retomar são genéricas: devolvem o mesmo tipo com os campos extras", () => {
    const d = { ...iniciarContagem(0, 90), origem: { prescricao: "p", ordem: 1 } };
    const p = pausarContagem(d, 30_000);
    const r = retomarContagem(p, 40_000);
    expect(p.origem).toEqual({ prescricao: "p", ordem: 1 });
    expect(r.origem).toEqual({ prescricao: "p", ordem: 1 });
  });
});
