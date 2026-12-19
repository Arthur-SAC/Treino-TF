import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TelaCamada } from "@/telas/Camada";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { prescricaoEmTexto } from "@/treino/linhas";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

// Motor, perfil de exemplo: Corpo (treino), Cozinha (cardápio, receitas, produtos) e Cuidados (rotina, produtos, mural).
// Segunda 14/12/2026 = 2026-W51, semana A. Os mesmos casos com o conteúdo dela: tests/perfil/lista-telas.test.tsx.
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.comprados.clear(), db.sessoes.clear(), db.imagensMural.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  movimentoReduzido(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(...entradas: string[]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  render(<RouterProvider router={router} />);
  return router;
}
const local = (router: ReturnType<typeof montar>) => router.state.location.pathname;
const titulo = (nome: string) => screen.findByRole("heading", { level: 1, name: nome });
const nomeDe = (id: string) => CATALOGO.exercicios.find((e) => e.id === id)!.nome;
const QUINTA = "/lista/corpo/etapa-um/treino/quinta";
const ROTINA = "/lista/corpo/etapa-um/treino";

describe("camadas: voltar previsível", () => {
  it("abrir direto /lista/corpo/etapa-um/treino/quinta mostra o treino e '‹ Rotina'", async () => {
    montar(QUINTA);
    expect(await titulo("Quinta")).toBeInTheDocument();
    expect(screen.getByText("Tronco B (qui)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Rotina" })).toHaveAttribute("href", ROTINA);
  });

  it("'‹ Rotina' leva a /lista/corpo/etapa-um/treino mesmo sem histórico, trocando a entrada (sem empilhar)", async () => {
    const router = montar(QUINTA);
    await userEvent.click(await screen.findByRole("link", { name: "‹ Rotina" }));
    expect(local(router)).toBe(ROTINA);
    expect(router.state.historyAction).toBe("REPLACE");
    expect(await titulo("Rotina")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Etapa um" })).toHaveAttribute("href", "/lista/corpo/etapa-um");
  });

  it("vindo do nível de cima, o '‹' volta pelo histórico (o voltar do Android não desce de novo)", async () => {
    const router = montar("/lista", ROTINA);
    await userEvent.click(await screen.findByRole("link", { name: /^Quinta/ }));
    expect(local(router)).toBe(QUINTA);
    await userEvent.click(await screen.findByRole("link", { name: "‹ Rotina" }));
    expect(local(router)).toBe(ROTINA);
    expect(router.state.historyAction).toBe("POP");
    await router.navigate(-1);
    expect(local(router)).toBe("/lista");
  });

  it("do card da área na Lista, '‹ Lista' volta pelo histórico", async () => {
    const router = montar("/lista");
    await userEvent.click(within(await screen.findByRole("list", { name: "Áreas" })).getByRole("link", { name: /^Corpo/ }));
    expect(await titulo("Corpo")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "‹ Lista" }));
    expect(local(router)).toBe("/lista");
    expect(router.state.historyAction).toBe("POP");
  });

  it("rota errada mostra 'Não achei isso.' e voltar pro nível de cima que existe", async () => {
    const router = montar("/lista/corpo/etapa-um/treino/sabado");
    expect(await screen.findByText("Não achei isso.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "‹ Rotina" }));
    expect(local(router)).toBe(ROTINA);

    await router.navigate("/lista/xyz/qualquer");
    expect(await screen.findByText("Não achei isso.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Lista" })).toHaveAttribute("href", "/lista");
  });

  it("fora do cardápio, o voltar, o título e o conteúdo saem no 1º quadro, sem esperar a âncora (a rolagem volta no lugar)", () => {
    // Sem a trava (que ocupa o 1º quadro): a camada sozinha. Nada de await: tem que estar lá já no render.
    render(
      <MemoryRouter initialEntries={[QUINTA]}>
        <Routes>
          <Route path="/lista/*" element={<TelaCamada />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Quinta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Rotina" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Exercícios" })).toBeInTheDocument();
  });

  it("no cardápio, enquanto a âncora carrega, voltar e título aparecem e nenhuma variante é escolhida", async () => {
    render(
      <MemoryRouter initialEntries={["/lista/cozinha/etapa-um/cardapio/sabado"]}>
        <Routes>
          <Route path="/lista/*" element={<TelaCamada />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Sábado" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Cardápio" })).toBeInTheDocument();
    expect(screen.queryByText(/Fim de semana/)).toBeNull();
    expect(await screen.findByText("Fim de semana A")).toBeInTheDocument();
  });

  it("barra no fim do caminho não muda a camada", async () => {
    montar("/lista/corpo/");
    expect(await titulo("Corpo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "‹ Lista" })).toBeInTheDocument();
  });
});

