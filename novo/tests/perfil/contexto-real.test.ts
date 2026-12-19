import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { db } from "@/dados/banco";
import { contextoAvaliacao, useContextoAvaliacao } from "@/dados/contexto";
import { concluirSessao, criarSessao, gravarSerie } from "@/dados/sessoes";
import { CATALOGO, type Id } from "@/catalogo";
import { PARTIDA } from "@perfil";
import { criterioCumprido, type ContextoAvaliacao } from "@/rotina/niveis";
import { semanaISO } from "@/rotina/data";

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

async function treinoFeito(data: string, exercicio: Id, kg: number, reps: number, concluir = true): Promise<number> {
  const id = await criarSessao("t", data, "academia-1", 1);
  await gravarSerie(id, exercicio, 0, exercicio, { kg, reps, feitoEm: 2 });
  if (concluir) await concluirSessao(id, 3);
  return id;
}

const criterio = (id: string) => {
  for (const a of CATALOGO.atributos) for (const n of a.niveis) for (const c of n.criterios) if (c.id === id) return c;
  throw new Error(id);
};

describe("contextoAvaliacao com treino", () => {
  it("traz as cargas e os treinos por semana gravados", async () => {
    await treinoFeito("2026-12-16", "hip-thrust", 45, 8);
    const ctx = await contextoAvaliacao("2026-12-18");
    expect(ctx.cargas["hip-thrust"]).toContainEqual({ kg: 45, reps: 8 });
    expect(ctx.treinosPorSemana[semanaISO("2026-12-16")]).toBe(1);
  });

  it("critério carga-relativa do hip thrust cumpre com 45 kg × 8 e peso 90", async () => {
    await treinoFeito("2026-12-16", "hip-thrust", 45, 8);
    const base = await contextoAvaliacao("2026-12-18");
    const ctx: ContextoAvaliacao = { ...base, medidas: { ...base.medidas, peso: 90 } };
    const regra = { tipo: "carga-relativa" as const, exercicio: "hip-thrust", fatorPeso: 0.5, reps: 8 };
    expect(criterioCumprido({ id: "x", descricao: "x", tipo: "calculado", regra }, ctx)).toBe(true);
  });

  it("inferior-n2-carga cumpre só com a máquina e só com a barra, cada uma pelo seu fator", async () => {
    const min = 0.5 * PARTIDA.medidas.peso!; // 47,75 kg com o peso de partida
    expect(min).toBeCloseTo(47.75);
    const c = criterio("inferior-n2-carga");
    for (const ex of ["hip-thrust-maquina", "hip-thrust"]) {
      await db.delete();
      await db.open();
      const hoje = "2026-12-18";
      expect(criterioCumprido(c, await contextoAvaliacao(hoje))).toBe(false);
      await treinoFeito("2026-12-16", ex, 47.75, 8);
      expect(criterioCumprido(c, await contextoAvaliacao(hoje))).toBe(true);
    }
  });

  it("concluir uma sessão muda o useContextoAvaliacao sem remontar", async () => {
    const { result } = renderHook(() => useContextoAvaliacao("2026-12-18"));
    await waitFor(() => expect(result.current).toBeDefined());
    expect(result.current!.cargas["hip-thrust"]).toBeUndefined();
    const id = await treinoFeito("2026-12-16", "hip-thrust", 45, 8, false);
    await act(async () => {});
    expect(result.current!.cargas["hip-thrust"]).toBeUndefined(); // rascunho não entra
    await act(async () => {
      await concluirSessao(id, 9);
    });
    await waitFor(() => expect(result.current!.cargas["hip-thrust"]).toEqual([{ kg: 45, reps: 8 }]));
    expect(result.current!.treinosPorSemana[semanaISO("2026-12-16")]).toBe(1);
  });
});
