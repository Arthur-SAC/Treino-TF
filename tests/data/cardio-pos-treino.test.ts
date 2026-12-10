import { describe, it, expect } from "vitest";
import { EXERCISES } from "../../src/data/exercises-seed";
import { ALL_TEMPLATES } from "../../src/data/all-templates";
import { CYCLE_TO_GOAL, type CycleId } from "../../src/data/cycles-seed";
import { cardioPosTreinoNoModo, CARDIO_POS_TREINO, CARDIO_MIN_POR_DIA } from "../../src/lib/session-order";
import { problemasDaExecucao } from "../../src/lib/execucao";
import { isTimeBased } from "../../src/lib/progression";

// 2026-11-04: ela pediu pra acelerar a fase 1. A caminhada de 5 km já é a zona
// 2 do dia; o acelerador que sobra é 15-20 min de cardio leve logo depois da
// força, só enquanto o plano é de déficit. Em 2026-12-10 virou 20 min na ter e
// qui e 10 min na seg, qua e sex (resposta C4 (b)).
const ex = EXERCISES.find((e) => e.id === CARDIO_POS_TREINO);
const texto = ex ? [ex.name, ex.description, ex.successCue ?? "", ...(ex.proTips ?? []), ex.easierVariation ?? "", ex.harderVariation ?? ""].join(" | ") : "";
const deficit = (t: { cycle?: string }) => CYCLE_TO_GOAL[t.cycle as CycleId] === "deficit";

describe("cardio pós-treino", () => {
  it("existe no catálogo, é de cardio e o texto cita os dois tempos, 10 e 20 min", () => {
    expect(ex).toBeTruthy();
    expect(ex!.category).toBe("cardio");
    expect(ex!.name).toBe("Cardio leve pós-treino (10 ou 20 min)");
    expect(texto).toMatch(/\b10\b/);
    expect(texto).toMatch(/\b20\b/);
    expect(texto).toMatch(/6\s*%/);
    expect(texto).toMatch(/No dia a pé e no modo esteira este item some: a caminhada ou a esteira longa já é o cardio do dia/);
  });

  it("o tempo do dia é 10 min na seg/qua/sex e 20 min na ter/qui", () => {
    expect(CARDIO_MIN_POR_DIA).toEqual({ 1: 10, 2: 20, 3: 10, 4: 20, 5: 10 });
    for (const t of ALL_TEMPLATES.filter(deficit)) {
      const item = t.exercises.find((e) => e.exerciseId === CARDIO_POS_TREINO)!;
      const dia = t.dayOfWeek as 1 | 2 | 3 | 4 | 5;
      expect({ id: t.id, rep: item.repsTarget }).toEqual({ id: t.id, rep: `${CARDIO_MIN_POR_DIA[dia]}min` });
    }
  });

  it("o cardio é o penúltimo item quando o template tem alongamento", () => {
    for (const t of ALL_TEMPLATES.filter(deficit)) {
      const ult = t.exercises.at(-1)!;
      if (ult.block !== "alongamento") continue;
      expect({ id: t.id, penultimo: t.exercises.at(-2)?.exerciseId }).toEqual({ id: t.id, penultimo: CARDIO_POS_TREINO });
    }
  });

  it("diz a intensidade com número e o teste da conversa", () => {
    expect(texto).toMatch(/\d+\s*-\s*\d+\s*%/);
    expect(texto).toMatch(/conversa/i);
    expect(ex!.successCue).toBeTruthy();
  });

  it("os 4 exercícios da moldura existem, na categoria certa e com execução válida", () => {
    const esperado: Record<string, string> = {
      "aquecimento-inferior": "aquecimento", "aquecimento-superior": "aquecimento",
      "alongamento-inferior": "mobilidade", "alongamento-superior": "mobilidade",
    };
    for (const [id, cat] of Object.entries(esperado)) {
      const e = EXERCISES.find((x) => x.id === id);
      expect({ id, existe: !!e }).toEqual({ id, existe: true });
      expect(e!.category).toBe(cat);
      expect(e!.execucao).toBeTruthy();
      expect({ id, problemas: problemasDaExecucao(e!.execucao!, e!.equipment) }).toEqual({ id, problemas: [] });
    }
    const sup = EXERCISES.find((x) => x.id === "aquecimento-superior")!;
    expect(JSON.stringify(sup.execucao)).toMatch(/nada acima da cabeça com carga/i);
    expect(JSON.stringify(EXERCISES.find((x) => x.id === "alongamento-inferior")!.execucao)).toMatch(/o lado puxado da pelve faz uma vez a mais/i);
  });

  it("não chama atenção: entra até na primeira semana da Entrada", () => {
    expect(ex!.exposureLevel).toBeLessThanOrEqual(1);
  });

  it("entra em todo treino de déficit, uma vez só, por último ou logo antes do alongamento", () => {
    for (const t of ALL_TEMPLATES.filter(deficit)) {
      const itens = t.exercises.filter((e) => e.exerciseId === CARDIO_POS_TREINO);
      expect({ id: t.id, n: itens.length }).toEqual({ id: t.id, n: 1 });
      // O alongamento é o que fecha a sessão; sem ele, o cardio é o último.
      const comAlongamento = t.exercises.at(-1)!.block === "alongamento";
      const i = t.exercises.findIndex((e) => e.exerciseId === CARDIO_POS_TREINO);
      expect({ id: t.id, i }).toEqual({ id: t.id, i: t.exercises.length - (comAlongamento ? 2 : 1) });
      expect({ id: t.id, bloco: t.exercises[i].block }).toEqual({ id: t.id, bloco: "final" });
      expect(isTimeBased(t.exercises[i].repsTarget)).toBe(true);
    }
  });

  it("não entra na construção nem na manutenção — lá a balança sobe de propósito", () => {
    const fora = ALL_TEMPLATES.filter((t) => !deficit(t))
      .filter((t) => t.exercises.some((e) => e.exerciseId === CARDIO_POS_TREINO))
      .map((t) => t.id);
    expect(fora).toEqual([]);
  });

  it("o cardio pós-treino fica no carro e na pausa; só a caminhada e a esteira já são o cardio", () => {
    const tpl = ALL_TEMPLATES.find(deficit)!;
    expect(cardioPosTreinoNoModo(tpl.exercises, "carro")).toEqual(tpl.exercises);
    expect(cardioPosTreinoNoModo(tpl.exercises, "pausada")).toEqual(tpl.exercises);
    for (const modo of ["caminhada", "esteira"] as const) {
      expect(cardioPosTreinoNoModo(tpl.exercises, modo).some((e) => e.exerciseId === CARDIO_POS_TREINO)).toBe(false);
    }
  });
});
