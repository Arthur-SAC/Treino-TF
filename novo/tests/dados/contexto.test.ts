import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/dados/banco";
import { contextoAvaliacao, janelaMaximaDiasFeitos, todosCriterios } from "../../src/dados/contexto";
import { declarar } from "../../src/dados/declaracoes";
import { marcar } from "../../src/dados/marcacoes";
import type { Catalogo } from "../../src/catalogo";
import { PERFIL } from "@perfil";
import { somarDias } from "../../src/rotina/data";
import { nivelAtual } from "../../src/rotina/niveis";
import { CATALOGO } from "../../src/catalogo";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

describe("contextoAvaliacao", () => {
  it("parte da partida do perfil, sem cargas nem treinos", async () => {
    const c = await contextoAvaliacao("2026-12-16");
    expect(c.hoje).toBe("2026-12-16");
    expect(c.medidas).toEqual(PERFIL.partida.medidas);
    expect(c.cargas).toEqual({});
    expect(c.treinosPorSemana).toEqual({});
  });

  it("junta dias feitos dentro da janela e ignora os de fora", async () => {
    const J = janelaMaximaDiasFeitos();
    expect(J).toBeGreaterThan(0);
    const hoje = "2026-12-16";
    await marcar("manha", hoje);
    await marcar("manha", somarDias(hoje, -J)); // primeiro dia: a folha de hoje (janela até ontem) precisa dele
    await marcar("manha", somarDias(hoje, -J - 1)); // fora
    await marcar("manha", somarDias(hoje, 1)); // futuro, fora
    const c = await contextoAvaliacao(hoje);
    expect([...c.diasFeitos.manha].sort()).toEqual([somarDias(hoje, -J), hoje]);
  });

  it("Rabisco só de sábado, marcado nos 4 sábados anteriores: sábado de manhã sem marcar continua Nv 2 (pelo banco)", async () => {
    const sabado = "2026-12-19";
    for (const n of [7, 14, 21, 28]) await marcar("rabisco", somarDias(sabado, -n));
    const c = await contextoAvaliacao(sabado);
    const rabisco = CATALOGO.atributos.find((a) => a.id === "rabisco")!;
    expect(nivelAtual(rabisco, c)).toBe(2);
  });

  it("J percorre também regras dentro de `qualquer` (A19)", () => {
    const cat = {
      fases: [],
      itens: [],
      instrucoes: {}, exercicios: [], treinos: [],
      atributos: [
        {
          id: "a", nome: "A", cor: "vinho",
          niveis: [
            {
              numero: 1, nome: "N",
              criterios: [
                {
                  id: "c", descricao: "d", tipo: "calculado",
                  regra: {
                    tipo: "qualquer",
                    regras: [
                      { tipo: "dias-feitos", item: "x", dias: 3, janelaDias: 10 },
                      { tipo: "qualquer", regras: [{ tipo: "dias-feitos", item: "y", dias: 3, janelaDias: 45 }, { tipo: "medida-max", medida: "massa", valor: 80 }] },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    } as unknown as Catalogo;
    expect(janelaMaximaDiasFeitos(cat)).toBe(45);
  });

  it("declaração de critério que não existe mais no catálogo é ignorada", async () => {
    const existente = todosCriterios().find((c) => c.tipo === "declarado")!;
    expect(existente).toBeTruthy();
    await declarar(existente.id, "2026-12-10");
    await declarar("criterio-que-sumiu", "2026-12-10");
    const c = await contextoAvaliacao("2026-12-16");
    expect(c.declaracoes).toEqual({ [existente.id]: "2026-12-10" });
  });
});
