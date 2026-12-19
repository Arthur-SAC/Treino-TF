import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { rotaDoGuia } from "@/rotina/rota-guia";
import { semPontoFinal } from "@/ui/texto";
import { movimentoReduzido } from "../ui/ajuda";

// E6, Task 5b (G3): /guia/:id, aberto pela folha do atributo. Motor: o guia do perfil de exemplo.
const GUIA = "guia-folego";
const TITULO = "Fôlego em quatro tempos";
const QUARTA = new Date(2026, 11, 16, 10, 0, 0);

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(entradas: string[]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas });
  render(<RouterProvider router={router} />);
  return router;
}

describe("tela do guia", () => {
  it("/guia/<id do exemplo> mostra o título como h1 e os 8 campos pela InstrucaoCompleta", async () => {
    montar([rotaDoGuia(GUIA)]);
    const ins = CATALOGO.instrucoes[GUIA];
    expect(await screen.findByRole("heading", { level: 1, name: TITULO })).toBeInTheDocument();
    // o "quanto" é a etiqueta logo abaixo do título, como no item aberto
    const resumo = screen.getByRole("list", { name: "Resumo" });
    expect(within(resumo).getByText(semPontoFinal(ins.quanto))).toBeInTheDocument();
    const secoes = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(secoes).toEqual(["Pra que serve", "Ajuste do aparelho", "Passo a passo", "Pra render mais", "Como saber se está certo", "Erros comuns", "Como adaptar"]);
    expect(screen.getByText(ins.passos[0])).toBeInTheDocument();
    // nada de marcar: guia é leitura
    expect(screen.queryByRole("button", { name: /Marcar/ })).toBeNull();
  });

  it("/guia/<id inexistente> mostra 'Não achei isso.' e o voltar leva ao Início", async () => {
    const router = montar(["/guia/nao-existe"]);
    expect(await screen.findByRole("heading", { level: 1, name: "Não achei isso." })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "‹ Início" }));
    expect(router.state.location.pathname).toBe("/");
  });

  it("guia válido aberto direto: '‹ Início' troca a entrada pelo Início (replace)", async () => {
    const router = montar([rotaDoGuia(GUIA)]);
    await screen.findByRole("heading", { level: 1, name: TITULO });
    expect(screen.queryByRole("button", { name: "‹ Voltar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "‹ Início" }));
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("instrução que existe mas não é guia nem posição também não abre", async () => {
    montar(["/guia/manha"]); // instrução de item do exemplo
    expect(await screen.findByRole("heading", { level: 1, name: "Não achei isso." })).toBeInTheDocument();
    expect(screen.queryByText(CATALOGO.instrucoes.manha.praQueServe)).toBeNull();
  });

  it("aberta de outra tela, o voltar volta pra ela pelo histórico", async () => {
    const router = montar(["/lista"]);
    await screen.findByRole("heading", { level: 1 });
    await router.navigate(rotaDoGuia(GUIA));
    await userEvent.click(await screen.findByRole("button", { name: "‹ Voltar" }));
    expect(router.state.location.pathname).toBe("/lista");
    expect(router.state.historyAction).toBe("POP");
  });

  it("a folha do atributo lista os guias pelo título e o toque abre /guia/:id", async () => {
    movimentoReduzido(true);
    const router = montar(["/"]);
    await userEvent.click(await screen.findByRole("button", { name: "Ritmo, nível 1" }));
    const folha = await screen.findByRole("dialog", { name: "Ritmo" });
    const guias = within(folha).getByRole("list", { name: "Guias" });
    const link = within(guias).getByRole("link", { name: TITULO });
    expect(link.getAttribute("href")).toBe(rotaDoGuia(GUIA));
    await userEvent.click(link);
    expect(router.state.location.pathname).toBe(rotaDoGuia(GUIA));
    // toma o lugar da entrada da folha: nada de entrada morta no histórico
    expect(router.state.historyAction).toBe("REPLACE");
    expect(await screen.findByRole("heading", { level: 1, name: TITULO })).toBeInTheDocument();
  });

  it("atributo sem guia não mostra a lista de guias", async () => {
    movimentoReduzido(true);
    montar(["/"]);
    await userEvent.click(await screen.findByRole("button", { name: "Pernas, nível 1" }));
    const folha = await screen.findByRole("dialog", { name: "Pernas" });
    await within(folha).findByText(/Nível 1 de/);
    expect(within(folha).queryByRole("list", { name: "Guias" })).toBeNull();
  });
});
