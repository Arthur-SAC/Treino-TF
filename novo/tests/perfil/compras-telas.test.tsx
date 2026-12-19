// A tela Compras com o cardápio dela (os casos do motor, com o exemplo: tests/telas/compras.test.tsx).
// Números recalculados em 2026-12-18 sobre o cardápio de verdade (E6, Task 6): na 2026-W52 (semana B), frango
// 1.600 g (conta: 1.570 g), com a pizza do sábado a dois (2 porções: a dela e a do casal, 220 g); na A, sem a pizza,
// 1.650 g, fechado sem sobra, com o lanche da mesa e os jantares do fim de semana A. Cuidado da fundação na primeira
// compra (Tasks 7 e 8, rodada 1): R$ 213 = pele 125 (protetor de rosto 38, de corpo 33, sabonete de rosto 54; o gel da
// noite espera o N2 de Pele) + cabelo 88 (shampoo 15, máscara 30, finalizador 28, touca 15). Passa R$ 13 da verba de
// R$ 200 só no mês da primeira compra: depois, a reposição pelos `duraDias` fica em ~R$ 113/mês (~R$ 131 com o N2).
// Tasks 9 e 10: o aparador (R$ 290, compra única, N1 de Pelos) entra na lista desde a primeira semana e passa da verba
// sozinho (G39): a instrução dele diz pra comprar no mês mais leve. A lâmina espera o N2 de Pelos e as peças de Estilo
// esperam o N2 de Estilo (paleta confirmada): nenhuma delas entra na primeira semana.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { marcarComprado } from "@/dados/compras";
import { medirAmanhaCedo } from "@/medir/situacao";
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

  it("ela compra no domingo: no domingo a Compras já é a semana que começa na segunda", async () => {
    vi.setSystemTime(new Date(2026, 11, 27, 10, 0, 0)); // domingo 27/12
    await medirAmanhaCedo("2026-12-27"); // a pesagem de quarta ficou pra trás: a trava não entra neste teste
    montar();
    expect(await screen.findByText("28/12 a 3/1")).toBeInTheDocument();
  });

  it("frango a peso: '1.600 g' com 'conta: 1.570 g'; a linha abre as origens, com a pizza a dois", async () => {
    montar();
    const linha = await frango();
    expect(linha).toHaveTextContent("1.600 g");
    expect(linha).toHaveTextContent("conta: 1.570 g");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    const origens = within(linha).getByRole("list", { name: "De onde vem: Peito de frango" });
    expect(origens).toHaveTextContent("Marmita de frango · 2 porções · 400 g");
    expect(origens).toHaveTextContent("Vitamina de whey e wrap de frango · 1 porção · 150 g");
    expect(origens).toHaveTextContent("Pizza de frigideira · 1 porção + 1 da casa · 220 g"); // Task 26: a dela à parte
  });

  it("trocar pra A tira a pizza da conta na hora (e entra o lanche da mesa)", async () => {
    montar();
    await frango();
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana A" }));
    await waitFor(async () => expect(await frango()).toHaveTextContent("1.650 g"));
    const linha = await frango();
    expect(linha).not.toHaveTextContent("conta:");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    expect(linha).toHaveTextContent("Wrap de frango, laranja e amendoim · 1 porção · 100 g");
    expect(linha).not.toHaveTextContent("Pizza de frigideira");
    expect(screen.queryByRole("checkbox", { name: "Mussarela" })).toBeNull();
  });

  it("sem nada gasto no mês, a primeira compra: 'R$ 503 faltam · R$ 200 livres de R$ 200' e 'Passa R$ 303 da verba.'", async () => {
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado e estilo: R$ 503 faltam · R$ 200 livres de R$ 200 no mês."));
    expect(t).toHaveTextContent("Passa R$ 303 da verba.");
    expect(t).toHaveTextContent("Falta aqui R$ 291"); // mercado: a comida da semana e os 3 de cabelo de mercado (o whey é online)
    expect(t).toHaveTextContent("Na semana R$ 936"); // com o primeiro pote de whey, o de creatina, o aparador (online) e o frasco de vitamina D (farmácia)
  });

  it("com R$ 170 de cuidado no mês (a touca, semana passada): 'R$ 488 faltam · R$ 30 livres de R$ 200' e 'Passa R$ 458 da verba.'", async () => {
    // A touca é compra única: comprada na W51, sai da lista da W52, e os R$ 503 viram R$ 488.
    await marcarComprado("touca-cetim", "2026-W51", 170);
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado e estilo: R$ 488 faltam · R$ 30 livres de R$ 200 no mês."));
    expect(t).toHaveTextContent("Passa R$ 458 da verba.");
    expect(t.textContent).not.toMatch(/comida|cortar|tirar/i);
  });
});
