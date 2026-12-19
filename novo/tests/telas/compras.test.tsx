import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { marcarComprado } from "@/dados/compras";
import { gravarMedicao } from "@/dados/medicoes";
import { COR_ATRIBUTO } from "@/ui/tema";
import { PERFIL } from "@perfil";
import { movimentoReduzido } from "../ui/ajuda";

// Perfil de exemplo, 2026-W51 (A no calendário), fase "etapa-um", verba R$ 150:
// - mercado (atributo "prato"): Lentilha 900 g (conta: 880 g, ~R$ 8) e Aveia em flocos 1 × pacote 250 g (conta: 220 g, ~R$ 5),
//   as duas da Sopa de lentilha · 11 porções (almoço seg–sex, jantar dom–qui e o sábado A);
// - farmácia (atributo "ritmo"): Loção 1 × frasco, ~R$ 20 (a única de cuidado; conta na verba);
// - online: nada (o Dado de mesa é do "jogo", fora da etapa um).
// No sábado B entra a Panqueca de aveia (2 porções dela + 1 do casal, 180 g de aveia) no lugar do jantar de sopa.
// O Esfoliante (farmácia, "ritmo") só entra a partir do nível 2: no banco limpo, fica de fora.
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const SEMANA = "2026-W51";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.estado.clear(), db.comprados.clear(), db.medicoes.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  movimentoReduzido(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/lista/compras?lugar=mercado", entradas: string[] = []) {
  const router = createMemoryRouter(rotas, { initialEntries: [...entradas, caminho] });
  render(<RouterProvider router={router} />);
  return router;
}
const aba = (nome: RegExp) => screen.findByRole("tab", { name: nome });
const check = (nome: string) => screen.findByRole("checkbox", { name: nome });
const rodape = () => screen.findByRole("region", { name: "Totais" });
const comprados = () => db.comprados.toArray();

