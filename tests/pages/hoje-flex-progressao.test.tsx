// tests/pages/hoje-flex-progressao.test.tsx
//
// Os dois alongamentos do Hoje (manhã e noite) apontavam pra sequência FIXA:
// a mesma coisa no dia 1 e no dia 200. Agora cada um resolve pela progressão
// da própria trilha (`flexDoDia`), igual ao que já existe pro item pélvico
// (`rotuloPelvicoDoDia`/`pelvicDoDia`). Estes testes travam três coisas: a
// fase 1 é o ponto de partida, a fase avança com a prática — e o requisito
// que mais importa, praticar de manhã não pode mexer na trilha da noite,
// porque `contarPraticasFlex` conta só os ids daquela trilha.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { db } from "../../src/lib/db";
import { INITIAL_PLAN } from "../../src/data/meal-plan-seed";
import { Today } from "../../src/pages/Today";
import { desbloquearTudo } from "../helpers/desbloquear";
import { hojeISO } from "../../src/lib/today-date";
import { flexDoDia, ATE_FLEX_FASE_2 } from "../../src/lib/flex-progression";
import { rotuloFlexDoDia } from "../../src/lib/sequence-label";

// Sexta e sábado a noite é livre (today-routine.ts, noiteLivre): Postura e
// assoalho pélvico saem do Hoje. Estes testes falavam do dia útil e quebravam
// toda sexta; a data fica presa numa quarta.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 9, 9, 0) });
});
afterEach(() => {
  vi.useRealTimers();
});

// O subtítulo é a etapa da fase + "· inclui o vacuum" quando a sequência tem
// vacuum (2026-11-09) — o texto que a tela mostra sai da mesma função.
const subManha = (n: number) => rotuloFlexDoDia("Alongamento manhã", flexDoDia("manha", n)).subtitle;
const subNoite = (n: number) => rotuloFlexDoDia("Alongamento noite", flexDoDia("noite", n)).subtitle;

beforeEach(async () => {
  await db.routineChecks.clear();
  await db.dailyLog.clear();
  await db.settings.clear();
  await db.mealPlans.clear();
  await db.meals.clear();
  await db.practiceLogs.clear();
  await db.settings.put({ key: "activeCycle", value: "adaptacao" });
  await db.mealPlans.add({ ...INITIAL_PLAN });
  // Estes testes olham as mecânicas, não o nível (ver hoje-niveis.test.tsx).
  await desbloquearTudo();
});

/** Semeia `n` práticas concluídas de UMA sequência — é o que move a fase de
 *  uma trilha, sem tocar na outra. */
async function comPraticas(n: number, sequenceId: string): Promise<void> {
  for (let i = 0; i < n; i++) {
    await db.practiceLogs.add({ date: hojeISO(), sequenceId, completed: true });
  }
}

describe("Today: os dois alongamentos progridem, cada trilha por si", () => {
  it("com poucas práticas, o alongamento da manhã aponta pra sequência da fase 1", async () => {
    render(<MemoryRouter><Today /></MemoryRouter>);

    const esperado = flexDoDia("manha", 0);
    expect(esperado.sequenceId).toBe("mobilidade-pelvica-matinal");
    expect(subManha(0)).toMatch(/· inclui o vacuum$/);
    // Espera um texto que muda com a fase (a etapa) antes de ler o href — o
    // useLiveQuery da contagem ainda não liquidou no primeiro paint, e ler o
    // link ali observaria sempre este mesmo estado mesmo com a progressão
    // quebrada.
    await screen.findByText(subManha(0));

    // Spec 2026-11-19: o item abre a sequência na frente; o botão diz qual.
    const botao = await screen.findByRole("button", { name: /alongamento manh/i });
    expect(botao.getAttribute("data-sequencia")).toBe(esperado.sequenceId);
  });

  it("depois de 28 práticas de manhã, aponta pra fase 2", async () => {
    await comPraticas(ATE_FLEX_FASE_2, "mobilidade-pelvica-matinal");
    render(<MemoryRouter><Today /></MemoryRouter>);

    const esperado = flexDoDia("manha", ATE_FLEX_FASE_2);
    expect(esperado.sequenceId).toBe("flex-manha-amplitude");
    await screen.findByText(subManha(ATE_FLEX_FASE_2));

    // Spec 2026-11-19: o item abre a sequência na frente; o botão diz qual.
    const botao = await screen.findByRole("button", { name: /alongamento manh/i });
    expect(botao.getAttribute("data-sequencia")).toBe(esperado.sequenceId);
  });

  it("práticas da manhã não avançam a trilha da noite", async () => {
    await comPraticas(ATE_FLEX_FASE_2, "mobilidade-pelvica-matinal");
    render(<MemoryRouter><Today /></MemoryRouter>);

    // Espera a MANHÃ liquidar em fase 2 primeiro — sinal de que os
    // useLiveQuery das duas trilhas já resolveram, não só o primeiro paint.
    await screen.findByText(subManha(ATE_FLEX_FASE_2));

    const noiteEsperada = flexDoDia("noite", 0);
    expect(noiteEsperada.sequenceId).toBe("flexibilidade-intima");
    await screen.findByText(subNoite(0));

    const botaoNoite = await screen.findByRole("button", { name: /alongamento noite/i });
    expect(botaoNoite.getAttribute("data-sequencia")).toBe(noiteEsperada.sequenceId);
  });

  it("o rótulo mostra a duração da sequência do dia, não um número fixo", async () => {
    const primeiraMontagem = render(<MemoryRouter><Today /></MemoryRouter>);
    await screen.findByText(subManha(0));
    // Fase 1 da manhã (mobilidade-pelvica-matinal) dura 10 min no catálogo —
    // não o "15 min" que estava cravado em today-routine.ts.
    expect(await screen.findByText("Alongamento manhã · 10 min")).toBeInTheDocument();
    primeiraMontagem.unmount();

    await comPraticas(ATE_FLEX_FASE_2, "mobilidade-pelvica-matinal");
    render(<MemoryRouter><Today /></MemoryRouter>);
    await screen.findByText(subManha(ATE_FLEX_FASE_2));
    // Fase 2 (flex-manha-amplitude) dura 15 min — outro número, e o rótulo
    // acompanha porque agora vem do catálogo, não de texto fixo no item.
    expect(await screen.findByText("Alongamento manhã · 15 min")).toBeInTheDocument();
    expect(screen.queryByText("Alongamento manhã · 10 min")).not.toBeInTheDocument();
  });
});
