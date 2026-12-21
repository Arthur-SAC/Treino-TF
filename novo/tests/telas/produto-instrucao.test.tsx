import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { TelaCamada } from "@/telas/Camada";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarEstado } from "@/dados/estado";
import { aceitarNivel, chaveNivelAceito } from "@/dados/niveis";
import { semPontoFinal } from "@/ui/texto";
import { expoe } from "@/catalogo";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

// E6, Task 6b (G21/G22). Perfil de exemplo, segunda 2026-12-14, fase "etapa-um", "ritmo" no nível 1:
// - "locao" tem instrução própria ("i-locao", com título); "dado" não tem;
// - "esfoliante" (ritmo) só a partir do nível 2; declarar "ritmo-n2" sobe o ritmo pro 2.
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const PRODUTOS = "/lista/cuidados/etapa-um/produtos";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.estado.clear(), db.comprados.clear(), db.declaracoes.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  movimentoReduzido(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("tela do produto", () => {
  it("a tela do produto com instrucao mostra a InstrucaoCompleta; sem instrucao, não", async () => {
    const ins = CATALOGO.instrucoes["i-locao"];
    const { unmount } = render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [`${PRODUTOS}/locao`] })} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Loção" })).toBeInTheDocument();
    const titulo = screen.getByRole("heading", { level: 2, name: ins.titulo });
    expect(titulo).toBeInTheDocument();
    // o "quanto" como etiqueta e os outros campos pela InstrucaoCompleta, com o nome real só no texto
    expect(within(screen.getByRole("list", { name: "Resumo" })).getByText(semPontoFinal(ins.quanto))).toBeInTheDocument();
    // Task 26: as seções ficam um nível abaixo do título da instrução (h2), não no mesmo nível dele.
    for (const secao of ["Pra que serve", "Passo a passo", "Pra render mais", "Como saber se está certo", "Erros comuns", "Como adaptar"]) {
      expect(screen.getByRole("heading", { level: 3, name: secao })).toBeInTheDocument();
    }
    expect(screen.queryByRole("heading", { level: 2, name: "Passo a passo" })).toBeNull();
    expect(screen.getByText(ins.passos[0])).toBeInTheDocument();
    // o nome real fica no texto da instrução: aparece com a tela aberta, e a varredura de discrição pula só ele
    expect(expoe(document.body.textContent ?? "")).toBe(true);
    expect(textosParaDiscricao().some((t) => expoe(t))).toBe(false);
    expect(textosParaDiscricao()[0]).toContain(ins.titulo);
    unmount();

    montar(`${PRODUTOS}/dado`);
    expect(await screen.findByRole("heading", { level: 1, name: "Dado de mesa" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Sobre o produto" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Pra que serve" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Resumo" })).toBeNull();
  });

  it("o produto com nível mínimo diz a partir de quando entra na compra", async () => {
    montar(`${PRODUTOS}/esfoliante`);
    const sobre = await screen.findByRole("list", { name: "Sobre o produto" });
    expect(within(sobre).getByText("Entra na compra")).toBeInTheDocument();
    expect(within(sobre).getByText("A partir do nível 2")).toBeInTheDocument();
  });
});

describe("camada de produtos e Compras com o nível", () => {
  it("camada de produtos mostra 'A partir do nível 2' no produto acima do nível", async () => {
    montar(PRODUTOS);
    const lista = await screen.findByRole("list", { name: "Produtos" });
    const esfoliante = within(lista).getByRole("link", { name: /Esfoliante/ });
    await waitFor(() => expect(esfoliante).toHaveTextContent("A partir do nível 2"));
    expect(within(lista).getByRole("link", { name: /Loção/ })).not.toHaveTextContent("nível");
  });

  it("o primeiro quadro da lista de produtos já tem todos os links (a rolagem volta nele), com a linha do aviso reservada", () => {
    // Só a camada (a trava de medir do app segura o 1º quadro de tudo): o render síncrono, antes do nível chegar.
    render(<RouterProvider router={createMemoryRouter([{ path: "/lista/*", element: <TelaCamada /> }], { initialEntries: [PRODUTOS] })} />);
    const lista = screen.getByRole("list", { name: "Produtos" });
    const nomes = CATALOGO.produtos.filter((p) => ["ritmo", "jogo"].includes(p.atributo)).map((p) => p.nome);
    expect(within(lista).getAllByRole("link").map((l) => l.querySelector(".font-semibold")?.textContent)).toEqual(nomes);
    const esfoliante = within(lista).getByRole("link", { name: /Esfoliante/ });
    expect(esfoliante.querySelector("[data-reserva-resumo]")).not.toBeNull();
    expect(within(lista).getByRole("link", { name: /Loção/ }).querySelector("[data-reserva-resumo]")).toBeNull();
  });

  it("o aviso entra no lugar reservado: a linha não some nem aparece do nada", async () => {
    render(<RouterProvider router={createMemoryRouter([{ path: "/lista/*", element: <TelaCamada /> }], { initialEntries: [PRODUTOS] })} />);
    const esfoliante = within(screen.getByRole("list", { name: "Produtos" })).getByRole("link", { name: /Esfoliante/ });
    expect(esfoliante).not.toHaveTextContent("nível");
    await waitFor(() => expect(esfoliante).toHaveTextContent("A partir do nível 2"));
    expect(esfoliante.querySelector("[data-reserva-resumo]")).toBeNull();
  });

  it("critério cumprido sem aceite: o produto do nível 2 continua 'A partir do nível 2'", async () => {
    await declarar("ritmo-n2", "2026-12-10");
    montar(PRODUTOS);
    const esfoliante = within(await screen.findByRole("list", { name: "Produtos" })).getByRole("link", { name: /Esfoliante/ });
    await waitFor(() => expect(esfoliante).toHaveTextContent("A partir do nível 2"));
  });

  it("com o nível aceito, a linha reservada vira 'Na compra desde o nível 2' (Task 26: a lista não encolhe)", async () => {
    await declarar("ritmo-n2", "2026-12-10");
    await gravarEstado(chaveNivelAceito("ritmo"), 2);
    montar(PRODUTOS);
    const lista = await screen.findByRole("list", { name: "Produtos" });
    const esfoliante = within(lista).getByRole("link", { name: /Esfoliante/ });
    // o nível chegou (a reserva saiu) e o aviso de "a partir" não entrou: a linha diz que já entra na compra
    await waitFor(() => expect(esfoliante.querySelector("[data-reserva-resumo]")).toBeNull());
    expect(esfoliante).toHaveTextContent("Na compra desde o nível 2");
    expect(esfoliante).not.toHaveTextContent("A partir do nível");
  });

  it("Compras usa o nível ACEITO: critério cumprido não basta; aceitar põe o produto na compra, sem recarregar", async () => {
    montar("/lista/compras?lugar=farmacia");
    expect(await screen.findByRole("checkbox", { name: "Loção" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Esfoliante" })).toBeNull();
    await declarar("ritmo-n2", "2026-12-14");
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.queryByRole("checkbox", { name: "Esfoliante" })).toBeNull();
    await aceitarNivel("ritmo", 2);
    expect(await screen.findByRole("checkbox", { name: "Esfoliante" })).toBeInTheDocument();
  });
});