describe("camadas: listas", () => {
  it("cada entrada é o próprio link, com rótulo, resumo, seta e a cor no ícone (nunca borda lateral), e ≥ 44 px", async () => {
    const router = montar(ROTINA);
    const lista = await screen.findByRole("list", { name: "Rotina" });
    const links = within(lista).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["SegundaPernas A (seg)›", "TerçaTronco A (ter)›", "QuartaPernas B (qua)›", "QuintaTronco B (qui)›", "SextaPernas C (sex)›"]);
    for (const l of links) {
      expect(l.tagName).toBe("A");
      expect(l).toHaveClass("min-h-toque");
      expect(l.className).not.toMatch(/border-l/);
      const cor = l.querySelector<HTMLElement>("[data-cor]")!;
      expect(cor.style.backgroundColor).not.toBe("");
      expect(cor).toHaveClass("size-4"); // 16 px: o ponto de 10 px sumia no aparelho
    }
    expect(document.querySelectorAll("button a, a button")).toHaveLength(0);
    await userEvent.click(links[3]);
    expect(local(router)).toBe(QUINTA);
  });

  it("camada sem entradas mostra 'Nada aqui nesta fase ainda.'", async () => {
    montar("/lista/corpo/etapa-dois/treino");
    expect(await screen.findByText("Nada aqui nesta fase ainda.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Rotina" })).toBeNull();
  });

  it("cardápio: os 7 dias com quantas refeições cada um tem", async () => {
    montar("/lista/cozinha/etapa-um/cardapio");
    const lista = await screen.findByRole("list", { name: "Cardápio" });
    const links = within(lista).getAllByRole("link");
    expect(links).toHaveLength(7);
    expect(links[0]).toHaveTextContent("Segunda2 refeições");
    expect(links[4]).toHaveTextContent("Sexta1 refeição");
  });
});

describe("camadas: treino do dia", () => {
  it("cada exercício com o texto de prescricaoEmTexto; tocar abre /exercicio/:id, 'Começar treino' abre /treino/:treinoId, e nada é marcado", async () => {
    const router = montar(QUINTA);
    const lista = await screen.findByRole("list", { name: "Exercícios" });
    const treino = CATALOGO.treinos.find((t) => t.id === "tronco-qui")!;
    const itens = within(lista).getAllByRole("listitem");
    expect(itens).toHaveLength(treino.exercicios.length);
    treino.exercicios.forEach((p, i) => {
      expect(itens[i]).toHaveTextContent(nomeDe(p.exercicio));
      expect(itens[i]).toHaveTextContent(prescricaoEmTexto(p));
    });
    expect(itens[0]).toHaveTextContent("3 séries de 10–12 · descanso 1:30");
    expect(screen.getByRole("link", { name: "Começar treino" })).toHaveAttribute("href", "/treino/tronco-qui");
    expect(screen.getByRole("link", { name: "Começar treino" })).toHaveClass("min-h-toque");

    await userEvent.click(within(itens[0]).getByRole("link", { name: new RegExp(`^${nomeDe("remada-apoiada")}`) }));
    expect(local(router)).toBe("/exercicio/remada-apoiada");
    expect(await db.marcacoes.count()).toBe(0);
    expect(await db.sessoes.count()).toBe(0);
  });

  it("toda prescrição mostra as alternativas embaixo do nome, e tocar numa abre /exercicio/:id dela", async () => {
    const router = montar("/lista/corpo/etapa-um/treino/segunda");
    const itens = within(await screen.findByRole("list", { name: "Exercícios" })).getAllByRole("listitem");
    const treino = CATALOGO.treinos.find((t) => t.id === "pernas-seg")!;
    treino.exercicios.forEach((p, i) => {
      expect(itens[i].querySelector("[data-alternativas]")).toHaveTextContent(`ou ${p.alternativas.map(nomeDe).join(" · ")}`);
    });
    expect(itens[1].querySelector("[data-alternativas]")).toHaveTextContent("ou Elevação de quadril com barra · Elevação de quadril no chão");
    const alt = within(itens[1]).getByRole("link", { name: "Elevação de quadril no chão" });
    expect(alt).toHaveClass("before:min-h-toque"); // toque de 44 px invisível, sem vão na linha (Task 26)
    await userEvent.click(alt);
    expect(local(router)).toBe("/exercicio/elevacao-chao");
  });

  it("as alternativas quebram por item (flex-wrap): o '·' vai junto do item seguinte, nunca pendurado no fim da linha", async () => {
    montar("/lista/corpo/etapa-um/treino/segunda");
    const itens = within(await screen.findByRole("list", { name: "Exercícios" })).getAllByRole("listitem");
    const alternativas = itens[1].querySelector<HTMLElement>("[data-alternativas]")!;
    expect(alternativas).toHaveClass("flex", "flex-wrap");
    const pedacos = Array.from(alternativas.children).map((e) => e.textContent?.replace(/\s+/g, " ").trim());
    expect(pedacos).toEqual(["ou Elevação de quadril com barra", "· Elevação de quadril no chão"]);
    for (const pedaco of Array.from(alternativas.children)) expect(pedaco.textContent).not.toMatch(/·\s*$/);
    for (const link of within(alternativas).getAllByRole("link")) {
      expect(link).toHaveClass("relative", "before:absolute", "before:min-h-toque");
      expect(link).not.toHaveClass("min-h-toque");
    }
  });
});

