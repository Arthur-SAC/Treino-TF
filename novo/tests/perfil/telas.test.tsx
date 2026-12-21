// As telas dela, fixadas antes de os testes de tela do motor irem pro perfil de exemplo (T7–T9):
// rótulos dos períodos (P1), "Você chegou lá" (P7) e a passada de discrição com o filtro dela (P8).
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Parcial: /ajustes lê a preferência de som de verdade.
vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { EXPOE, expoe, METAS_FASE, PARTIDA, PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarFoto } from "@/dados/fotos";
import { gravarEstado, lerEstado } from "@/dados/estado";
import type { ContextoAvaliacao } from "@/rotina/niveis";
import { itensDoDia } from "@/rotina/do-dia";
import { useConquistas } from "@/rotina/useConquistas";
import { ICONES } from "@/ui/icones";
import { semPontoFinal } from "@/ui/texto";
import { textosParaDiscricao } from "../ui/ajuda";

const SEGUNDA = new Date(2026, 11, 21, 9, 0, 0);
const SABADO = new Date(2026, 11, 19, 9, 0, 0);
const v = (x: number) => String(x).replace(".", ",");

const ROTULOS_UTIL = ["Antes do trabalho", "No trabalho", "Depois do trabalho", "Antes de dormir"];
const ROTULOS_FIM_DE_SEMANA: Record<string, string> = {
  "antes-trabalho": "Manhã",
  "no-trabalho": "Meio do dia",
  "depois-trabalho": "Tarde",
  "antes-dormir": "Antes de dormir",
};

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([
    db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.sessoes.clear(), db.series.clear(), db.fotos.clear(),
    db.comprados.clear(), db.imagensMural.clear(),
  ]);
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x"); // o Blob do banco falso não serve
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  cleanup(); // antes de restaurar os mocks do createObjectURL
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return { router, ...render(<RouterProvider router={router} />) };
}

describe("Início dela", () => {
  it("segunda sem registro: Fundação, a meta da cintura e todo item do dia", async () => {
    montar();
    expect(await screen.findByRole("heading", { name: "Fundação" })).toBeInTheDocument();
    expect(
      await screen.findByText(`Meta: cintura fina até ${v(METAS_FASE.fundacao.cinturaFinaMax)} cm · hoje ${v(PARTIDA.medidas.cinturaFina)} cm`),
    ).toBeInTheDocument();
    await screen.findByRole("region", { name: "Antes de dormir" });
    const doDia = Object.values(itensDoDia(PERFIL.catalogo, "fundacao", SEGUNDA)).flat();
    expect(doDia.length).toBeGreaterThan(0);
    for (const i of doDia) expect(screen.getAllByText(i.nome).length, i.id).toBeGreaterThan(0);
  });

  it("rótulos dos períodos no dia útil (P1)", async () => {
    montar();
    for (const r of ROTULOS_UTIL) expect(await screen.findByRole("region", { name: r })).toBeInTheDocument();
    expect(screen.getAllByRole("region")).toHaveLength(4);
  });

  it("rótulos dos períodos no fim de semana (P1)", async () => {
    vi.setSystemTime(SABADO);
    montar();
    const doDia = itensDoDia(PERFIL.catalogo, "fundacao", SABADO);
    const comItem = Object.entries(doDia).filter(([, itens]) => itens.length > 0).map(([p]) => ROTULOS_FIM_DE_SEMANA[p]);
    expect(comItem).toEqual(expect.arrayContaining(["Manhã", "Tarde"]));
    for (const r of comItem) expect(await screen.findByRole("region", { name: r })).toBeInTheDocument();
    for (const r of ["Antes do trabalho", "No trabalho", "Depois do trabalho"]) expect(screen.queryByRole("region", { name: r })).toBeNull();
  });

  it("com faseAtual = construcao gravado, abre na Construção", async () => {
    await gravarEstado("faseAtual", "construcao");
    montar();
    expect(await screen.findByRole("heading", { name: "Construção" })).toBeInTheDocument();
  });
});

