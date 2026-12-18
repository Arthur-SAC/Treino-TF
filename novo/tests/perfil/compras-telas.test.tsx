// A tela Compras com o conteúdo provisório dela (os casos do motor, com o exemplo: tests/telas/compras.test.tsx).
// Números recalculados em 2026-12-18 sobre o cardápio da Task 1 (café, almoço, lanche e jantar provisórios):
// na 2026-W52 (semana B), frango 3.250 g (conta: 3.220 g) de Marmita de frango · 12 porções · 2.640 g, Omelete de
// frango · 6 porções · 480 g e Pizza de frigideira · 2 porções · 100 g; na A, sem a pizza, 3.350 g (conta: 3.340 g)
// e a marmita com 13 porções. Cuidado da fundação: R$ 156 (protetor 35, sabonete 25, gel noturno 45, gelatina 26,
// touca 25), contra a verba de R$ 200.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { marcarComprado } from "@/dados/compras";
import { VERBA_CUIDADO_MES } from "@perfil";

const SEGUNDA = new Date(2026, 11, 21, 9, 0, 0); // 2026-W52: semana B

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.sessoes.clear(), db.comprados.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/lista/compras?lugar=mercado") {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
}
const frango = async () => (await screen.findByRole("checkbox", { name: "Peito de frango" })).closest("li")!;
const totais = () => screen.findByRole("region", { name: "Totais" });

describe("Compras com o conteúdo dela", () => {
  it("a verba que vale é a dela: R$ 200", () => expect(VERBA_CUIDADO_MES).toBe(200));

  it("frango fechado e a conta ao lado: '3.250 g' e 'conta: 3.220 g'; a linha abre as origens", async () => {
    montar();
    const linha = await frango();
    expect(linha).toHaveTextContent("3.250 g");
    expect(linha).toHaveTextContent("conta: 3.220 g");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    const origens = within(linha).getByRole("list", { name: "De onde vem: Peito de frango" });
    expect(origens).toHaveTextContent("Marmita de frango · 12 porções · 2.640 g");
    expect(origens).toHaveTextContent("Omelete de frango · 6 porções · 480 g");
    expect(origens).toHaveTextContent("Pizza de frigideira · 2 porções · 100 g");
  });

  it("trocar pra A tira a pizza da conta na hora (e a marmita volta a 13 porções)", async () => {
    montar();
    await frango();
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana A" }));
    await waitFor(async () => expect(await frango()).toHaveTextContent("3.350 g"));
    const linha = await frango();
    expect(linha).toHaveTextContent("conta: 3.340 g");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    expect(linha).toHaveTextContent("Marmita de frango · 13 porções · 2.860 g");
    expect(linha).not.toHaveTextContent("Pizza de frigideira");
    expect(screen.queryByRole("checkbox", { name: "Mussarela" })).toBeNull();
  });

  it("sem nada gasto no mês: 'R$ 156 faltam · R$ 200 livres de R$ 200' e 'Cabe na verba do mês.'", async () => {
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado e estilo: R$ 156 faltam · R$ 200 livres de R$ 200 no mês."));
    expect(t).toHaveTextContent("Cabe na verba do mês.");
    expect(t).toHaveTextContent("Falta aqui R$ 201");
    expect(t).toHaveTextContent("Na semana R$ 331");
  });

  it("com R$ 170 de cuidado no mês (a touca, semana passada): 'R$ 131 faltam · R$ 30 livres de R$ 200' e 'Passa R$ 101 da verba.'", async () => {
    // A touca é compra única: comprada na W51, sai da lista da W52, e os R$ 156 viram R$ 131.
    await marcarComprado("touca-cetim", "2026-W51", 170);
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado e estilo: R$ 131 faltam · R$ 30 livres de R$ 200 no mês."));
    expect(t).toHaveTextContent("Passa R$ 101 da verba.");
    expect(t.textContent).not.toMatch(/comida|cortar|tirar/i);
  });
});
