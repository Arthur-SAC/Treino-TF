import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { CATALOGO } from "@/catalogo";
import { PERFIL } from "@perfil";

const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const FASE_UM = PERFIL.catalogo.fases[0].nome;
const ROTULO = PERFIL.periodos.rotulos.util[PERFIL.periodos.ids[0]]; // período do item aberto
const ITEM = CATALOGO.itens.find((i) => i.id === "alongar-cedo")!; // item do primeiro período, todo dia

let scrollTo: ReturnType<typeof vi.fn>;
beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  scrollTo = vi.fn();
  Object.defineProperty(window, "scrollTo", { value: scrollTo, configurable: true, writable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(entradas: string[], arvore: RouteObject[] = rotas) {
  const router = createMemoryRouter(arvore, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  render(<RouterProvider router={router} />);
  return router;
}

describe("navegação da casca", () => {
  it("abrir um item começa no topo da tela (ScrollRestoration)", async () => {
    montar(["/"]);
    const item = await screen.findByText(ITEM.nome);
    scrollTo.mockClear();
    await userEvent.click(item);
    expect(screen.getByRole("heading", { level: 1, name: ITEM.nome })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("o '‹ período' do item volta no histórico quando há de onde voltar", async () => {
    const router = montar(["/lista", `/item/${ITEM.id}`]);
    await userEvent.click(await screen.findByRole("button", { name: new RegExp(ROTULO) }));
    expect(router.state.location.pathname).toBe("/lista");
    expect(router.state.historyAction).toBe("POP");
  });

  it("sem histórico (item aberto direto), o '‹ período' vai pro Início trocando a entrada", async () => {
    const router = montar([`/item/${ITEM.id}`]);
    await userEvent.click(await screen.findByRole("button", { name: new RegExp(ROTULO) }));
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("item inexistente aberto direto: o '‹ Início' também troca a entrada", async () => {
    const router = montar(["/item/nao-existe"]);
    await userEvent.click(await screen.findByRole("button", { name: /Início/ }));
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("tocar numa aba troca a entrada do histórico (o voltar do Android sai em vez de passear pelas abas)", async () => {
    const router = montar(["/"]);
    const nav = await screen.findByRole("navigation", { name: "Abas" });
    await userEvent.click(within(nav).getByRole("link", { name: "Lista" }));
    expect(router.state.location.pathname).toBe("/lista");
    expect(router.state.historyAction).toBe("REPLACE");
    await userEvent.click(within(nav).getByRole("link", { name: "Progresso" }));
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("caminho desconhecido cai no Início com replace", async () => {
    const router = montar(["/nao-tem/isso"]);
    expect(await screen.findByRole("heading", { level: 1, name: FASE_UM })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("erro numa tela mostra aviso em pt-BR e 'Voltar ao início' (≥ 44 px) que leva ao Início", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Bomba(): never {
      throw new Error("quebrou");
    }
    const [raiz] = rotas;
    const arvore: RouteObject[] = [
      { element: raiz.element, errorElement: raiz.errorElement, children: [...(raiz.children ?? []), { path: "/bomba", element: <Bomba /> }] },
    ];
    const router = montar(["/bomba"], arvore);
    expect(await screen.findByText("Algo deu errado nesta tela.")).toBeInTheDocument();
    const voltar = screen.getByRole("button", { name: "Voltar ao início" });
    expect(voltar.className).toMatch(/min-h-toque/);
    expect(voltar.className).not.toMatch(/pink|rosa/);
    await userEvent.click(voltar);
    expect(router.state.location.pathname).toBe("/");
    expect(await screen.findByRole("heading", { level: 1, name: FASE_UM })).toBeInTheDocument();
  });
});