describe("sessão dela", () => {
  it("/treino/inferior-a: 6 blocos com as preferidas na ordem e a Academia 1 pressionada", async () => {
    montar("/treino/inferior-a");
    await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ })).toHaveLength(6));
    const treino = PERFIL.catalogo.treinos.find((t) => t.id === "inferior-a")!;
    const nome = (id: string) => PERFIL.catalogo.exercicios.find((e) => e.id === id)!.nome;
    const blocos = screen.getAllByTestId(/^bloco-/);
    expect(blocos).toHaveLength(6);
    expect(blocos.map((b) => within(b).getByRole("heading", { level: 2 }).textContent)).toEqual(treino.exercicios.map((p) => nome(p.exercicio)));
    expect(screen.getByRole("button", { name: "Academia 1" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("comemoração grande dela", () => {
  it("Preparação cumprida: 'Você chegou lá' (P7)", async () => {
    const ctx: ContextoAvaliacao = {
      hoje: "2026-12-21",
      medidas: { ...PARTIDA.medidas },
      cargas: {},
      treinosPorSemana: {},
      diasFeitos: {},
      declaracoes: { "saida-f3-familia": "2026-12-10", "saida-f3-exames": "2026-12-10", "saida-f3-data": "2026-12-10" },
    };
    const { result } = renderHook(() => useConquistas(PERFIL.catalogo, "preparacao", ctx));
    await waitFor(() => expect(result.current.mostrar?.tipo).toBe("grande"));
    expect(result.current.mostrar).toEqual({ tipo: "grande", texto: "Você chegou lá", subtexto: "Todos os critérios da Preparação cumpridos." });
  });
});

// Conteúdo dela que os testes de tela do motor (tests/telas, perfil de exemplo) não vêem mais: nomes de atributo,
// critérios, itens, textos de fase. Move, não apaga: cada bloco abaixo vinha de um teste do motor.
const SEXTA = new Date(2026, 11, 18, 10, 0, 0);
const SABADO_A = new Date(2026, 11, 19, 10, 0, 0);
const abrirFase = async (nome: string) => {
  await userEvent.click(await screen.findByRole("button", { name: `Abrir a fase ${nome}` }));
  return screen.findByRole("dialog", { name: nome });
};

describe("Início dela: conteúdo", () => {
  it("20 chips na Fundação, o primeiro é 'Cintura, nível 1', todos com ícone", async () => {
    montar();
    expect(await screen.findByRole("button", { name: "Cintura, nível 1" })).toBeInTheDocument();
    const chips = screen.getAllByTestId("chip-atributo");
    expect(chips).toHaveLength(20); // sem peito e dança (a voz entra já na Fundação, 2026-12-21); da dança, só o item opcional (OBJETIVO §5)
    expect(within(chips[0]).getByRole("button")).toHaveAccessibleName("Cintura, nível 1");
    for (const c of chips) expect(c.querySelector("svg")).not.toBeNull();
  });

  it("marcar o Café da manhã grava com o id dela e o toast leva o nome; abrir /item/cafe marca igual", async () => {
    montar();
    const card = await screen.findByRole("region", { name: "Antes do trabalho" });
    await userEvent.click(within(card).getByRole("checkbox", { name: "Café da manhã" }));
    expect(screen.getByText("Café da manhã: feito")).toBeInTheDocument();
    await waitFor(async () => expect(await db.marcacoes.get("cafe@2026-12-21")).toBeTruthy());
    cleanup();

    montar("/item/cafe");
    expect(await screen.findByRole("button", { name: "Marcar como feito: Café da manhã", pressed: true })).toHaveTextContent("Desfazer");
  });

  it("/item/protetor: marca sem toast e o Início mostra o item marcado no período", async () => {
    montar("/item/protetor");
    await userEvent.click(await screen.findByRole("button", { name: "Marcar como feito: Protetor solar", pressed: false }));
    await waitFor(async () => expect(await db.marcacoes.get("protetor@2026-12-21")).toBeTruthy());
    expect(screen.queryByText("Protetor solar: feito")).toBeNull();
    cleanup();
    montar();
    const card = await screen.findByRole("region", { name: "Antes do trabalho" });
    expect(await within(card).findByRole("checkbox", { name: "Protetor solar", checked: true })).toBeInTheDocument();
  });

  it("sexta mostra 'Noite livre' e não mostra 'Luz apagada'; segunda não mostra 'Noite livre'", async () => {
    vi.setSystemTime(SEXTA);
    montar();
    const card = await screen.findByRole("region", { name: "Antes de dormir" });
    expect(within(card).getByText("Noite livre")).toBeInTheDocument();
    expect(screen.queryByText("Luz apagada")).toBeNull();
    cleanup();
    vi.setSystemTime(SEGUNDA);
    montar();
    await screen.findByRole("region", { name: "Antes de dormir" });
    expect(screen.queryByText("Noite livre")).toBeNull();
  });

  it("sábado começa no fim de semana A com 'Mesa de RPG'; o B troca pra 'Cozinhar a dois' e a escolha persiste", async () => {
    vi.setSystemTime(SABADO_A);
    montar();
    expect(await screen.findByText("Mesa de RPG")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fim de semana A" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Cozinhar a dois")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    expect(await screen.findByText("Cozinhar a dois")).toBeInTheDocument();
    expect(screen.queryByText("Mesa de RPG")).toBeNull();
    cleanup();
    montar();
    expect(await screen.findByText("Cozinhar a dois")).toBeInTheDocument();
  });

  it("'Mobilidade de quadril' abre com a instrução dela e os 4 cronômetros dos passos com espera", async () => {
    montar("/item/mobilidade-quadril");
    expect(await screen.findByRole("heading", { level: 1, name: "Mobilidade de quadril" })).toBeInTheDocument();
    expect(screen.getByText(/^Abrir o quadril: a parte de dentro da coxa/)).toBeInTheDocument();
    const instrucao = PERFIL.catalogo.instrucoes[PERFIL.catalogo.itens.find((i) => i.id === "mobilidade-quadril")!.instrucao];
    expect(within(screen.getByRole("list", { name: "Resumo" })).getAllByRole("listitem")[0].textContent).toBe(semPontoFinal(instrucao.quanto));
    expect(screen.getAllByRole("button", { name: "Iniciar cronômetro de 1:00" })).toHaveLength(4);
  });
});

describe("folhas dela: atributos e fases", () => {
  it("Cintura: 'Nível 1 de 5', critério do Nv 2 'Cintura fina até 96 cm' calculado, sem botão", async () => {
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Cintura, nível 1" }));
    const f = await screen.findByRole("dialog", { name: "Cintura" });
    expect(within(f).getByText("Nível 1 de 5")).toBeInTheDocument();
    const linha = within(f).getByText("Cintura fina até 96 cm").closest("li") as HTMLElement;
    expect(within(linha).getByText("calculado pelo app")).toBeInTheDocument();
    expect(within(linha).queryByRole("button")).toBeNull();
  });

  it("Gingado: declarar 'Postura em pé e sentar com presença no dia a dia' deixa o Nv 2 pronto; aceitar sobe e comemora ao fechar a folha", async () => {
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Gingado, nível 1" }));
    const f = await screen.findByRole("dialog", { name: "Gingado" });
    await userEvent.click(within(f).getByRole("button", { name: "Já cumpri: Postura em pé e sentar com presença no dia a dia" }));
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    await waitFor(async () => expect(await db.declaracoes.get("gingado-n2")).toEqual({ criterioId: "gingado-n2", em: "2026-12-21" }));
    expect(await within(f).findByText("pronto pra aceitar")).toBeInTheDocument();
    expect(within(f).getByText("Nível 1 de 3")).toBeInTheDocument();
    await userEvent.click(within(f).getByRole("button", { name: "Aceitar o Nv 2" }));
    expect(await within(f).findByText("Nível 2 de 3")).toBeInTheDocument();
    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    expect(await screen.findByText("Gingado subiu pro Nv 2")).toBeInTheDocument();
    expect(await lerEstado("nivelAceito:gingado", null)).toBe(2);
  });

  it("folha da Fundação: os 3 critérios de saída, todos calculados, sem 'Avançar' nem 'Voltar'", async () => {
    montar();
    const f = await abrirFase("Fundação");
    for (const d of ["Cintura fina até 88 cm", "Peso até 87 kg", "8 semanas seguidas com 4 treinos"]) expect(within(f).getByText(d)).toBeInTheDocument();
    expect(within(f).getAllByText("calculado pelo app")).toHaveLength(3);
    expect(within(f).queryByRole("button", { name: /Já cumpri|Avançar|Voltar/ })).toBeNull();
  });

  it("Preparação: declarar o último critério mostra a grande 'Você chegou lá'; depois 'Avançar pra Adaptação' leva à Fase 4", async () => {
    await gravarEstado("faseAtual", "preparacao");
    await gravarEstado("faseDesde", "2026-12-14");
    await declarar("saida-f3-familia", "2026-12-10"); // lote 4: planejamento familiar na saída da Preparação
    await declarar("saida-f3-exames", "2026-12-10");
    montar();
    const f = await abrirFase("Preparação");
    await userEvent.click(within(f).getByRole("button", { name: "Já cumpri: Data de início marcada" }));
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    const g = await screen.findByRole("dialog", { name: "Você chegou lá" }, { timeout: 3000 });
    expect(within(g).getByText("Todos os critérios da Preparação cumpridos.")).toBeInTheDocument();
    expect(await lerEstado("comemorado:chegou-la", null)).not.toBeNull();
    await userEvent.click(within(g).getByRole("button", { name: "Continuar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Você chegou lá" })).toBeNull());

    await userEvent.click(await within(f).findByRole("button", { name: "Avançar pra Adaptação" }));
    expect(within(f).getByText("Avançar pra Adaptação? Os atributos e itens mudam.")).toBeInTheDocument();
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();
    expect(await lerEstado("faseAtual", null)).toBe("adaptacao");
  });

  it("Adaptação: 'Voltar pra Preparação' pede confirmação e volta pra Fase 3", async () => {
    await gravarEstado("faseAtual", "adaptacao");
    await gravarEstado("faseDesde", "2026-12-14");
    montar();
    expect(await screen.findByText("Fase 4 · semana 2")).toBeInTheDocument();
    const f = await abrirFase("Adaptação");
    await userEvent.click(within(f).getByRole("button", { name: "Voltar pra Preparação" }));
    expect(within(f).getByText("Voltar pra Preparação? Os atributos e itens mudam.")).toBeInTheDocument();
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    expect(await screen.findByText(/^Fase 3 · semana/)).toBeInTheDocument();
    expect(await lerEstado("faseAtual", null)).toBe("preparacao");
  });

  it("a média ao sair da Fundação: 'Fundação concluída' / 'Começa Construção'", async () => {
    const ctx: ContextoAvaliacao = { hoje: "2026-12-21", medidas: { ...PARTIDA.medidas }, cargas: {}, treinosPorSemana: {}, diasFeitos: {}, declaracoes: {} };
    const fase = (id: string) => PERFIL.catalogo.fases.find((f) => f.id === id)!;
    const { result } = renderHook(() => useConquistas(PERFIL.catalogo, "fundacao", ctx));
    act(() => result.current.comemorarFase(fase("fundacao"), fase("construcao")));
    await waitFor(() => expect(result.current.mostrar).toEqual({ tipo: "fase", texto: "Fundação concluída", subtexto: "Começa Construção" }));
  });
});

// P8: o que hoje casca, polimento-e1, sessao-polimento, conquistas e ui/icones conferem com o filtro dela.
describe("discrição com o filtro dela (P8)", () => {
  const CAMINHOS = [
    "/", "/item/mobilidade-quadril", "/item/cafe", "/lista", "/lista?q=gluteo",
    // E6 (Task 26): os blocos do item aberto e o guia com desenho, com o conteúdo dela.
    "/item/almoco", "/item/luz-apagada", "/item/como-sentar", "/item/voz-tom", "/guia/i-joelho-na-parede",
    // A Lista dela (F23): cada área, as camadas fundas e as três abas da Compras.
    ...PERFIL.catalogo.areas.map((a) => `/lista/${a.id}`),
    "/lista/comida/fundacao/cardapio/sabado", "/lista/comida/fundacao/receitas/pizza-frigideira",
    "/lista/pele/fundacao/produtos/protetor", "/lista/estilo/fundacao/mural/mural-cores",
    "/lista/compras?lugar=mercado", "/lista/compras?lugar=farmacia", "/lista/compras?lugar=online",
    "/progresso", "/progresso/medidas", "/progresso/fotos/2026-12-16", "/progresso/fotos/invalida", "/ajustes", "/item/nao-existe",
  ];

  async function pronto(caminho: string) {
    if (caminho === "/") {
      await screen.findByRole("region", { name: "Antes de dormir" });
      await screen.findAllByRole("button", { name: /, nível \d+$/ });
    } else if (caminho.startsWith("/item/") && caminho !== "/item/nao-existe") {
      await screen.findByRole("button", { name: /^Marcar como feito/ });
      // O bloco do alvo já no lugar (não a reserva): o texto dele também passa pela varredura.
      const bloco = { "/item/almoco": "Almoço de hoje", "/item/luz-apagada": "Hora de deitar", "/item/como-sentar": "Na pausa", "/item/voz-tom": "Medidor de tom" }[caminho];
      if (bloco) await screen.findByRole("region", { name: bloco });
    } else if (caminho.startsWith("/guia/")) {
      await screen.findByRole("heading", { level: 1 });
      await screen.findByRole("img", { name: /^Desenho: / });
    } else if (caminho === "/lista") {
      await within(await screen.findByRole("link", { name: /^Compras/ })).findByText(/^\d+ ite/); // a fase e a contagem já no lugar
    } else if (caminho.startsWith("/lista?q=")) {
      await within(await screen.findByRole("list", { name: "Resultados" })).findAllByRole("listitem");
    } else if (caminho.startsWith("/lista/compras")) {
      await screen.findByRole("region", { name: "Totais" }); // linhas, abas e verba já no lugar
      await screen.findAllByRole("checkbox");
    } else if (caminho.endsWith("/cardapio/sabado")) {
      await screen.findByText(/^Fim de semana [AB]$/);
    } else if (caminho.includes("/receitas/")) {
      await screen.findAllByText(/na panela/);
    } else if (caminho.includes("/produtos/")) {
      await screen.findByRole("list", { name: "Sobre o produto" });
    } else if (caminho.includes("/mural/")) {
      await screen.findByRole("list", { name: "Pinos" });
    } else if (caminho.startsWith("/lista/")) {
      // Task 26 (pronto apertado): com o conteúdo dela, toda área tem a lista dela com itens; "Nada aqui" seria defeito.
      const area = PERFIL.catalogo.areas.find((a) => caminho === `/lista/${a.id}`);
      if (area) await within(await screen.findByRole("list", { name: area.nome })).findAllByRole("listitem");
      else await screen.findByRole("link", { name: /^‹/ });
      expect(screen.queryByText(/^Nada aqui/)).toBeNull();
    } else if (caminho === "/progresso") {
      await screen.findByRole("img", { name: /^Peso/ }); // KPIs, gráfico e card já com o histórico
    } else if (caminho === "/progresso/medidas") {
      await within(await screen.findByRole("list", { name: "Medidas" })).findAllByRole("listitem");
    } else if (caminho === "/ajustes") {
      await within(await screen.findByRole("region", { name: "Dia de medir" })).findByText(/^Próxima: /);
      await within(await screen.findByRole("region", { name: "Academia" })).findByRole("button", { pressed: true });
      await screen.findByText(/^Último backup: /);
    } else if (caminho.startsWith("/progresso/fotos/")) {
      await screen.findByRole("button", { name: /Voltar/ });
      await screen.findByText(caminho.endsWith("invalida") ? "Sem fotos nesse dia." : "Primeira série. A comparação aparece na próxima.");
    } else {
      await screen.findByRole("navigation", { name: "Abas" }); // a trava responde antes da tela
    }
  }
  const conferir = (onde: string) => {
    for (const t of textosParaDiscricao()) expect(expoe(t), `${onde}: ${t}`).toBe(false);
  };

  it("a casca em cada rota de CAMINHOS (Início, item, Lista, camadas, Compras, Progresso, Ajustes), também com o toast aberto", async () => {
    await gravarFoto("2026-12-16", "frente", new Blob(["a"]));
    for (const caminho of CAMINHOS) {
      montar(caminho);
      await pronto(caminho);
      conferir(caminho);
      cleanup();
    }
    montar();
    await pronto("/");
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    conferir("toast");
  });

  it("a comparação de fotos de 13/01 com as da partida, nas 3 vistas", async () => {
    for (const d of ["2026-12-16", "2027-01-13"]) for (const v of ["frente", "lado", "tras"] as const) await gravarFoto(d, v, new Blob([d + v]));
    montar("/progresso/fotos/2027-01-13");
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    for (const aba of ["Frente", "Lado", "Costas"]) {
      fireEvent.click(screen.getByRole("tab", { name: aba }));
      await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
      conferir(`/progresso/fotos/2027-01-13 (${aba})`);
    }
  });

  it("/medir na abertura, com a medição pendente (as etapas estão em medir.test.tsx)", async () => {
    vi.setSystemTime(new Date(2026, 11, 23, 7, 0, 0));
    await db.medicoes.clear();
    montar("/medir");
    expect(await screen.findByText("Hoje é dia de medir")).toBeInTheDocument();
    conferir("/medir");
  });

  it("a sessão de cada treino dela, a /treino/inferior-a inclusa", async () => {
    const ids = PERFIL.catalogo.treinos.map((t) => t.id);
    expect(ids).toContain("inferior-a");
    for (const t of ids) {
      const r = montar(`/treino/${t}`);
      await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ }).length).toBeGreaterThan(0));
      conferir(`/treino/${t}`);
      r.unmount();
    }
  });

  it("os textos da grande e da média", async () => {
    const ctx: ContextoAvaliacao = {
      hoje: "2026-12-21",
      medidas: { ...PARTIDA.medidas },
      cargas: {},
      treinosPorSemana: {},
      diasFeitos: {},
      declaracoes: { "saida-f3-familia": "2026-12-10", "saida-f3-exames": "2026-12-10", "saida-f3-data": "2026-12-10" },
    };
    const fases = PERFIL.catalogo.fases;
    const { result } = renderHook(() => useConquistas(PERFIL.catalogo, "preparacao", ctx));
    await waitFor(() => expect(result.current.mostrar?.tipo).toBe("grande"));
    const textos = [result.current.mostrar!.texto, result.current.mostrar!.subtexto];
    act(() => result.current.visto());
    for (let i = 0; i + 1 < fases.length; i++) {
      const [saiu, entrou] = [fases[i], fases[i + 1]];
      act(() => result.current.comemorarFase(saiu, entrou));
      if (saiu.id === PERFIL.faseDaGrande) continue;
      await waitFor(() => expect(result.current.mostrar?.tipo).toBe("fase"));
      textos.push(result.current.mostrar!.texto, result.current.mostrar!.subtexto);
      act(() => result.current.visto());
    }
    expect(textos.length).toBeGreaterThan(4);
    for (const t of textos) expect(expoe(t), t).toBe(false);
  });

  it("ids e SVG de ICONES", () => {
    const parse = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
    for (const [id, svg] of Object.entries(ICONES)) {
      expect(EXPOE.test(id), id).toBe(false);
      expect(EXPOE.test(svg), id).toBe(false);
      expect(EXPOE.test(parse(svg).textContent ?? ""), id).toBe(false);
    }
  });
});
