import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { marcarComprado } from "@/dados/compras";
import { gravarEstado } from "@/dados/estado";
import { comprasDaSemana } from "@/lista/compras";
import { semanaISO } from "@/rotina/data";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL } from "@perfil";
import { Lista } from "@/telas/Lista";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

// Perfil de exemplo: fase 1 "Etapa um"; áreas Corpo, Cozinha e Cuidados.
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0); // 2026-W51
const SEMANA = semanaISO("2026-12-14");
const FASE = PERFIL.faseInicial;
// Banco limpo: todo atributo no nível 1 (E6, Task 6b), e o produto de nível mínimo não falta.
const ITENS = comprasDaSemana(CATALOGO, FASE, SEMANA, { ancora: ANCORA_PADRAO, ultimaCompra: {}, niveis: {} });


beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.comprados.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  movimentoReduzido(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/lista") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}
const local = (router: ReturnType<typeof montar>) => router.state.location.pathname;
const cardCompras = () => screen.findByRole("link", { name: /^Compras/ });
const areas = () => screen.findByRole("list", { name: "Áreas" });
/** A fase já carregou: a contagem do card Compras depende dela, e a busca também. */
const carregada = async () => within(await cardCompras()).findByText(/\d+ ite/);

describe("Lista", () => {
  it("mostra a fase no topo, a busca, o card Compras com 'N itens' e um card por área na ordem do catálogo", async () => {
    expect(ITENS.length).toBeGreaterThan(1);
    montar();
    expect(await screen.findByText(`Fase 1 · ${CATALOGO.fases[0].nome}`)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Lista" })).toBeInTheDocument();
    const busca = screen.getByRole("searchbox", { name: "Buscar" });
    expect(busca).toHaveAttribute("type", "search");
    expect(busca).toHaveAttribute("inputmode", "search");
    expect(busca).toHaveAttribute("enterkeyhint", "search");
    expect(await within(await cardCompras()).findByText(`${ITENS.length} itens`)).toBeInTheDocument();
    const links = within(await areas()).getAllByRole("link");
    expect(links.map((l) => l.querySelector("[data-nome]")?.textContent)).toEqual(CATALOGO.areas.map((a) => a.nome));
    for (const [i, l] of links.entries()) expect(l).toHaveTextContent(CATALOGO.areas[i].resumo);
  });

  it("enquanto a fase carrega, o topo não mostra fase nenhuma (nada de piscar a primeira)", async () => {
    // Sem a trava (que no 1º quadro ainda não renderiza a tela): a Lista sozinha, com a fase 2 gravada.
    const segunda = CATALOGO.fases[1];
    await gravarEstado("faseAtual", segunda.id);
    render(
      <MemoryRouter initialEntries={["/lista"]}>
        <Lista />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Lista" })).toBeInTheDocument(); // a tela já está no 1º quadro
    expect(screen.queryByText(/^Fase \d/)).toBeNull();
    expect(await screen.findByText(`Fase 2 · ${segunda.nome}`)).toBeInTheDocument();
    expect(screen.queryByText(`Fase 1 · ${CATALOGO.fases[0].nome}`)).toBeNull();
  });

  it("os cards são o próprio link (nunca link dentro de botão), com toque ≥ 44 px e cor só no topo", async () => {
    montar();
    const compras = await cardCompras();
    expect(compras.tagName).toBe("A");
    expect(compras).toHaveClass("min-h-toque", "border-t-acao");
    expect(compras.parentElement).toHaveClass("col-span-2"); // o card ocupa a linha toda da grade
    for (const l of within(await areas()).getAllByRole("link")) {
      expect(l).toHaveClass("min-h-toque");
      expect(l.style.borderTopColor).not.toBe("");
      expect(l.style.borderLeftColor).toBe("");
    }
    expect(document.querySelectorAll("button a, a button")).toHaveLength(0);
  });

  it("um toque no card de uma área abre /lista/<área>; no Compras, /lista/compras", async () => {
    const router = montar();
    const primeira = CATALOGO.areas[0];
    await userEvent.click(within(await areas()).getByRole("link", { name: new RegExp(primeira.nome) }));
    expect(local(router)).toBe(`/lista/${primeira.id}`);
    expect(await screen.findByRole("heading", { level: 1, name: primeira.nome })).toBeInTheDocument();

    await router.navigate("/lista");
    await userEvent.click(await cardCompras());
    expect(local(router)).toBe("/lista/compras");
    expect(await screen.findByRole("heading", { level: 1, name: "Compras" })).toBeInTheDocument();
  });

  it("digitar troca a grade pelos resultados (rótulo e tipo); limpar (botão ✕) volta a grade", async () => {
    const router = montar();
    await carregada();
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar" }), "panqueca");
    expect(router.state.location.search).toBe("?q=panqueca");
    expect(screen.queryByRole("list", { name: "Áreas" })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Compras/ })).toBeNull();
    const resultados = screen.getByRole("list", { name: "Resultados" });
    const link = within(resultados).getByRole("link", { name: /Panqueca de aveia/ });
    expect(link).toHaveTextContent("Receita");
    expect(link).toHaveAttribute("href", "/lista/cozinha/etapa-um/receitas/panqueca-aveia");
    expect(link).toHaveClass("min-h-toque");

    await userEvent.click(screen.getByRole("button", { name: "Limpar a busca" }));
    expect(router.state.location.search).toBe("");
    expect(screen.getByRole("searchbox", { name: "Buscar" })).toHaveValue("");
    expect(await areas()).toBeInTheDocument();
  });

  it("o resultado mostra só o rótulo e o tipo, nunca o trecho que casou", async () => {
    montar("/lista?q=engrosse"); // passo da sopa
    const resultados = await screen.findByRole("list", { name: "Resultados" });
    expect(within(resultados).getAllByRole("listitem")).toHaveLength(1);
    expect(resultados.textContent).not.toMatch(/engrosse/i);
    expect(resultados).toHaveTextContent("Sopa de lentilha");
  });

  it("voltar de um resultado devolve a busca como estava", async () => {
    const router = montar();
    await carregada();
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar" }), "loção");
    const produto = within(screen.getByRole("list", { name: "Resultados" }))
      .getAllByRole("link")
      .find((l) => l.getAttribute("href") === "/lista/cuidados/etapa-um/produtos/locao")!;
    await userEvent.click(produto);
    expect(local(router)).toBe("/lista/cuidados/etapa-um/produtos/locao");
    await router.navigate(-1);
    expect(await screen.findByRole("searchbox", { name: "Buscar" })).toHaveValue("loção");
    expect(await screen.findByRole("list", { name: "Resultados" })).toBeInTheDocument(); // depois que a fase carrega de novo
  });

  it("sem resultado mostra 'Nada com “xyz”.' e o botão de limpar", async () => {
    montar("/lista?q=xyz");
    expect(await screen.findByText("Nada com “xyz”.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar a busca" })).toHaveClass("min-h-toque", "min-w-toque");
    expect(screen.queryByRole("list", { name: "Resultados" })).toBeNull();
  });

  it("busca só com espaços: a grade fica (Compras e áreas), sem resultados e sem 'Nada com'", async () => {
    montar();
    await carregada();
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar" }), "   ");
    expect(screen.getByRole("searchbox", { name: "Buscar" })).toHaveValue("   ");
    expect(await areas()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Compras/ })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Resultados" })).toBeNull();
    expect(screen.queryByText(/Nada com/)).toBeNull();
  });

  it("o card Compras conta só os itens não marcados da semana", async () => {
    await marcarComprado(ITENS[0].produto, SEMANA, ITENS[0].valor);
    montar();
    const n = ITENS.length - 1;
    expect(await within(await cardCompras()).findByText(n === 1 ? "1 item" : `${n} itens`)).toBeInTheDocument();
  });

  it("nenhum texto visível casa com a lista de discrição, com grade e com resultados", async () => {
    montar();
    await within(await cardCompras()).findByText(/\d+ ite/);
    expect(textosParaDiscricao().some((t) => expoe(t))).toBe(false);
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar" }), "a");
    await waitFor(() => expect(screen.getByRole("list", { name: "Resultados" })).toBeInTheDocument());
    expect(textosParaDiscricao().some((t) => expoe(t))).toBe(false);
  });
});
