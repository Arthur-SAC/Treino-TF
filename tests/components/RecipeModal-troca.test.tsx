import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { db } from "../../src/lib/db";
import { seedPath } from "../../src/lib/path-seed";
import { getActiveMealPlan } from "../../src/lib/meal-plan";
import { RecipeModal } from "../../src/components/RecipeModal";
import { EXPOE } from "../../src/lib/discricao";

beforeEach(async () => {
  await db.mealPlans.clear();
  await db.meals.clear();
  await db.settings.clear();
  await seedPath();
});

// O jantar 1 tem frango em 2 porções (linha com `troca`, grupo proteína magra).
async function abrirJantar1() {
  const plan = await getActiveMealPlan();
  const v = plan!.slots.find((s) => s.mealType === "jantar")!.variants.find((x) => x.id === "jantar-1")!;
  const user = userEvent.setup();
  render(<RecipeModal mealType="jantar" onClose={() => {}} />);
  const cabecalho = await screen.findByRole("button", { name: new RegExp(v.label.slice(0, 20)) });
  await user.click(cabecalho);
  return { user, v };
}

describe("RecipeModal — Trocar", () => {
  it("trocar frango por atum mostra a grama de 2 porções e grava a linha nova", async () => {
    const { user } = await abrirJantar1();
    const botoes = await screen.findAllByRole("button", { name: /^trocar/i });
    await user.click(botoes[0]);
    const lista = await screen.findByRole("list", { name: /opções de troca/i });
    expect(within(lista).getByText(/180 g/)).toBeInTheDocument();
    await user.click(within(lista).getByRole("button", { name: /atum/i }));

    const jantar = (await db.meals.toArray()).find((m) => m.mealType === "jantar");
    expect(jantar).toBeDefined();
    expect(jantar!.foods[0].name).toMatch(/Atum em água/);
    expect(jantar!.foods[0].qtyG).toBe(180);
    expect(jantar!.foods[0].troca).toEqual({ grupo: "proteina-magra", porcoes: 2 });
    expect(jantar!.checked).toBe(false);
    expect(jantar!.variantId).toBe("jantar-1");
    expect((await screen.findAllByText(/Atum em água \(lata\) \(180g\)/)).length).toBeGreaterThan(0);
  });

  it("a lista de uma linha de proteína magra não tem Ovos, e marca o item atual", async () => {
    const { user } = await abrirJantar1();
    await user.click((await screen.findAllByRole("button", { name: /^trocar/i }))[0]);
    const lista = await screen.findByRole("list", { name: /opções de troca/i });
    expect(within(lista).queryByText(/ovos/i)).toBeNull();
    expect(within(lista).getByText(/atual/i)).toBeInTheDocument();
  });

  it("trocar não desmarca a refeição já comida", async () => {
    const plan = await getActiveMealPlan();
    const v = plan!.slots.find((s) => s.mealType === "jantar")!.variants.find((x) => x.id === "jantar-1")!;
    await db.meals.add({ date: new Date().toISOString().slice(0, 10), mealType: "jantar", foods: v.foods, checked: true });
    const user = userEvent.setup();
    render(<RecipeModal mealType="jantar" onClose={() => {}} />);
    await user.click((await screen.findAllByRole("button", { name: /^trocar/i }))[0]);
    const lista = await screen.findByRole("list", { name: /opções de troca/i });
    await user.click(within(lista).getByRole("button", { name: /atum/i }));
    const jantar = (await db.meals.toArray()).filter((m) => m.mealType === "jantar");
    expect(jantar).toHaveLength(1);
    expect(jantar[0].checked).toBe(true);
    expect(jantar[0].foods[0].name).toMatch(/Atum/);
  });

  it("o texto visível da troca passa no filtro de discrição", async () => {
    const { user } = await abrirJantar1();
    await user.click((await screen.findAllByRole("button", { name: /^trocar/i }))[0]);
    const lista = await screen.findByRole("list", { name: /opções de troca/i });
    expect(EXPOE.test(lista.textContent ?? "")).toBe(false);
  });

  it("trocar numa opção que não é a de hoje escolhe ela e zera o checked", async () => {
    const plan = await getActiveMealPlan();
    const vs = plan!.slots.find((x) => x.mealType === "jantar")!.variants;
    await db.meals.add({ date: new Date().toISOString().slice(0, 10), mealType: "jantar", foods: vs[1].foods, checked: true, variantId: vs[1].id });
    const user = userEvent.setup();
    render(<RecipeModal mealType="jantar" onClose={() => {}} />);
    await user.click(await screen.findByRole("button", { name: new RegExp(vs[0].label.slice(0, 20)) }));
    await user.click((await screen.findAllByRole("button", { name: /^trocar/i }))[0]);
    expect(await screen.findByText(/trocar também escolhe esta opção/i)).toBeInTheDocument();
    await user.click(within(await screen.findByRole("list", { name: /opções de troca/i })).getByRole("button", { name: /atum/i }));
    const m = (await db.meals.toArray()).filter((x) => x.mealType === "jantar");
    expect(m).toHaveLength(1);
    expect(m[0].variantId).toBe(vs[0].id);
    expect(m[0].checked).toBe(false);
  });

  it("atual só marca o item exato, não um nome que começa igual", async () => {
    const { user } = await abrirJantar1();
    await user.click((await screen.findAllByRole("button", { name: /^trocar/i }))[0]);
    const lista = await screen.findByRole("list", { name: /opções de troca/i });
    expect(within(lista).getAllByText(/atual/i)).toHaveLength(1);
  });
});
