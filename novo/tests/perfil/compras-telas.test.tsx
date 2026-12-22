// A tela Compras com o cardápio dela (os casos do motor, com o exemplo: tests/telas/compras.test.tsx).
// Números recalculados em 2026-12-18 sobre o cardápio de verdade (E6, Task 6): na 2026-W52 (semana B), frango
// 1.600 g (conta: 1.570 g), com a pizza do sábado a dois (2 porções: a dela e a do casal, 220 g); na A, sem a pizza,
// 1.650 g, fechado sem sobra, com o lanche da mesa e os jantares do fim de semana A. Cuidado da fundação na primeira
// compra (Tasks 7 e 8, rodada 1): R$ 245 = pele 157 (protetor de rosto 38, de corpo 33, sabonete de rosto 54, hidratante de corpo 32; o gel da
// noite espera o N2 de Pele) + cabelo 88 (shampoo 15, máscara 30, finalizador 28, touca 15). Passa R$ 45 da verba de
// R$ 200 só no mês da primeira compra: depois, a reposição pelos `duraDias` fica em ~R$ 166/mês (~R$ 184 com o N2): protetor de corpo ~R$ 45 (22 dias) e hidratante ~R$ 24 (40 dias).
// Tasks 9 e 10: o aparador (R$ 290, compra única, N1 de Pelos) entra na lista desde a primeira semana e passa da verba
// sozinho (G39): a instrução dele diz pra comprar no mês mais leve. A lâmina espera o N2 de Pelos.
// 2026-12-21 (rodada final): a primeira compra de cuidado vem em fila (perfil/conteudo/compra-cuidado.ts). No 1º mês,
// só protetores, sabonete, hidratante, desodorante, shampoo anticaspa e touca: R$ 197, que cabem nos 200. O aparador
// entra no 3º mês; o sérum e o gel do N2 depois do 4º. Antes: R$ 582 na 1ª semana, R$ 382 acima da verba.
// 2026-12-21 (lote 2): as peças de Estilo não esperam mais o N2 (o teste da janela só confirma); a fila de compra
// (depoisDe) mostra só as do 1º mês: roupa de casa 60 + perfume de dia 70 + argola 25 = R$ 155, que cabem nos 200 do
// estilo. Antes este teste travava "Estilo: R$ 0 faltam" (as peças esperavam a paleta confirmada).
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { marcarComprado } from "@/dados/compras";
import { medirAmanhaCedo } from "@/medir/situacao";
import { declarar } from "@/dados/declaracoes";
import { aceitarNivel } from "@/dados/niveis";
import { VERBA_CUIDADO_MES, VERBA_CUIDADO_POR_NIVEL_PELE, VERBA_ESTILO_MES } from "@perfil";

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
  // Decisão dela (2026-12-21): cuidado R$ 200 no N1 da Pele e R$ 250 do N2 em diante; estilo com verba própria de R$ 200.
  it("as verbas que valem são as dela: cuidado 200 (N1) e 250 (N2), estilo 200 à parte", () => {
    expect(VERBA_CUIDADO_MES).toBe(200);
    expect(VERBA_CUIDADO_POR_NIVEL_PELE).toEqual([200, 250]);
    expect(VERBA_ESTILO_MES).toBe(200);
  });

  it("ela compra no domingo: no domingo a Compras já é a semana que começa na segunda", async () => {
    vi.setSystemTime(new Date(2026, 11, 27, 10, 0, 0)); // domingo 27/12
    await medirAmanhaCedo("2026-12-27"); // a pesagem de quarta ficou pra trás: a trava não entra neste teste
    montar();
    expect(await screen.findByText("28/12 a 3/1")).toBeInTheDocument();
  });

  // Revisão do lote 4: +15 g de frango na marmita de ter/qui e +20 g no wrap de sexta (folga de proteína no piso).
  it("frango a peso: '1.650 g' com 'conta: 1.620 g'; a linha abre as origens, com a pizza a dois", async () => {
    montar();
    const linha = await frango();
    expect(linha).toHaveTextContent("1.650 g");
    expect(linha).toHaveTextContent("conta: 1.620 g");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    const origens = within(linha).getByRole("list", { name: "De onde vem: Peito de frango" });
    expect(origens).toHaveTextContent("Marmita de frango · 2 porções · 430 g");
    expect(origens).toHaveTextContent("Vitamina de whey e wrap de frango · 1 porção · 170 g");
    expect(origens).toHaveTextContent("Pizza de frigideira · 1 porção + 1 da casa · 220 g"); // Task 26: a dela à parte
  });

  it("trocar pra A tira a pizza da conta na hora (e entra o lanche da mesa)", async () => {
    montar();
    await frango();
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana A" }));
    await waitFor(async () => expect(await frango()).toHaveTextContent("1.700 g"));
    const linha = await frango();
    expect(linha).not.toHaveTextContent("conta:");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    expect(linha).toHaveTextContent("Wrap de frango, laranja e amendoim · 1 porção · 100 g");
    expect(linha).not.toHaveTextContent("Pizza de frigideira");
    // Lote 4: na semana A a mussarela vem só do café caprichado de sábado (cuscuz recheado); a da pizza saiu com o B.
    const mussarela = (await screen.findByRole("checkbox", { name: "Mussarela" })).closest("li")!;
    await userEvent.click(within(mussarela).getByRole("button", { expanded: false }));
    expect(mussarela).toHaveTextContent("Cuscuz recheado com ovo e queijo");
    expect(mussarela).not.toHaveTextContent("Pizza de frigideira");
  });

  // A fila do cuidado (2026-12-21): no 1º mês, R$ 197 (protetor 38, de corpo 33, sabonete 54, hidratante 32, desodorante
  // 10, shampoo anticaspa 15, touca 15). Creme depilatório, máscara, finalizador e shampoo vêm nos meses seguintes. O
  // aparador (R$ 290, compra única) entra já, por decisão dela: o 1º mês passa da verba uma vez só (R$ 487).
  it("sem nada gasto no mês, a primeira compra de cuidado com o aparador: 'R$ 487 faltam' e 'Passa R$ 287 da verba.'", async () => {
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado: R$ 487 faltam · R$ 200 livres de R$ 200 no mês. Passa R$ 287 da verba."));
    // o estilo tem a linha dele: só as peças do 1º mês da fila, que cabem
    expect(t).toHaveTextContent("Estilo: R$ 155 faltam · R$ 200 livres de R$ 200 no mês. Cabe na verba do mês.");
    expect(t).toHaveTextContent("Falta aqui R$ 212"); // mercado: a comida da semana (lote 4: sai o pão de forma, sobe o flocão do lanche no carro); os 3 de cabelo de mercado esperam a fila do cuidado (o whey é online)
    expect(t).toHaveTextContent("Na semana R$ 1.105"); // com as 3 peças do 1º mês do estilo (R$ 155, online), o primeiro pote de whey, o de creatina, o frasco de vitamina D e o 1º mês da fila do cuidado (R$ 197) e o aparador (R$ 290)
  });

  it("com R$ 170 de cuidado no mês (a touca, semana passada): 'R$ 472 faltam · R$ 30 livres de R$ 200' e 'Passa R$ 442 da verba.'", async () => {
    // A touca é compra única: comprada na W51, sai da lista da W52, e os R$ 487 viram R$ 472.
    await marcarComprado("touca-cetim", "2026-W51", 170);
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado: R$ 472 faltam · R$ 30 livres de R$ 200 no mês."));
    expect(t).toHaveTextContent("Estilo: R$ 155 faltam · R$ 200 livres de R$ 200 no mês.");
    expect(t).toHaveTextContent("Passa R$ 442 da verba.");
    expect(t.textContent).not.toMatch(/comida|cortar|tirar/i);
  });

  it("Pele N2 cumprido mas não aceito: verba e compra continuam as do N1", async () => {
    await declarar("pele-n2", "2026-12-14");
    montar();
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Cuidado: R$ 487 faltam · R$ 200 livres de R$ 200 no mês."));
  });

  it("no N2 da Pele (aceito) a verba de cuidado sobe pra R$ 250; o sérum e o gel esperam a fila (compra-cuidado.test.ts)", async () => {
    await declarar("pele-n2", "2026-12-14");
    await aceitarNivel("pele", 2);
    montar();
    const t = await totais();
    // a primeira compra do 1º mês (R$ 197 + aparador R$ 290): o sérum entra depois do 4º mês da fila, e o gel no mês seguinte
    await waitFor(() => expect(t).toHaveTextContent("Cuidado: R$ 487 faltam · R$ 250 livres de R$ 250 no mês."));
    expect(t).toHaveTextContent("Passa R$ 237 da verba.");
    expect(t).toHaveTextContent("Estilo: R$ 155 faltam · R$ 200 livres de R$ 200 no mês.");
  });

  // Fila de compra (correção do objetivo, 2026-12-21): quem segura a fila tem "Não quero"; pular conta como cumprido
  // pra fila, sai da verba e desfaz pelo check ou pelo "Desfazer".
  it("'Não quero' na argola: a linha fica pulada, sai da verba do estilo e desfaz", async () => {
    montar("/lista/compras?lugar=online");
    const t = await totais();
    await waitFor(() => expect(t).toHaveTextContent("Estilo: R$ 155 faltam"));
    // só quem segura a fila tem o botão
    expect(screen.queryByRole("button", { name: "Não quero: Calça" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Não quero: Peito de frango" })).toBeNull();
    await userEvent.click(await screen.findByRole("button", { name: "Não quero: Argola dourada" }));
    const linha = (await screen.findByRole("checkbox", { name: "Argola dourada" })).closest("li")!;
    await waitFor(() => expect(linha).toHaveTextContent("pulado"));
    await waitFor(() => expect(t).toHaveTextContent("Estilo: R$ 130 faltam"));
    expect(screen.queryByRole("button", { name: "Não quero: Argola dourada" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(t).toHaveTextContent("Estilo: R$ 155 faltam"));
    expect(await db.comprados.count()).toBe(0);
  });

  // 2026-12-22: ela foi comprar e a linha dizia só o nome genérico e o preço. A linha diz qual comprar e abre a tela
  // do produto, com as alternativas.
  it("a linha diz qual comprar e leva às alternativas", async () => {
    montar("/lista/compras?lugar=farmacia");
    const linha = (await screen.findByRole("checkbox", { name: "Protetor de rosto" })).closest("li")!;
    expect(linha).toHaveTextContent("Anasol FPS 50 toque seco, 60 g");
    await userEvent.click(within(linha).getByRole("button", { expanded: false }));
    const link = within(linha).getByRole("link", { name: /Alternativas e o que conferir/ });
    expect(link.getAttribute("href")).toMatch(/\/lista\/[^/]+\/fundacao\/produtos\/protetor$/);
    // o suplemento sem instrução também diz qual
    const d = (await screen.findByRole("checkbox", { name: /Vitamina D3/ })).closest("li")!;
    expect(d).toHaveTextContent("D3 10.000 UI Biolab, caixa com 8 cápsulas");
  });
});