describe("camadas: comida em gramas", () => {
  it("receita mostra 'Rende 2 porções', a porção no peso de pesar (pronto quando muda no preparo) e a panela crua, kcal e proteína por porção, passos numerados", async () => {
    montar("/lista/cozinha/etapa-um/receitas/sopa-lentilha");
    expect(await titulo("Sopa de lentilha")).toBeInTheDocument();
    expect(screen.getByText("Rende 2 porções")).toBeInTheDocument();
    expect(screen.getByText("330 kcal · 21 g de proteína por porção")).toBeInTheDocument();
    // Lentilha muda no preparo (fator 2,5): a porção vem pronta, e a panela diz "cru". Aveia não muda.
    // Task 26: o mesmo par de rótulos em toda tela de comida ("no prato" = uma porção pronta; "na panela" = o cru).
    expect(screen.getByText("Lentilha").closest("li")).toHaveTextContent("200 g cozida no prato · 160 g cru na panela");
    expect(screen.getByText("Aveia em flocos").closest("li")).toHaveTextContent("20 g no prato · 40 g na panela");
    const passos = screen.getByRole("list", { name: "Modo de fazer" });
    expect(passos.tagName).toBe("OL");
    expect(within(passos).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Cozinhe a lentilha.", "Engrosse com a aveia."]);
    expect(screen.queryByRole("spinbutton")).toBeNull(); // nada de seletor de multiplicar
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).parentElement!.querySelectorAll("button")).toHaveLength(0);
  });

  it("cardápio do dia mostra cada refeição com as gramas da porção daquele dia", async () => {
    montar("/lista/cozinha/etapa-um/cardapio/segunda");
    const almoco = await screen.findByRole("region", { name: "Almoço" });
    expect(almoco).toHaveTextContent("Sopa de lentilha");
    expect(almoco).toHaveTextContent("1 porção");
    // O cardápio do dia mostra o que vai pra balança: a lentilha pronta.
    expect(within(almoco).getByText("Lentilha").closest("li")).toHaveTextContent("200 g cozida no prato");
    expect(within(almoco).getByText("Aveia em flocos").closest("li")).toHaveTextContent("20 g no prato");
    expect(within(almoco).getByRole("link", { name: "Sopa de lentilha" })).toHaveAttribute("href", "/lista/cozinha/etapa-um/receitas/sopa-lentilha");
    expect(screen.getByRole("region", { name: "Jantar" })).toBeInTheDocument();
    expect(screen.queryByText(/Fim de semana/)).toBeNull();
  });

  it("sábado com a troca pra B: a variante e o rodízio com 2 porções, já em gramas do dia", async () => {
    await gravarEstado("fimDeSemana:troca:2026-W51", "B");
    montar("/lista/cozinha/etapa-um/cardapio/sabado");
    expect(await screen.findByText("Fim de semana B")).toBeInTheDocument();
    const jantar = screen.getByRole("region", { name: "Jantar" });
    expect(jantar).toHaveTextContent("Panqueca de aveia");
    expect(jantar).toHaveTextContent("2 porções");
    expect(within(jantar).getByText("Aveia em flocos").closest("li")).toHaveTextContent("120 g");
  });

  it("sábado sem troca: semana A", async () => {
    montar("/lista/cozinha/etapa-um/cardapio/sabado");
    expect(await screen.findByText("Fim de semana A")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Jantar" })).toHaveTextContent("Sopa de lentilha");
  });

  it("produto mostra onde comprar, preço de referência com unidade e quanto dura", async () => {
    montar("/lista/cuidados/etapa-um/produtos/locao");
    expect(await titulo("Loção")).toBeInTheDocument();
    const ficha = screen.getByRole("list", { name: "Sobre o produto" });
    expect(ficha).toHaveTextContent("Onde comprarFarmácia");
    expect(ficha).toHaveTextContent("Preço de referênciaR$ 20,00 por frasco");
    expect(ficha).toHaveTextContent("Quanto dura1 frasco dura 30 dias");
    expect(screen.queryByRole("list", { name: "Usado em" })).toBeNull();
  });

  it("produto de comida diz que entra pelo cardápio e lista as receitas que o usam, com as gramas", async () => {
    const router = montar("/lista/cozinha/etapa-um/produtos/aveia");
    const ficha = await screen.findByRole("list", { name: "Sobre o produto" });
    expect(ficha).toHaveTextContent("Onde comprarMercado");
    expect(ficha).toHaveTextContent("R$ 5,00 por pacote 250 g");
    expect(ficha).toHaveTextContent("Quanto duraEntra na compra da semana pelo cardápio");
    const usado = screen.getByRole("list", { name: "Usado em" });
    const links = within(usado).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Panqueca de aveia60 g na panela›", "Sopa de lentilha40 g na panela›"]);
    await userEvent.click(links[1]);
    expect(local(router)).toBe("/lista/cozinha/etapa-um/receitas/sopa-lentilha");
    // A receita é da camada de receitas: o voltar dela sobe pra Receitas, não pro produto.
    expect(await screen.findByRole("link", { name: "‹ Receitas" })).toBeInTheDocument();
  });

  it("produto de compra única diz isso", async () => {
    montar("/lista/cuidados/etapa-um/produtos/dado");
    expect(await screen.findByRole("list", { name: "Sobre o produto" })).toHaveTextContent("Quanto duraCompra uma vez só");
  });
});

describe("camadas: mural e discrição", () => {
  it("a camada do mural mostra o <Mural>: pinos em colunas e o 'Adicionar do celular'", async () => {
    montar("/lista/cuidados/etapa-um/mural/mural-ideias");
    const pinos = await screen.findByRole("list", { name: "Pinos" });
    expect(pinos).toHaveClass("columns-2");
    expect(screen.getByRole("button", { name: "Adicionar do celular" })).toBeInTheDocument();
    const itens = within(pinos).getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    expect(itens[0]).toHaveTextContent("Uma cor");
    expect(itens[0]).toHaveTextContent("Uma nota curta.");
    expect(within(itens[1]).getByRole("link", { name: /Uma lembrança/ })).toHaveAttribute("href", "https://exemplo.com");
  });

  it("nenhum texto visível das camadas casa com a lista de discrição", async () => {
    for (const caminho of ["/lista/cuidados", "/lista/cozinha/etapa-um", "/lista/cozinha/etapa-um/receitas", "/lista/cuidados/etapa-um/produtos"]) {
      const { unmount } = render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
      await screen.findByRole("link", { name: /^‹/ });
      expect(textosParaDiscricao().some((t) => expoe(t)), caminho).toBe(false);
      unmount();
    }
  });
});
