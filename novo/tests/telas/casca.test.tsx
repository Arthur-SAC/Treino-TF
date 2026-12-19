import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { PERFIL } from "@perfil";
import { textosParaDiscricao } from "../ui/ajuda";

// Segunda-feira; a contagem de cada período vem do catálogo (os itens da fase inicial).
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const DA_FASE = new Set(CATALOGO.fases.find((f) => f.id === PERFIL.faseInicial)!.itens);
const NO_PERIODO = (p: string) => CATALOGO.itens.filter((i) => DA_FASE.has(i.id) && i.periodo === p && i.dias.includes(SEGUNDA.getDay())).length;
const ANTES = NO_PERIODO(PERFIL.periodos.ids[0]);
const ROTULOS = PERFIL.periodos.rotulos.util;
const FASE_UM = PERFIL.catalogo.fases[0].nome;
const NOME_MARCADO = "Chá da manhã"; // item do primeiro período, todo dia
const ID_MARCADO = "manha";
const ITEM_ABERTO = "alongar-cedo"; // item com instrução completa

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

// O banco responde depois do primeiro render: espera a tela ficar pronta.
async function pronto(caminho: string) {
  if (caminho === "/") await screen.findByRole("region", { name: ROTULOS[PERFIL.periodos.ids[3]] });
  else if (caminho.startsWith("/item/") && caminho !== "/item/nao-existe") await screen.findByRole("button", { name: /^Marcar como feito/ });
  else await screen.findByRole("navigation", { name: "Abas" }); // a trava responde antes da tela
}

describe("casca de 3 abas", () => {
  it("mostra as abas Início, Lista e Progresso, cada uma com o seu ícone, e marca a atual com aria-current", async () => {
    montar();
    const nav = await screen.findByRole("navigation", { name: "Abas" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent?.trim())).toEqual(["Início", "Lista", "Progresso"]);
    for (const l of links) expect(l.querySelector("svg")).not.toBeNull();
    expect(within(nav).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Lista" })).not.toHaveAttribute("aria-current");

    await userEvent.click(within(nav).getByRole("link", { name: "Lista" }));
    expect(within(nav).getByRole("link", { name: "Lista" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("heading", { level: 1, name: "Lista" })).toBeInTheDocument();

    await userEvent.click(within(nav).getByRole("link", { name: "Progresso" }));
    expect(screen.getByRole("heading", { name: "Progresso" })).toBeInTheDocument();
  });

  it("Início mostra a primeira fase e um card por período com 'x de y'", async () => {
    montar();
    expect(await screen.findByRole("heading", { level: 1, name: FASE_UM })).toBeInTheDocument();
    for (const periodo of PERFIL.periodos.ids.map((p) => ROTULOS[p])) {
      const card = await screen.findByRole("region", { name: periodo });
      expect(within(card).getByText(/^0 de \d+$/)).toBeInTheDocument();
    }
  });

  it("marcar um item atualiza o contador do período para o total do período e mostra 'Desfazer'", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULOS[PERFIL.periodos.ids[0]] });
    await userEvent.click(within(card).getByRole("checkbox", { name: NOME_MARCADO }));
    expect(await within(card).findByText(`1 de ${ANTES}`)).toBeInTheDocument();
    expect(within(card).getByRole("checkbox", { name: NOME_MARCADO })).toHaveAttribute("aria-checked", "true");
    const desfazer = screen.getByRole("button", { name: "Desfazer" });

    await userEvent.click(desfazer);
    expect(await within(card).findByText(`0 de ${ANTES}`)).toBeInTheDocument();
  });

  it("tocar no nome do item abre /item/:id com 'Pra que serve' e 'Pra render mais'", async () => {
    const router = montar();
    const item = CATALOGO.itens.find((i) => i.id === ITEM_ABERTO)!;
    await userEvent.click(await screen.findByText(item.nome));
    expect(router.state.location.pathname).toBe(`/item/${ITEM_ABERTO}`);
    expect(screen.getByRole("heading", { level: 1, name: item.nome })).toBeInTheDocument();
    expect(screen.getByText("Pra que serve")).toBeInTheDocument();
    expect(screen.getByText("Pra render mais")).toBeInTheDocument();
    expect(screen.getByText(CATALOGO.instrucoes[item.instrucao].praQueServe)).toBeInTheDocument();
  });

  it("em /item/:id, 'Marcar como feito' marca e vira 'Desfazer'", async () => {
    const router = montar(`/item/${ID_MARCADO}`);
    await userEvent.click(await screen.findByRole("button", { name: `Marcar como feito: ${NOME_MARCADO}`, pressed: false }));
    expect(await screen.findByRole("button", { name: `Marcar como feito: ${NOME_MARCADO}`, pressed: true })).toHaveTextContent("Desfazer");
    expect(screen.queryByRole("button", { name: `Marcar como feito: ${NOME_MARCADO}`, pressed: false })).toBeNull();

    // O estado fica no banco: voltando ao Início o item está feito.
    await router.navigate("/");
    const card = await screen.findByRole("region", { name: ROTULOS[PERFIL.periodos.ids[0]] });
    expect(await within(card).findByText(`1 de ${ANTES}`)).toBeInTheDocument();
  });

  it("item que não existe mostra um aviso e o caminho de volta", async () => {
    montar("/item/nao-existe");
    expect(await screen.findByText("Esse item não existe mais.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Início/ })).toBeInTheDocument();
  });
  it("nenhum texto visível da casca casa com a lista de discrição", async () => {
    for (const caminho of ["/", `/item/${ITEM_ABERTO}`, "/lista", "/progresso", "/item/nao-existe"]) {
      montar(caminho);
      await pronto(caminho);
      expect(textosParaDiscricao().some((t) => expoe(t))).toBe(false);
      cleanup();
    }
  });
  it("o aviso de Desfazer some ao trocar de tela, e o feito continua", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULOS[PERFIL.periodos.ids[0]] });
    await userEvent.click(within(card).getByRole("checkbox", { name: NOME_MARCADO }));
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    await userEvent.click(screen.getByText(NOME_MARCADO));
    expect(screen.queryByText(`${NOME_MARCADO}: feito`)).toBeNull();
    expect(await screen.findByRole("button", { name: `Marcar como feito: ${NOME_MARCADO}`, pressed: true })).toHaveTextContent("Desfazer"); // o do item, já feito
    expect(screen.queryByRole("button", { name: `Marcar como feito: ${NOME_MARCADO}`, pressed: false })).toBeNull();
  });
});
