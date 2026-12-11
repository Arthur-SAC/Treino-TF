import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { db, type Meal } from "../../src/lib/db";
import { INITIAL_PLAN } from "../../src/data/meal-plan-seed";
import { LISTAS_DE_TROCA } from "../../src/data/listas-de-troca-seed";
import { ROTEIRO_DOMINGO } from "../../src/data/marmita-domingo-seed";
import { agruparPratoEPanela } from "../../src/lib/listas-de-troca";
import { hojeISO } from "../../src/lib/today-date";
import { MealsToday } from "../../src/pages/path/MealsToday";

const COM_PANELA: Meal["foods"] = [
  { name: "Frango grelhado (120g)", qtyG: 120, kcal: 200, proteinG: 38, fatG: 4 },
  { name: "Azeite de oliva (5ml)", qtyG: 5, kcal: 40, fatG: 5, troca: { grupo: "gordura", porcoes: 1 } },
  { name: "Azeite pra panela (2 colheres de chá, 10 ml)", qtyG: 10, kcal: 80, fatG: 10, ondeVai: "panela" },
];
const SEM_PANELA: Meal["foods"] = [
  { name: "Ovos mexidos (3 un, 150g)", qtyG: 150, kcal: 230, proteinG: 18, fatG: 15 },
];

beforeEach(async () => {
  await db.mealPlans.clear();
  await db.meals.clear();
  await db.settings.put({ key: "activeCycle", value: "adaptacao" });
  await db.mealPlans.add({ ...INITIAL_PLAN });
});

describe("No prato × Na panela", () => {
  it("refeição com linha de panela mostra os dois grupos, e o azeite fica na panela", async () => {
    await db.meals.add({ date: hojeISO(), mealType: "almoco", foods: COM_PANELA, checked: false });
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    const lista = (await screen.findByText("Frango grelhado (120g)")).closest("ul")!;
    const itens = within(lista).getAllByRole("listitem").map((li) => li.textContent ?? "");
    const iPrato = itens.findIndex((t) => t === "No prato");
    const iPanela = itens.findIndex((t) => t === "Na panela");
    expect(iPrato).toBeLessThan(iPanela);
    expect(itens.findIndex((t) => t.includes("Azeite pra panela"))).toBeGreaterThan(iPanela);
    expect(itens.findIndex((t) => t.includes("Azeite de oliva (5ml)"))).toBeLessThan(iPanela);
    expect(itens.findIndex((t) => t.includes("Frango"))).toBeGreaterThan(iPrato);
  });

  it("refeição sem panela não mostra subtítulos", async () => {
    await db.meals.add({ date: hojeISO(), mealType: "cafe", foods: SEM_PANELA, checked: false });
    await db.meals.add({ date: hojeISO(), mealType: "lanche", foods: SEM_PANELA, checked: false });
    await db.meals.add({ date: hojeISO(), mealType: "jantar", foods: SEM_PANELA, checked: false });
    await db.meals.add({ date: hojeISO(), mealType: "almoco", foods: SEM_PANELA, checked: false });
    render(<MemoryRouter><MealsToday /></MemoryRouter>);
    await screen.findAllByText(/Ovos mexidos/);
    expect(screen.queryByText("No prato")).not.toBeInTheDocument();
    expect(screen.queryByText("Na panela")).not.toBeInTheDocument();
  });

  it("agruparPratoEPanela: sem panela devolve só linhas", () => {
    expect(agruparPratoEPanela(SEM_PANELA).every((e) => e.tipo === "linha")).toBe(true);
    expect(agruparPratoEPanela(COM_PANELA).filter((e) => e.tipo === "titulo")).toHaveLength(2);
  });

  it("o cardápio marca a linha do preparo como panela e o azeite do prato fica no prato", () => {
    const linhas = INITIAL_PLAN.slots.flatMap((s) => s.variants.flatMap((v) => v.foods));
    const panela = linhas.filter((f) => f.ondeVai === "panela");
    expect(panela.length).toBeGreaterThan(0);
    for (const f of panela) {
      expect(f.name).toBe("Azeite pra panela (2 colheres de chá, 10 ml)");
      expect(f.troca).toBeUndefined();
    }
    expect(linhas.some((f) => f.name === "Azeite de oliva (5ml)" && !f.ondeVai)).toBe(true);
  });
});

describe("azeite no lugar do óleo", () => {
  it("nada no cardápio, nas listas de troca, nas compras ou na marmita fala em óleo de soja/canola", () => {
    const texto = JSON.stringify([INITIAL_PLAN, LISTAS_DE_TROCA, ROTEIRO_DOMINGO]);
    expect(texto).not.toMatch(/soja ou canola|Óleo de soja|\(ou canola\)/i);
    expect(texto).not.toMatch(/Óleo do preparo/);
  });

  it("o item 'oleo' mantém o id e é azeite, com o mesmo nome de compra do superávit", () => {
    const item = LISTAS_DE_TROCA.find((i) => i.id === "oleo")!;
    expect(item.nome).toBe("Azeite de oliva");
    expect(item.ingrediente).toEqual({ item: "Azeite", qty: 5, unit: "ml", category: "gordura" });
  });
});
