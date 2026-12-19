// Polimento da entrega 5 (Lista, camadas, Compras e Mural): alvo de toque, borda lateral, escada de camadas,
// movimento (≤ 300 ms e nada com movimento reduzido), discrição com o exemplo e primeiro toque.
// Perfil de exemplo, segunda 14/12/2026 (2026-W51, semana A), fase "etapa-um". O mesmo filtro de discrição com
// o conteúdo dela mora em tests/perfil/telas.test.tsx (F23).
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement, forwardRef, useState, type ComponentType } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

// Cada `motion.*` montado deixa aqui as props de animação com que nasceu (uma vez por montagem: o `initial` só vale
// nela): o teste lê a duração e o deslize que a tela pede.
interface Captura { tag: string; id?: string; initial: unknown; transition?: { duration?: number; delay?: number }; layoutId?: string }
const capturas = vi.hoisted(() => [] as Captura[]);
vi.mock("motion/react", async (original) => {
  const real = await original<typeof import("motion/react")>();
  const cache = new Map<string, unknown>();
  const motion = new Proxy(real.motion, {
    get(alvo, tag, recebedor) {
      const Componente = Reflect.get(alvo, tag, recebedor);
      if (typeof tag !== "string" || typeof Componente !== "object" && typeof Componente !== "function") return Componente;
      if (!cache.has(tag)) {
        const Espiao = forwardRef<unknown, Record<string, unknown>>((props, ref) => {
          useState(() =>
            capturas.push({
              tag, id: props["data-testid"] as string | undefined, initial: props.initial,
              transition: props.transition as Captura["transition"], layoutId: props.layoutId as string | undefined,
            }),
          );
          return createElement(Componente as ComponentType<Record<string, unknown>>, { ...props, ref });
        });
        cache.set(tag, Espiao);
      }
      return cache.get(tag);
    },
  });
  return { ...real, motion };
});

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { adicionarImagem } from "@/dados/mural";
import { reiniciarEntradaDaGrade } from "@/telas/Lista";
import { arquivosDe, conferirEscadaESemHas, movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const PRODUTO = CATALOGO.produtos.find((p) => p.id === "locao")!;
const ALVOS = "a, button, [role=checkbox], [role=tab]";
// O toque de 44 px: no próprio alvo (min-h-toque) ou numa área invisível por cima (TOQUE_INVISIVEL, Task 26: as
// alternativas do treino do dia, que não podem abrir um vão de ~24 px entre as linhas).
const TOQUE = /(^|\s)(before:)?min-h-toque(\s|$)/;

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.comprados.clear(), db.sessoes.clear(), db.imagensMural.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  movimentoReduzido(true);
  capturas.length = 0;
  reiniciarEntradaDaGrade();
});
afterEach(() => {
  cleanup(); // antes de restaurar o createObjectURL
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(...entradas: string[]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  render(<RouterProvider router={router} />);
  return router;
}

/** Cada tela até ficar pronta: o conteúdo de verdade, não só o voltar. */
const TELAS: [string, () => Promise<unknown>][] = [
  ["/lista", () => screen.findByText(/^\d+ ite/)],
  [`/lista?q=${PRODUTO.nome}`, () => screen.findByRole("list", { name: "Resultados" })],
  ["/lista/cuidados", () => screen.findByRole("list", { name: "Cuidados" })],
  ["/lista/cozinha/etapa-um", () => screen.findByRole("list", { name: "Etapa um" })],
  ["/lista/corpo/etapa-um/treino/quinta", () => screen.findByRole("list", { name: "Exercícios" })],
  ["/lista/cozinha/etapa-um/cardapio", () => screen.findByRole("list", { name: "Cardápio" })],
  ["/lista/cozinha/etapa-um/cardapio/sabado", () => screen.findByText("Fim de semana A")],
  ["/lista/cozinha/etapa-um/receitas/sopa-lentilha", () => screen.findByRole("heading", { name: "Ingredientes" })],
  ["/lista/cuidados/etapa-um/produtos/locao", () => screen.findByRole("list", { name: "Sobre o produto" })],
  ["/lista/cuidados/etapa-um/mural/mural-ideias", () => screen.findByRole("list", { name: "Pinos" })],
  ["/lista/compras?lugar=mercado", () => screen.findByRole("checkbox", { name: "Lentilha" })],
  ["/lista/compras?lugar=farmacia", () => screen.findByRole("checkbox", { name: "Loção" })],
];

describe("polimento da Lista e das Compras", () => {
  it.each(TELAS)("todo link, botão, check e aba de %s tem min-h-toque (token da E1) e responde ao primeiro toque", async (caminho, pronto) => {
    await adicionarImagem("mural-ideias", new Blob(["x"]));
    montar(caminho);
    await pronto();
    const alvos = Array.from(document.querySelectorAll<HTMLElement>(ALVOS)).filter((el) => !el.closest("nav"));
    expect(alvos.length, caminho).toBeGreaterThan(0);
    const semToque = alvos.filter((el) => !TOQUE.test(el.className)).map((el) => el.getAttribute("aria-label") ?? el.textContent);
    expect(semToque, caminho).toEqual([]);
    // Sem atraso de toque duplo: o navegador não espera o segundo toque (touch-action: manipulation).
    const semManipulation = alvos.filter((el) => !/\btouch-manipulation\b/.test(el.className)).map((el) => el.getAttribute("aria-label") ?? el.textContent);
    expect(semManipulation, caminho).toEqual([]);
  });

  it.each(TELAS)("nenhuma borda lateral colorida (border-l-) em %s", async (caminho, pronto) => {
    montar(caminho);
    await pronto();
    expect(document.querySelectorAll("[class*='border-l-'], [class*='border-r-']")).toHaveLength(0);
  });

  it.each(TELAS)("nenhum texto visível nem nome acessível de %s casa com a lista de discrição (exemplo)", async (caminho, pronto) => {
    montar(caminho);
    await pronto();
    for (const t of textosParaDiscricao()) expect(expoe(t), `${caminho}: ${t}`).toBe(false);
  });

  it("nenhum z- fora da escada da E2 e nenhum :has nas telas novas", () => {
    const arquivos = arquivosDe(["telas/Lista.tsx", "telas/Camada.tsx", "telas/lista", "lista", "ui/SeletorFimDeSemana.tsx", "dados/otimista.ts"]);
    expect(arquivos).toEqual(expect.arrayContaining(["telas/lista/Compras.tsx", "telas/lista/Mural.tsx", "lista/camadas.ts"]));
    // O rodapé da Compras (45) e a tela cheia do Mural (60) estão lá: a varredura achou o que conferir.
    expect(conferirEscadaESemHas(arquivos)).toBeGreaterThanOrEqual(2);
  });

  it("a sombra do card mora só em ui/estilos.ts (CARD/SOMBRA_CARD)", () => {
    const arquivos = arquivosDe(["telas", "telas/inicio", "telas/lista", "telas/medir", "telas/progresso", "telas/ajustes", "treino", "ui"]).filter((a) =>
      /\.tsx?$/.test(a),
    );
    expect(arquivos.length).toBeGreaterThan(40);
    const comLiteral = arquivos.filter((a) => readFileSync(path.resolve(__dirname, "../../src", a), "utf-8").includes("shadow-[0_1px_6px_rgba(80,40,20,0.08)]"));
    expect(comLiteral).toEqual(["ui/estilos.ts"]);
    // Task 26: nenhuma sombra literal fora dos tokens (Chips, FolhaAtributo, FolhaFase e BarraAbas tinham as suas).
    const comSombraPropria = arquivos.filter((a) => a !== "ui/estilos.ts" && /shadow-\[/.test(readFileSync(path.resolve(__dirname, "../../src", a), "utf-8")));
    expect(comSombraPropria).toEqual([]);
  });
});

describe("alternativas do treino do dia (Ajuste pós-E5, Task 26)", () => {
  it("o link da alternativa não cresce (sem o vão de ~24 px): o toque de 44 px é uma área invisível por cima", async () => {
    montar("/lista/corpo/etapa-um/treino/quinta");
    await screen.findByRole("list", { name: "Exercícios" });
    const links = Array.from(document.querySelectorAll<HTMLElement>("[data-alternativas] a"));
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) {
      expect(a.className, a.textContent ?? "").not.toMatch(/(^|\s)min-h-toque(\s|$)/);
      expect(a.className).toMatch(/(^|\s)relative(\s|$)/);
      expect(a.className).toMatch(/(^|\s)before:absolute(\s|$)/);
      expect(a.className).toMatch(/(^|\s)before:min-h-toque(\s|$)/);
      expect(a.className).toMatch(/(^|\s)touch-manipulation(\s|$)/);
    }
  });
});

describe("animações", () => {
  it("com movimento reduzido, nenhuma transição de camada nem de aba tem style de transform", async () => {
    const router = montar("/lista/cozinha/etapa-um");
    const camada = (await screen.findByRole("list", { name: "Etapa um" })).closest<HTMLElement>("[data-testid=camada]")!;
    expect(camada.style.transform === "" || camada.style.transform === "none").toBe(true);
    expect(camada.style.opacity === "" || camada.style.opacity === "1").toBe(true);
    await router.navigate("/lista/compras?lugar=mercado");
    await screen.findByRole("checkbox", { name: "Lentilha" });
    await userEvent.click(screen.getByRole("tab", { name: /^Farmácia/ }));
    const pilula = within(screen.getByRole("tablist")).getByTestId("pilula");
    expect(pilula.style.transform === "" || pilula.style.transform === "none").toBe(true);
    // Nada animado foi montado: nem a camada, nem a pílula, nem a grade.
    expect(capturas.filter((c) => c.initial !== false && c.initial !== undefined)).toEqual([]);
    expect(capturas.filter((c) => c.layoutId)).toEqual([]);
  });

  it("sem movimento reduzido, a camada entra deslizando 16 px por ≤ 300 ms; subir entra pelo lado oposto; descer, pela direita", async () => {
    movimentoReduzido(false);
    const router = montar("/lista/cozinha/etapa-um");
    await screen.findByRole("list", { name: "Etapa um" });
    const entrou = capturas.filter((c) => c.id === "camada");
    expect(entrou.at(-1)).toMatchObject({ initial: { opacity: 0, x: 16 } });
    capturas.length = 0;
    await userEvent.click(screen.getByRole("link", { name: "‹ Cozinha" })); // subir
    await screen.findByRole("list", { name: "Cozinha" });
    expect(router.state.location.pathname).toBe("/lista/cozinha");
    const voltou = capturas.filter((c) => c.id === "camada");
    expect(voltou.at(-1)).toMatchObject({ initial: { opacity: 0, x: -16 } });
    capturas.length = 0;
    await userEvent.click(within(screen.getByRole("list", { name: "Cozinha" })).getAllByRole("link")[0]); // descer
    await screen.findByRole("list", { name: "Etapa um" });
    const desceu = capturas.filter((c) => c.id === "camada");
    expect(desceu.at(-1)).toMatchObject({ initial: { opacity: 0, x: 16 } });
    for (const c of [...entrou, ...voltou, ...desceu]) expect((c.transition?.duration ?? 1) + (c.transition?.delay ?? 0)).toBeLessThanOrEqual(0.3);
  });

  it("sem movimento reduzido, a pílula das abas desliza (layoutId) em ≤ 300 ms", async () => {
    movimentoReduzido(false);
    montar("/lista/compras?lugar=mercado");
    await screen.findByRole("checkbox", { name: "Lentilha" });
    await userEvent.click(screen.getByRole("tab", { name: /^Farmácia/ }));
    const pilulas = capturas.filter((c) => c.layoutId);
    expect(pilulas.length).toBeGreaterThan(0);
    for (const c of pilulas) expect(c.transition?.duration ?? 1).toBeLessThanOrEqual(0.3);
    expect(within(screen.getByRole("tab", { name: /^Farmácia/ })).getByTestId("pilula")).toBeInTheDocument();
  });

  it("a grade da Lista entra em escalonamento curto (≤ 240 ms no total) só na primeira montagem", async () => {
    movimentoReduzido(false);
    montar("/lista");
    await screen.findByText(/^\d+ ite/);
    const cards = capturas.filter((c) => c.id === "card-grade" && c.initial !== false);
    expect(cards.length).toBe(CATALOGO.areas.length + 1); // as áreas e o Compras
    for (const c of cards) expect((c.transition?.duration ?? 1) + (c.transition?.delay ?? 0)).toBeLessThanOrEqual(0.24);
    expect(new Set(cards.map((c) => c.transition?.delay)).size).toBeGreaterThan(1); // escalonado, não junto
    cleanup();
    capturas.length = 0;
    montar("/lista"); // voltar pra Lista não refaz a entrada
    await screen.findByText(/^\d+ ite/);
    expect(capturas.filter((c) => c.id === "card-grade" && c.initial !== false)).toEqual([]);
  });

  it("resultados da busca aparecem sem animação (digitar não pode atrasar)", async () => {
    movimentoReduzido(false);
    montar("/lista");
    await screen.findByText(/^\d+ ite/);
    capturas.length = 0;
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar" }), { target: { value: PRODUTO.nome } });
    const resultados = await screen.findByRole("list", { name: "Resultados" });
    // Só o ✕ de limpar nasce (um botão que afunda, sem entrada animada).
    expect(capturas.filter((c) => c.initial !== undefined && c.initial !== false)).toEqual([]);
    for (const li of within(resultados).getAllByRole("listitem")) expect(li.getAttribute("style")).toBeNull();
  });

  it("comprado: o nome risca e o preço esmaece em 150 ms, sem a linha sair do lugar (e parado com movimento reduzido)", async () => {
    montar("/lista/compras?lugar=mercado");
    const linhas = () => screen.getAllByRole("checkbox").map((c) => c.getAttribute("aria-label"));
    const antes = (await screen.findAllByRole("checkbox")).map((c) => c.getAttribute("aria-label"));
    await userEvent.click(screen.getByRole("checkbox", { name: "Lentilha" }));
    expect(linhas()).toEqual(antes);
    const nome = screen.getByText("Lentilha");
    expect(nome).toHaveClass("line-through", "transition-colors", "duration-150", "motion-reduce:transition-none");
    const detalhe = nome.nextElementSibling as HTMLElement;
    expect(detalhe).toHaveClass("opacity-60", "transition-opacity", "duration-150", "motion-reduce:transition-none");
  });
});

describe("primeiro toque", () => {
  it("um único click em card, entrada, aba e check já faz a ação", async () => {
    const router = montar("/lista");
    await screen.findByText(/^\d+ ite/);
    await userEvent.click(screen.getByRole("link", { name: /^Cozinha/ })); // card
    await waitFor(() => expect(router.state.location.pathname).toBe("/lista/cozinha"));
    await userEvent.click(within(await screen.findByRole("list", { name: "Cozinha" })).getAllByRole("link")[0]); // entrada
    await waitFor(() => expect(router.state.location.pathname).toBe("/lista/cozinha/etapa-um"));
    await router.navigate("/lista/compras?lugar=mercado");
    await screen.findByRole("checkbox", { name: "Lentilha" });
    await userEvent.click(screen.getByRole("tab", { name: /^Farmácia/ })); // aba
    expect(screen.getByRole("tab", { name: /^Farmácia/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Loção" })); // check
    expect(screen.getByRole("checkbox", { name: "Loção" })).toHaveAttribute("aria-checked", "true");
    await waitFor(async () => expect(await db.comprados.count()).toBe(1));
  });
});

describe("quebras de linha (o que dá pra garantir sem o olho)", () => {
  it("receita: '… por porção ·' e '… na panela' não quebram por dentro; a quebra só cabe depois do '·'", async () => {
    montar("/lista/cozinha/etapa-um/receitas/sopa-lentilha");
    const lista = await screen.findByRole("list", { name: "Ingredientes" });
    const item = within(lista).getAllByRole("listitem")[0];
    const pedacos = Array.from(item.querySelectorAll<HTMLElement>(".whitespace-nowrap")).map((e) => e.textContent);
    expect(pedacos).toHaveLength(2);
    expect(pedacos[0]).toMatch(/^\d[\d.]* g( cozida)? no prato ·$/);
    expect(pedacos[1]).toMatch(/^\d[\d.]* g( cru)? na panela$/);
    expect(item).toHaveTextContent(/\d g( cozida)? no prato · \d[\d.]* g( cru)? na panela/);
  });

  it("receita: todo ingrediente empilha (nome em cima, gramas embaixo), sem alternar entre uma e duas linhas", async () => {
    montar("/lista/cozinha/etapa-um/receitas/sopa-lentilha");
    const lista = await screen.findByRole("list", { name: "Ingredientes" });
    for (const item of within(lista).getAllByRole("listitem")) {
      expect(item).toHaveClass("flex-col", "min-h-toque");
      expect(item).not.toHaveClass("flex-wrap");
      expect(item).not.toHaveClass("justify-between");
    }
  });

  it("card de área: o resumo fica logo abaixo do nome (sem vão quando o vizinho estica a linha)", async () => {
    montar("/lista");
    const areas = await screen.findByRole("list", { name: "Áreas" });
    for (const card of within(areas).getAllByRole("link")) {
      expect(card).toHaveClass("flex-col", "justify-start");
      expect(card).not.toHaveClass("justify-between");
    }
  });

  it("voltar não quebra linha; título e rótulos das entradas quebram dentro do card (min-w-0, break-words)", async () => {
    montar("/lista/corpo/etapa-um/treino");
    const voltar = await screen.findByRole("link", { name: /^‹/ });
    expect(voltar).toHaveClass("whitespace-nowrap", "max-w-full");
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("break-words");
    const entrada = within(screen.getByRole("list", { name: "Rotina" })).getAllByRole("link")[0];
    expect(entrada.querySelector(".min-w-0")).toHaveClass("break-words");
  });

  it("Compras: o nome quebra antes de o preço o empurrar (min-w-0, break-words); as 3 abas dividem a largura", async () => {
    montar("/lista/compras?lugar=mercado");
    const linha = (await screen.findByRole("checkbox", { name: "Lentilha" })).closest("li")!;
    const botao = within(linha).getByRole("button", { expanded: false });
    expect(botao).toHaveClass("min-w-0");
    expect(within(linha).getByText("Lentilha")).toHaveClass("break-words");
    expect(screen.getByRole("tablist")).toHaveClass("grid-cols-3");
    for (const t of screen.getAllByRole("tab")) expect(t).toHaveClass("min-w-0");
  });

  it("a busca fica à vista ao rolar (sticky) e o ✕ cabe na folga do campo", async () => {
    montar(`/lista?q=${PRODUTO.nome}`);
    const campo = await screen.findByRole("searchbox", { name: "Buscar" });
    expect(campo.closest(".sticky")).toHaveClass("z-[40]"); // na escada, pra o card pressionado não pintar por cima
    expect(campo).toHaveClass("pr-12"); // 48 px de folga
    expect(screen.getByRole("button", { name: "Limpar a busca" })).toHaveClass("w-12");
  });

  it("a busca grudada no topo tem respiro (faixa creme acima do campo)", async () => {
    montar("/lista");
    const campo = await screen.findByRole("searchbox", { name: "Buscar" });
    const faixa = campo.closest<HTMLElement>(".sticky")!;
    expect(faixa).toHaveClass("top-0", "bg-creme", "pt-[calc(env(safe-area-inset-top)+0.5rem)]");
  });

  it("campo vazio: placeholder curto e sem a folga do ✕ (cabe em 320 px); com texto, a folga volta", async () => {
    montar("/lista");
    const campo = await screen.findByRole("searchbox", { name: "Buscar" });
    expect(campo).toHaveAttribute("placeholder", "Buscar exercício, receita…");
    expect(campo).toHaveClass("pr-3");
    expect(campo).not.toHaveClass("pr-12");
    await userEvent.type(campo, "a");
    expect(screen.getByRole("searchbox", { name: "Buscar" })).toHaveClass("pr-12");
  });
});