describe("Compras", () => {
  it("'‹ Lista' volta pra /lista; título 'Compras' e a semana ('14 a 20/12')", async () => {
    const router = montar();
    expect(await screen.findByRole("heading", { level: 1, name: "Compras" })).toBeInTheDocument();
    expect(screen.getByText("14 a 20/12")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "‹ Lista" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/lista"));
  });

  it("vinda do card da Lista, trocar de aba e voltar sobe pelo histórico (sem descer de novo)", async () => {
    const router = montar("/lista");
    await userEvent.click(await screen.findByRole("link", { name: /^Compras/ }));
    await userEvent.click(await aba(/^Farmácia/));
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=farmacia"));
    await userEvent.click(screen.getByRole("link", { name: "‹ Lista" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/lista"));
    expect(router.state.historyAction).toBe("POP");
  });

  it("abas Mercado, Farmácia e Online com a contagem do que falta; a aba vem do ?lugar= e sobrevive ao recarregar", async () => {
    const router = montar("/lista/compras?lugar=farmacia");
    expect(await aba(/^Farmácia/)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Mercado 2" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tab", { name: "Farmácia 1" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Online 0" })).toBeInTheDocument();
    for (const t of screen.getAllByRole("tab")) expect(t).toHaveClass("min-h-toque");
    expect(await check("Loção")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Lentilha" })).toBeNull();

    await userEvent.click(screen.getByRole("tab", { name: "Mercado 2" }));
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=mercado"));
    cleanup();
    montar(router.state.location.pathname + router.state.location.search);
    expect(await aba(/^Mercado/)).toHaveAttribute("aria-selected", "true");
    expect(await check("Lentilha")).toBeInTheDocument();
  });

  it("sem ?lugar=, abre na primeira aba com item faltando e fixa no endereço", async () => {
    await marcarComprado("lentilha", SEMANA, 8.1);
    await marcarComprado("aveia", SEMANA, 5);
    const router = montar("/lista/compras");
    expect(await aba(/^Farmácia/)).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=farmacia"));
    // Marcar o último da aba não pula pra outra.
    await userEvent.click(await check("Loção"));
    expect(screen.getByRole("tab", { name: "Farmácia 0" })).toHaveAttribute("aria-selected", "true");
  });

  it("itens agrupados por atributo, com o nome do atributo na cor dele", async () => {
    montar();
    await check("Lentilha");
    const prato = CATALOGO.atributos.find((a) => a.id === "prato")!;
    const grupo = screen.getByRole("region", { name: prato.nome });
    const titulo = within(grupo).getByRole("heading", { name: prato.nome });
    expect(titulo).toHaveStyle({ color: COR_ATRIBUTO[prato.cor] });
    expect(within(grupo).getAllByRole("checkbox").map((c) => c.getAttribute("aria-label"))).toEqual(["Lentilha", "Aveia em flocos"]);
  });

  it("linha de comida mostra a quantidade fechada e a conta: '900 g' e 'conta: 880 g'", async () => {
    montar();
    const linha = (await check("Lentilha")).closest("li")!;
    expect(linha).toHaveTextContent("900 g");
    expect(linha).toHaveTextContent("conta: 880 g");
    expect(linha).toHaveTextContent("~R$ 8");
    const aveia = (await check("Aveia em flocos")).closest("li")!;
    expect(aveia).toHaveTextContent("1 × pacote 250 g");
    expect(aveia).toHaveTextContent("conta: 220 g");
  });

  it("a linha só quebra nos ' · ': cada pedaço é inteiro (nowrap) e o número fica colado na unidade (espaço inquebrável)", async () => {
    montar();
    const linha = (await check("Lentilha")).closest("li")!;
    const pedacos = Array.from(linha.querySelectorAll(".whitespace-nowrap")).map((e) => e.textContent);
    expect(pedacos).toEqual(["900\u00a0g", "conta: 880\u00a0g", "~R$\u00a08"]);
    const aveia = (await check("Aveia em flocos")).closest("li")!;
    expect(Array.from(aveia.querySelectorAll(".whitespace-nowrap")).map((e) => e.textContent)).toEqual([
      "1\u00a0×\u00a0pacote 250 g", "conta: 220\u00a0g", "~R$\u00a05",
    ]);
  });

  it("tocar na linha (fora do check) expande as origens e não marca", async () => {
    montar();
    const linha = (await check("Lentilha")).closest("li")!;
    const abrir = within(linha).getByRole("button", { expanded: false });
    expect(abrir).toHaveClass("min-h-toque");
    await userEvent.click(abrir);
    expect(within(linha).getByRole("list", { name: "De onde vem: Lentilha" })).toHaveTextContent("Sopa de lentilha · 11 porções · 880 g");
    expect(within(linha).getByRole("button", { expanded: true })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lentilha" })).toHaveAttribute("aria-checked", "false");
    expect(await comprados()).toEqual([]);
  });

  it("um toque no check marca, risca, mostra 'Desfazer' e persiste ao remontar", async () => {
    montar();
    await userEvent.click(await check("Lentilha"));
    expect(screen.getByRole("checkbox", { name: "Lentilha" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Lentilha")).toHaveClass("line-through");
    expect(await screen.findByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    expect(screen.getByText("Lentilha: comprado")).toBeInTheDocument();
    await waitFor(async () => expect(await comprados()).toMatchObject([{ produto: "lentilha", semana: SEMANA, valor: 8.1 }]));
    cleanup();
    montar();
    expect(await check("Lentilha")).toHaveAttribute("aria-checked", "true");
  });

  it("toque duplo rápido no check grava um registro só", async () => {
    montar();
    const c = await check("Lentilha");
    fireEvent.click(c);
    fireEvent.click(c);
    await waitFor(async () => expect(await comprados()).toHaveLength(1));
    expect(screen.getByRole("checkbox", { name: "Lentilha" })).toHaveAttribute("aria-checked", "true");
  });

  it("'Desfazer' desmarca e o item volta pro total", async () => {
    montar();
    const totais = await rodape();
    expect(totais).toHaveTextContent("Falta aqui R$ 13");
    await userEvent.click(await check("Lentilha"));
    await waitFor(() => expect(totais).toHaveTextContent("Falta aqui R$ 5"));
    await userEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    expect(screen.getByRole("checkbox", { name: "Lentilha" })).toHaveAttribute("aria-checked", "false");
    await waitFor(() => expect(totais).toHaveTextContent("Falta aqui R$ 13"));
    await waitFor(async () => expect(await comprados()).toEqual([]));
  });

  it("enquanto os comprados carregam, nenhum check aparece (nem marcado, nem desmarcado)", async () => {
    await marcarComprado("lentilha", SEMANA, 8.1);
    montar();
    // O primeiro check que aparece já é o do banco: nada de desmarcado que vira marcado.
    expect(await check("Lentilha")).toHaveAttribute("aria-checked", "true");
  });

  it("se a gravação falha, o check volta e avisa 'Não deu pra salvar. Tenta de novo.'", async () => {
    montar();
    const c = await check("Lentilha");
    vi.spyOn(db.comprados, "put").mockRejectedValueOnce(new Error("disco cheio"));
    fireEvent.click(c);
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lentilha" })).toHaveAttribute("aria-checked", "false");
  });

  it("rodapé: 'Falta aqui', 'Na semana' e a linha da verba", async () => {
    // R$ 140 de cuidado já comprados no mês (o Dado de mesa, semana passada): sobram R$ 10 dos R$ 150.
    await marcarComprado("dado", "2026-W50", 140);
    montar();
    const totais = await rodape();
    await waitFor(() => expect(totais).toHaveTextContent("Falta aqui R$ 13"));
    expect(totais).toHaveTextContent("Na semana R$ 33");
    expect(within(totais).getByText(/^Cuidado e jogo: R\$ 20 faltam · R\$ 10 livres de R\$ 150 no mês/)).toBeInTheDocument();
    expect(PERFIL.textos.verba).toBe("Cuidado e jogo"); // o rótulo é do perfil, não do motor
    expect(within(totais).getByText(/Passa R\$ 10 da verba\./)).toBeInTheDocument();
    // O valor nunca se parte entre "R$" e o número.
    const valores = Array.from(totais.querySelectorAll("strong"));
    expect(valores.map((v) => v.textContent)).toEqual(["R$\u00a013", "R$\u00a033"]);
    for (const v of valores) expect(v).toHaveClass("whitespace-nowrap");
    expect(totais).toHaveClass("fixed", "z-[45]");
    expect(totais.closest("section")).toHaveClass("pb-[calc(3.5rem+6rem)]");
  });

  it("com tudo dentro da verba: 'Cabe na verba do mês.'", async () => {
    montar();
    const totais = await rodape();
    await waitFor(() => expect(totais).toHaveTextContent("Cabe na verba do mês."));
    expect(totais).toHaveTextContent("Cuidado e jogo: R$ 20 faltam · R$ 150 livres de R$ 150 no mês");
  });

  it("um comprado de produto que saiu do catálogo não entra na verba", async () => {
    await marcarComprado("produto-sumido", "2026-W50", 140); // mesmo mês, id que o catálogo não tem mais
    montar();
    const totais = await rodape();
    await waitFor(() => expect(totais).toHaveTextContent("Cabe na verba do mês."));
    expect(totais).toHaveTextContent("Cuidado e jogo: R$ 20 faltam · R$ 150 livres de R$ 150 no mês");
  });

  it("a linha da verba nunca fala de comida, cortar ou tirar", async () => {
    await marcarComprado("dado", "2026-W50", 140); // passando da verba, o caso em que a copy poderia sugerir corte
    montar();
    const totais = await rodape();
    await waitFor(() => expect(totais).toHaveTextContent("Passa"));
    expect(totais.textContent).not.toMatch(/comida|cortar|tirar|alimento/i);
  });

  it("trocar o fim de semana (A ↔ B) recalcula a lista na hora", async () => {
    montar();
    expect(await screen.findByRole("button", { name: "Fim de semana A" })).toHaveAttribute("aria-pressed", "true");
    const aveia = () => screen.getByRole("checkbox", { name: "Aveia em flocos" }).closest("li")!;
    await check("Aveia em flocos");
    expect(aveia()).toHaveTextContent("1 × pacote 250 g");
    await userEvent.click(within(aveia()).getByRole("button", { expanded: false }));
    expect(aveia()).not.toHaveTextContent("Panqueca de aveia");

    await userEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    await waitFor(() => expect(aveia()).toHaveTextContent("2 × pacote 250 g"));
    // 2 porções dela + 1 do casal (porcoesCasal, E6 Task 6b)
    expect(aveia()).toHaveTextContent("conta: 380 g");
    expect(aveia()).toHaveTextContent("Panqueca de aveia · 2 porções + 1 da casa · 180 g"); // Task 26: as dela à parte
    expect(screen.getByRole("button", { name: "Fim de semana B" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "Fim de semana A" }));
    await waitFor(() => expect(aveia()).toHaveTextContent("1 × pacote 250 g"));
    expect(aveia()).not.toHaveTextContent("Panqueca de aveia");
  });

  it("o que já foi marcado na semana e saiu da lista continua à vista pra desmarcar", async () => {
    await marcarComprado("dado", SEMANA, 12); // do "jogo", fora da etapa um: a derivação não o traz
    montar("/lista/compras?lugar=online");
    const dado = await check("Dado de mesa");
    expect(dado).toHaveAttribute("aria-checked", "true");
    expect(dado.closest("li")).toHaveTextContent("fora da lista desta semana");
    await userEvent.click(dado);
    await waitFor(async () => expect(await comprados()).toEqual([]));
    expect(await screen.findByText("Nada pra comprar aqui nesta semana.")).toBeInTheDocument();
  });

  it("desmarcar o que está fora da lista mostra 'Desfazer', que regrava com o valor antigo", async () => {
    await marcarComprado("dado", SEMANA, 12);
    montar("/lista/compras?lugar=online");
    await userEvent.click(await check("Dado de mesa"));
    expect(await screen.findByText("Dado de mesa: desmarcado")).toBeInTheDocument();
    await waitFor(async () => expect(await comprados()).toEqual([]));
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await check("Dado de mesa")).toHaveAttribute("aria-checked", "true");
    await waitFor(async () => expect(await comprados()).toMatchObject([{ produto: "dado", semana: SEMANA, valor: 12 }]));
  });

  it("desmarcar o que está na lista não mostra toast (o item fica à vista pra marcar de novo)", async () => {
    await marcarComprado("lentilha", SEMANA, 8.1);
    montar();
    await userEvent.click(await check("Lentilha"));
    await waitFor(async () => expect(await comprados()).toEqual([]));
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("abas: cada uma controla o painel (tabpanel), só a escolhida entra no Tab, e as setas trocam de aba", async () => {
    const router = montar();
    const mercado = await aba(/^Mercado/);
    const painel = screen.getByRole("tabpanel");
    expect(mercado).toHaveAttribute("aria-controls", painel.id);
    expect(painel).toHaveAttribute("aria-labelledby", mercado.id);
    for (const t of screen.getAllByRole("tab")) expect(t).toHaveAttribute("tabindex", t === mercado ? "0" : "-1");
    expect(within(painel).getByRole("checkbox", { name: "Lentilha" })).toBeInTheDocument();
    mercado.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=farmacia"));
    expect(await aba(/^Farmácia/)).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=online"));
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(router.state.location.search).toBe("?lugar=mercado"));
  });

  it("aba sem nada: 'Nada pra comprar aqui nesta semana.'", async () => {
    montar("/lista/compras?lugar=online");
    expect(await screen.findByText("Nada pra comprar aqui nesta semana.")).toBeInTheDocument();
    expect(screen.queryAllByRole("checkbox")).toEqual([]);
  });

  it("a semana vem do relógio: na W53 o título diz '28/12 a 3/1'", async () => {
    vi.setSystemTime(new Date(2026, 11, 28, 9, 0, 0));
    await gravarMedicao("massa", 80, "2026-12-23"); // a pesagem da quarta feita: a trava de medir não leva a /medir
    montar();
    expect(await screen.findByText("28/12 a 3/1")).toBeInTheDocument();
  });
});
