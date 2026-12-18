// As camadas da Lista com o conteúdo dela (os casos do motor, com o exemplo: tests/lista/camadas.test.ts e
// tests/telas/camadas.test.tsx).
import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { buscar } from "@/lista/busca";
import { camada } from "@/lista/camadas";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";

const c = CATALOGO;
const SEGUNDA = new Date(2026, 11, 21, 9, 0, 0); // 2026-W52: semana B
const W52 = "2026-W52";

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

function montar(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}
const segmentos = (rota: string) => rota.replace(/^\/lista\//, "").split("/");

describe("toda rota de camada que a busca dela devolve abre", () => {
  // A busca monta a rota do produto e da receita com a fase atual, e a do treino com a fase dele.
  for (const f of c.fases) {
    it(`fase ${f.id}: produtos, receitas e treinos`, () => {
      let vistos = 0;
      for (const [tipo, nomes] of [
        ["produto", c.produtos.map((p) => p.nome)],
        ["receita", c.receitas.map((r) => r.nome)],
        ["treino", c.treinos.map((t) => t.nome)],
      ] as const) {
        for (const nome of nomes) {
          for (const r of buscar(c, nome, f.id).filter((x) => x.tipo === tipo && x.rota.startsWith("/lista/"))) {
            vistos += 1;
            expect(camada(c, segmentos(r.rota), W52, ANCORA_PADRAO), `${f.id}: ${r.rota}`).not.toBeNull();
          }
        }
      }
      expect(vistos).toBeGreaterThanOrEqual(c.produtos.length + c.treinos.length);
    });
  }
});

describe("camadas dela", () => {
  it("abrir direto /lista/treino/fundacao/treino/quinta mostra a Superior B e '‹ Rotina'", async () => {
    montar("/lista/treino/fundacao/treino/quinta");
    expect(await screen.findByRole("heading", { level: 1, name: "Quinta" })).toBeInTheDocument();
    expect(screen.getByText("Superior B")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Rotina" })).toHaveAttribute("href", "/lista/treino/fundacao/treino");
  });

  it("segunda: 'ou Leg press sentado' e o hip thrust com 'ou Hip thrust com barra · Ponte com barra no chão'", async () => {
    montar("/lista/treino/fundacao/treino/segunda");
    const itens = within(await screen.findByRole("list", { name: "Exercícios" })).getAllByRole("listitem");
    const de = (nome: string) => itens.find((li) => li.querySelector("a")?.textContent?.startsWith(nome))!;
    expect(de("Leg press").querySelector("[data-alternativas]")).toHaveTextContent("ou Leg press sentado");
    expect(de("Hip thrust na máquina").querySelector("[data-alternativas]")).toHaveTextContent("ou Hip thrust com barra · Ponte com barra no chão");
  });

  it("pizza: 'Rende 2 porções' e a mussarela com '80 g na panela · 40 g por porção'", async () => {
    montar("/lista/comida/fundacao/receitas/pizza-frigideira");
    expect(await screen.findByText("Rende 2 porções")).toBeInTheDocument();
    expect(screen.getByText("Mussarela").closest("li")).toHaveTextContent("80 g na panela · 40 g por porção");
  });

  it("sábado da semana B: a pizza com 2 porções; sexta sem jantar", async () => {
    const router = montar("/lista/comida/fundacao/cardapio/sabado");
    expect(await screen.findByText("Fim de semana B")).toBeInTheDocument();
    const jantar = screen.getByRole("region", { name: "Jantar" });
    expect(jantar).toHaveTextContent("Pizza de frigideira");
    expect(jantar).toHaveTextContent("2 porções");
    expect(within(jantar).getByText("Mussarela").closest("li")).toHaveTextContent("80 g");

    await router.navigate("/lista/comida/fundacao/cardapio/sexta");
    expect(await screen.findByRole("heading", { level: 1, name: "Sexta" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Jantar" })).toBeNull();
  });

  it("Movimento e Hábitos, sem atributos até a E6, mostram o vazio", async () => {
    const router = montar("/lista/movimento");
    expect(await screen.findByText("Nada aqui ainda.")).toBeInTheDocument();
    await router.navigate("/lista/habitos/fundacao/rotina");
    expect(await screen.findByText("Nada aqui nesta fase ainda.")).toBeInTheDocument();
  });

  it("protetor: farmácia, preço com unidade e quanto dura", async () => {
    montar("/lista/pele/fundacao/produtos/protetor");
    const ficha = await screen.findByRole("list", { name: "Sobre o produto" });
    expect(ficha).toHaveTextContent("Farmácia");
    expect(ficha).toHaveTextContent("R$ 35,00 por frasco");
    expect(ficha).toHaveTextContent("1 frasco dura 60 dias");
  });

  it("nenhum texto visível das camadas dela casa com a lista de discrição", async () => {
    const caminhos = [
      ...c.areas.map((a) => `/lista/${a.id}`),
      "/lista/comida/fundacao/cardapio/sabado",
      "/lista/comida/fundacao/receitas",
      "/lista/pele/fundacao/produtos",
      "/lista/estilo/fundacao/mural/mural-cores",
      "/lista/treino/fundacao/treino/quinta",
    ];
    for (const caminho of caminhos) {
      const { unmount } = render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
      await screen.findByRole("link", { name: /^‹/ });
      expect(expoe(document.body.textContent ?? ""), caminho).toBe(false);
      unmount();
    }
  });
});
