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
import { comprasDaSemana, resumoCompras } from "@/lista/compras";
import { marcarComprado, primeirasCompras, ultimasCompras } from "@/dados/compras";
import { ORDEM_COMPRA_CUIDADO } from "@/perfil/conteudo/compra-cuidado";
import { camada } from "@/lista/camadas";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { textosParaDiscricao } from "../ui/ajuda";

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

  it("pizza: 'Rende 2 porções' e a mussarela com '40 g no prato · 80 g na panela'", async () => {
    montar("/lista/comida/fundacao/receitas/pizza-frigideira");
    expect(await screen.findByText("Rende 2 porções")).toBeInTheDocument();
    expect(screen.getByText("Mussarela").closest("li")).toHaveTextContent("40 g no prato · 80 g na panela");
  });

  it("sábado da semana B: a pizza com a porção dela (a do casal só na compra); sexta sem jantar", async () => {
    const router = montar("/lista/comida/fundacao/cardapio/sabado");
    expect(await screen.findByText("Fim de semana B")).toBeInTheDocument();
    const jantar = screen.getByRole("region", { name: "Jantar" });
    expect(jantar).toHaveTextContent("Pizza de frigideira");
    expect(jantar).toHaveTextContent("1 porção");
    expect(within(jantar).getByText("Mussarela").closest("li")).toHaveTextContent("40 g");

    await router.navigate("/lista/comida/fundacao/cardapio/sexta");
    expect(await screen.findByRole("heading", { level: 1, name: "Sexta" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Jantar" })).toBeNull();
  });

  it("Movimento (Task 12) mostra os guias do gingado e da dança; Hábitos (Task 14) mostra o sono na rotina e nos guias", async () => {
    const router = montar("/lista/movimento/fundacao/guias");
    expect(await screen.findByText("Sentar com presença")).toBeInTheDocument();
    expect(screen.getByText("Uma música inteira")).toBeInTheDocument();
    await router.navigate("/lista/habitos/fundacao/rotina");
    expect(await screen.findByText("Luz apagada")).toBeInTheDocument();
    expect(screen.getByText("PC desligado")).toBeInTheDocument();
    await router.navigate("/lista/habitos/fundacao/guias");
    expect(await screen.findByText("A rampa do horário")).toBeInTheDocument();
  });

  it("protetor: farmácia, preço com unidade e quanto dura", async () => {
    montar("/lista/pele/fundacao/produtos/protetor");
    const ficha = await screen.findByRole("list", { name: "Sobre o produto" });
    expect(ficha).toHaveTextContent("Farmácia");
    expect(ficha).toHaveTextContent("R$ 38,00 por frasco 60 g");
    expect(ficha).toHaveTextContent("1 frasco 60 g dura 28 dias"); // Task 7: rosto de manhã + reaplicação à tarde
  });

  it("nenhum texto visível das camadas dela casa com a lista de discrição", async () => {
    const caminhos = [
      ...c.areas.map((a) => `/lista/${a.id}`),
      "/lista/comida/fundacao/cardapio/sabado",
      "/lista/comida/fundacao/receitas",
      "/lista/comida/fundacao/trocas",
      ...(c.trocas ?? []).map((g) => `/lista/comida/fundacao/trocas/${g.id}`),
      "/lista/pele/fundacao/produtos",
      "/lista/pele/fundacao/guias",
      "/lista/estilo/fundacao/produtos",
      "/lista/estilo/fundacao/guias",
      "/lista/movimento/fundacao/guias",
      "/lista/movimento/construcao/rotina",
      "/lista/estilo/fundacao/mural/mural-cores",
      "/lista/treino/fundacao/treino/quinta",
    ];
    for (const caminho of caminhos) {
      const { unmount } = render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
      await screen.findByRole("link", { name: /^‹/ });
      expect(textosParaDiscricao().some((t) => expoe(t)), caminho).toBe(false);
      unmount();
    }
  });
});

describe("peso que não muda do cru pro pronto (polimento final, P1)", () => {
  it("receita: sardinha e tomate com uma linha só ('125 g'); o flocão mantém no prato e na panela", async () => {
    montar("/lista/comida/fundacao/receitas/jantar-sardinha");
    const lista = await screen.findByRole("list", { name: "Ingredientes" });
    const sardinha = within(lista).getByText("Sardinha em lata").closest("li")!;
    expect(sardinha).toHaveTextContent(/^Sardinha em lata125 g$/);
    expect(within(lista).getByText("Tomate").closest("li")).toHaveTextContent(/^Tomate120 g$/);
    expect(within(lista).getByText("Flocão de milho").closest("li")).toHaveTextContent("60 g cuscuz pronto no prato · 20 g cru na panela");
  });

  it("bloco da refeição: o mesmo, no jantar de terça", async () => {
    const { BlocoRefeicao } = await import("@/telas/blocos/BlocoRefeicao");
    const { gravarEstado } = await import("@/dados/estado");
    await gravarEstado("faseAtual", "fundacao");
    render(<BlocoRefeicao momento="jantar" hoje="2026-12-22" />);
    const bloco = await screen.findByRole("region", { name: "Jantar de hoje" });
    expect(within(bloco).getByText("Sardinha em lata").closest("li")).toHaveTextContent(/^Sardinha em lata125 g$/);
    expect(within(bloco).getByText("Tomate").closest("li")).toHaveTextContent(/^Tomate120 g$/);
    expect(within(bloco).getByText("Flocão de milho").closest("li")).toHaveTextContent("60 g cuscuz pronto no prato · 20 g cru na panela");
  });
});

describe("listas de troca (lote 5)", () => {
  it("a busca dela devolve a lista de troca, e a rota abre", () => {
    for (const r of buscar(c, "trocas", "fundacao").filter((x) => x.tipo === "troca")) {
      expect(camada(c, segmentos(r.rota), W52, ANCORA_PADRAO), r.rota).not.toBeNull();
    }
    expect(buscar(c, "batata-doce", "fundacao")[0]).toMatchObject({ tipo: "troca", id: "carboidrato", rota: "/lista/comida/fundacao/trocas/carboidrato" });
  });

  it("a camada do carboidrato: uma porção de cada, pronto e cru", async () => {
    montar("/lista/comida/fundacao/trocas/carboidrato");
    const lista = await screen.findByRole("list", { name: "Trocas de carboidrato" });
    expect(within(lista).getByText("Arroz").closest("li")).toHaveTextContent("140 g cozido · 50 g cru");
    // Fator 1: o pronto é o próprio cru, sem arredondar um e o outro não.
    expect(within(lista).getByText("Batata-doce").closest("li")).toHaveTextContent("153 g cozida · 153 g cru");
    expect(screen.getByRole("link", { name: "‹ Trocas" })).toHaveAttribute("href", "/lista/comida/fundacao/trocas");
  });

  it("na marmita de segunda, o arroz tem 'Trocar por…' com a grama já feita; tomate e ovo não trocam", async () => {
    const { BlocoRefeicao } = await import("@/telas/blocos/BlocoRefeicao");
    const { gravarEstado } = await import("@/dados/estado");
    await gravarEstado("faseAtual", "fundacao");
    render(<BlocoRefeicao momento="almoco" hoje="2026-12-21" />);
    const bloco = await screen.findByRole("region", { name: "Almoço de hoje" });
    const arroz = within(bloco).getByText("Arroz").closest("li")!;
    const trocar = within(arroz).getByText("Trocar por…");
    expect(trocar.tagName).toBe("SUMMARY");
    expect(trocar.className).toMatch(/\bmin-h-toque\b/);
    expect(within(trocar).getByText("▾")).toHaveAttribute("aria-hidden", "true");
    expect(arroz).toHaveTextContent("Cada troca é conferida sozinha; duas trocas no mesmo dia somam.");
    const trocas = within(arroz).getByRole("list", { name: "Trocas de Arroz", hidden: true });
    const batata = within(trocas).getByText("Batata-doce").closest("li")!;
    expect(batata).toHaveTextContent("153 g cozida no prato · 153 g cru na panela");
    // O dia com esta troca: 2.151 kcal + 1,5 e 157 g − 1,6 (a TACO da batata-doce contra a do arroz).
    expect(batata).toHaveTextContent(`O dia fica em ${(2153).toLocaleString("pt-BR")} kcal · 155 g de proteína`);
    expect(within(trocas).getByText("Inhame").closest("li")).toHaveTextContent("186 g cozido no prato · 186 g cru na panela");
    // A troca é consulta: o prato do dia e o total não mudam.
    expect(arroz).toHaveTextContent("140 g cozido no prato · 50 g cru na panela");
    expect(within(bloco).getByText(`No dia: ${(2151).toLocaleString("pt-BR")} kcal · 157 g de proteína`)).toBeInTheDocument();
  });

  it("na fruta, o 'Trocar por…' e a lista dizem que o peso é só da polpa", async () => {
    const { BlocoRefeicao } = await import("@/telas/blocos/BlocoRefeicao");
    const { gravarEstado } = await import("@/dados/estado");
    await gravarEstado("faseAtual", "fundacao");
    render(<BlocoRefeicao momento="cafe" hoje="2026-12-21" />);
    const bloco = await screen.findByRole("region", { name: "Café de hoje" });
    expect(within(bloco).getByText("Laranja-pera").closest("li")).toHaveTextContent("Peso só da polpa, sem casca e sem caroço.");
    cleanup();
    montar("/lista/comida/fundacao/trocas/fruta");
    expect(await screen.findByText(/^Peso só da polpa, sem casca e sem caroço\. Uma porção/)).toBeInTheDocument();
  });

  it("no jantar de terça, o tomate e a sardinha seguem sem troca", async () => {
    const { BlocoRefeicao } = await import("@/telas/blocos/BlocoRefeicao");
    const { gravarEstado } = await import("@/dados/estado");
    await gravarEstado("faseAtual", "fundacao");
    render(<BlocoRefeicao momento="jantar" hoje="2026-12-22" />);
    const bloco = await screen.findByRole("region", { name: "Jantar de hoje" });
    expect(within(within(bloco).getByText("Tomate").closest("li")!).queryByText("Trocar por…")).toBeNull();
    expect(within(within(bloco).getByText("Sardinha em lata").closest("li")!).queryByText("Trocar por…")).toBeNull();
    expect(within(within(bloco).getByText("Flocão de milho").closest("li")!).getByText("Trocar por…")).toBeInTheDocument();
  });
});

describe("card Compras da Lista (rodada final, 2026-12-21)", () => {
  // O contador chamava a Compras sem `primeiraCompra`: a reposição do protetor neste mês travava de novo a fila e o
  // card contava menos que a Compras (o creme depilatório e a máscara sumiam).
  it("conta a fila pela primeira compra, igual à Compras", async () => {
    for (const id of ORDEM_COMPRA_CUIDADO[0]) await marcarComprado(id, "2026-W45", 1); // o 1º mês, em novembro
    await marcarComprado("protetor", W52, 38); // reposição nesta semana
    const ctx = { ancora: ANCORA_PADRAO, ultimaCompra: await ultimasCompras(), primeiraCompra: await primeirasCompras(), niveis: {} };
    const itens = comprasDaSemana(c, "fundacao", W52, ctx);
    expect(itens.map((i) => i.produto)).toEqual(expect.arrayContaining(["creme-depilatorio", "mascara-cabelo"]));
    const n = resumoCompras(itens, new Set(["protetor"]), 0).itensFaltando;
    montar("/lista");
    const card = await screen.findByRole("link", { name: /^Compras/ });
    expect(await within(card).findByText(`${n} itens`)).toBeInTheDocument();
  });
});
