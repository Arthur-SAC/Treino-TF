import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { CATALOGO } from "@/catalogo";
import { planejar } from "@/nativo/planejar";
import { PADRAO_LEMBRETES, type EstadoLembretes } from "@/nativo/tipos";
import { TEXTOS_LEMBRETE } from "@/nativo/textos";

// E6, Task 22: os textos das notificações são neutros (vão pra tela de bloqueio) e passam no `expoe` do perfil.

/** Uma semana inteira, de cada fase, com medir no meio, mais todas as posições e todas as horas possíveis. */
function todosOsTextos(): string[] {
  const textos: string[] = [];
  for (const fase of CATALOGO.fases) {
    for (const tipo of ["pesagem", "completo"] as const) {
      const estado: EstadoLembretes = {
        faseAtual: fase.id, feitosHoje: new Set(), feitosNaNoite: new Set(), treinouHoje: false,
        rampa: { inicio: null, noites: [] }, proximoMedir: { tipo, data: "2026-12-18" },
      };
      for (const l of planejar(new Date(2026, 11, 14, 0, 0), PADRAO_LEMBRETES, estado, CATALOGO)) textos.push(l.titulo, l.corpo);
    }
  }
  for (const id of PERFIL.posicoes?.ordem ?? []) textos.push(TEXTOS_LEMBRETE.pausa.corpo(CATALOGO.instrucoes[id].titulo!));
  for (const id of PERFIL.posicoes?.ordem ?? []) textos.push(TEXTOS_LEMBRETE.pausa.comAgua(TEXTOS_LEMBRETE.pausa.corpo(CATALOGO.instrucoes[id].titulo!)));
  textos.push(TEXTOS_LEMBRETE.pausa.comAgua(TEXTOS_LEMBRETE.pausa.semPosicao));
  textos.push(TEXTOS_LEMBRETE.pausa.titulo, TEXTOS_LEMBRETE.pausa.semPosicao, TEXTOS_LEMBRETE.treino.titulo, TEXTOS_LEMBRETE.medir.corpo);
  textos.push(...Object.values(TEXTOS_LEMBRETE.medir.titulo), TEXTOS_LEMBRETE.pc.corpo("23:59"), TEXTOS_LEMBRETE.ler.corpo("23:59"));
  return textos;
}

describe("textos dos lembretes", () => {
  it("todo título e corpo possível passa no EXPOE", () => {
    const textos = todosOsTextos();
    expect(textos.length).toBeGreaterThan(50);
    expect(textos.filter((t) => !t.trim())).toEqual([]);
    expect(textos.filter((t) => PERFIL.expoe(t))).toEqual([]);
  });

  it("o EXPOE do exemplo pega o que expõe (a varredura não é vazia)", () => {
    expect(PERFIL.expoe(TEXTOS_LEMBRETE.pausa.corpo("Um segredo"))).toBe(true);
  });

  it("textos fixos do motor", () => {
    expect(TEXTOS_LEMBRETE.medir.corpo).toBe("Em jejum, antes do café");
    expect(TEXTOS_LEMBRETE.pc.corpo("23:10")).toContain("23:10");
    expect(TEXTOS_LEMBRETE.ler.corpo("23:10")).toContain("23:10");
  });
});
