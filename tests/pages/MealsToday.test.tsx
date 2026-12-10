import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { db } from "../../src/lib/db";
import { INITIAL_PLAN } from "../../src/data/meal-plan-seed";
import { EFFORT_LABEL, variantDoDia } from "../../src/lib/meal-plan";
import { hojeISO } from "../../src/lib/today-date";
import { MealsToday } from "../../src/pages/path/MealsToday";

beforeEach(async () => {
  await db.mealPlans.clear();
  await db.meals.clear();
  await db.settings.put({ key: "activeCycle", value: "adaptacao" });
  await db.mealPlans.add({ ...INITIAL_PLAN });
});

// Desde 2026-12-10 cada dia útil tem o seu café (cardápio em porções), então a
// receita esperada é a do café de HOJE — antes era "Bate os ovos" fixo, porque
// o mesmo café valia todo dia.
const escapa = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const receitaDoCafeDeHoje = () => {
  const cafe = variantDoDia(INITIAL_PLAN.slots[0].variants, new Date(`${hojeISO()}T12:00:00`).getDay())!;
  return new RegExp(escapa(cafe.foods[0].preparation!.slice(0, 30)));
};

describe("MealsToday", () => {
  it("abre o modo de preparo num card por cima com a receita", async () => {
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    // a receita não aparece até abrir o card
    const botoes = await screen.findAllByRole("button", { name: /modo de preparo/i });
    fireEvent.click(botoes[0]); // café é a primeira refeição
    // a receita da opção do dia do café aparece
    expect(await screen.findByText(receitaDoCafeDeHoje())).toBeInTheDocument();
  });

  it("não mostra a receita antes de abrir o card", async () => {
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    await screen.findAllByRole("button", { name: /modo de preparo/i });
    expect(screen.queryByText(receitaDoCafeDeHoje())).not.toBeInTheDocument();
  });

  // A queixa original era um item que promete uma coisa e grava outra: marcar
  // a refeição sem ter escolhido variante gravava `plan.defaultMeals[i]` — a
  // opção 1 — sem dizer que era ela.
  // Desde 2026-11-10 o card mostra a opção que o cardápio marca pro dia da
  // semana, e diz que é "a de hoje" enquanto ela não escolheu outra.
  it("diz qual opção está no card, e que é a do dia enquanto ela não escolheu", async () => {
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    const sugestoes = await screen.findAllByText(/· a de hoje/);
    expect(sugestoes).toHaveLength(4);
  });

  it("traz o selo de esforço, como as outras duas telas de refeição", async () => {
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    await screen.findAllByText(/· a de hoje/);
    const plan = INITIAL_PLAN;
    const dia = new Date().getDay();
    const esforcos = plan.slots.map((s) => variantDoDia(s.variants, dia)?.effort).filter(Boolean);
    expect(esforcos.length).toBeGreaterThan(0);
    for (const e of new Set(esforcos)) {
      expect(screen.getAllByText(EFFORT_LABEL[e!]).length).toBeGreaterThan(0);
    }
  });

  it("marcar grava exatamente os foods que o card mostra (a opção do dia, não `defaultMeals` por índice)", async () => {
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    const caixas = await screen.findAllByLabelText("Não feito");
    fireEvent.click(caixas[0]); // café
    await waitFor(async () => {
      const gravada = (await db.meals.toArray()).find((m) => m.mealType === "cafe");
      expect(gravada?.foods).toEqual(variantDoDia(INITIAL_PLAN.slots[0].variants, new Date().getDay())!.foods);
      expect(gravada?.checked).toBe(true);
    });
  });

  it("quando ela já escolheu uma opção, o card mostra o rótulo dela e some o 'a de hoje'", async () => {
    const escolhida = INITIAL_PLAN.slots[2].variants[1]; // opção 2 do lanche
    await db.meals.add({ date: hojeISO(), mealType: "lanche", foods: escolhida.foods, checked: false });
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    expect(await screen.findByText(escolhida.label)).toBeInTheDocument();
    expect(screen.queryByText(`${escolhida.label} · a de hoje`)).not.toBeInTheDocument();
  });

  // Auditoria de 2026-09-23: o Hoje marca em routineChecks, esta tela contava
  // só db.meals — o "Consumido hoje" nunca andava. E a regra é grama em toda
  // tela de comida.
  describe("uma fonte só com o Hoje, e com gramas", () => {
    beforeEach(async () => {
      await db.routineChecks.clear();
    });

    it("refeição marcada no Hoje aparece feita aqui e conta no consumido", async () => {
      await db.routineChecks.put({ date: hojeISO(), itemId: "almoco", done: true });
      render(<MemoryRouter><MealsToday /></MemoryRouter>);
      await waitFor(() => expect(screen.getAllByRole("button", { name: "Feito" })).toHaveLength(1));
      expect(screen.queryByText(/^0 \//)).toBeNull();
    });

    it("marcar aqui marca também o item do Hoje", async () => {
      render(<MemoryRouter><MealsToday /></MemoryRouter>);
      const nao = await screen.findAllByRole("button", { name: "Não feito" });
      fireEvent.click(nao[0]); // café
      await waitFor(async () => expect((await db.routineChecks.get([hojeISO(), "cafe-marmita"]))?.done).toBe(true));
    });

    it("cada alimento mostra a grama", async () => {
      render(<MemoryRouter><MealsToday /></MemoryRouter>);
      await screen.findAllByRole("button", { name: /modo de preparo/i });
      expect(screen.getAllByText(/\d+ g$/).length).toBeGreaterThan(4);
    });
  });

  it("depois de trocar uma linha, o card ainda nomeia a opção escolhida (não 'a de hoje')", async () => {
    const jantar = INITIAL_PLAN.slots.find((x) => x.mealType === "jantar")!.variants[0];
    const foods = jantar.foods.map((f, i) => (i === 0 ? { ...f, name: "Atum em água (lata) (180g)", qtyG: 180 } : f));
    await db.meals.add({ date: hojeISO(), mealType: "jantar", foods, checked: false, variantId: jantar.id });
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    expect(await screen.findByText(jantar.label)).toBeInTheDocument();
    expect(screen.queryByText(`${jantar.label} · a de hoje`)).not.toBeInTheDocument();
  });
});
