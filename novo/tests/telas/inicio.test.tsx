import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { desmarcar, marcar } from "@/dados/marcacoes";
import { adiar } from "@/medir/situacao";
import { PERFIL } from "@perfil";
import { itensDoDia } from "@/rotina/do-dia";

const QUARTA = new Date(2026, 11, 16, 10, 0, 0);
const SEXTA = new Date(2026, 11, 18, 10, 0, 0);
const SABADO = new Date(2026, 11, 19, 10, 0, 0);

const [FASE_UM, FASE_DOIS] = PERFIL.catalogo.fases;
const [CEDO, , TARDE, NOITE] = PERFIL.periodos.ids;
const ROTULO = PERFIL.periodos.rotulos.util[CEDO]; // o primeiro período do dia útil
const doDia = (d: Date) => itensDoDia(CATALOGO, FASE_UM.id, d);
const ANTES = doDia(QUARTA)[CEDO];
const NOME_MARCADO = "Chá da manhã"; // item do primeiro período, todo dia
const ID_MARCADO = "manha";
const ABERTO = { id: "respirar", nome: "Respirar fundo" }; // item do primeiro período, sem treino

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA);
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

const statusFechado = () => screen.queryAllByRole("status").filter((s) => /fechado/.test(s.textContent ?? ""));

describe("medição adiada", () => {
  const QUARTA_DE_MEDIR = new Date(2026, 11, 23, 10, 0, 0);
  it("enquanto vale o adiamento, uma linha discreta no topo com 'Medir hoje', que leva a /medir", async () => {
    vi.setSystemTime(QUARTA_DE_MEDIR);
    await adiar("2026-12-23", "2026-12-23");
    const router = montar();
    expect(await screen.findByText("Medição adiada pra amanhã")).toBeVisible();
    const link = screen.getByRole("link", { name: "Medir hoje" });
    expect(link).toHaveClass("min-h-toque");
    await userEvent.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe("/medir"));
  });
  it("sem adiamento, nada de linha", async () => {
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    expect(screen.queryByText("Medição adiada pra amanhã")).toBeNull();
    expect(screen.queryByRole("link", { name: "Medir hoje" })).toBeNull();
  });
});

describe("Início real", () => {
  it("topo da partida", async () => {
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: FASE_UM.nome })).toBeInTheDocument();
    expect(await screen.findByText(`Meta: volta da cintura até 85 cm · hoje ${PERFIL.partida.medidas["volta-cintura"]} cm`)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progresso da fase" })).toHaveAttribute("aria-valuenow", "0");
  });

  it("data antes de faseDesde mostra semana 1", async () => {
    await gravarEstado("faseDesde", "2026-12-30");
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
  });

  it("a semana conta a partir de faseDesde", async () => {
    await gravarEstado("faseDesde", "2026-12-02"); // 14 dias antes
    montar();
    expect(await screen.findByText("Fase 1 · semana 3")).toBeInTheDocument();
  });

  it("faseAtual vem do banco; id que não existe cai na primeira fase", async () => {
    await gravarEstado("faseAtual", FASE_DOIS.id);
    montar();
    expect(await screen.findByRole("heading", { name: FASE_DOIS.nome })).toBeInTheDocument();
    expect(screen.getByText(/^Fase 2 · semana/)).toBeInTheDocument();
    cleanup();

    await gravarEstado("faseAtual", "nao-existe");
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: FASE_UM.nome })).toBeInTheDocument();
  });

  it("um chip por atributo da primeira fase, na ordem, com ícone", async () => {
    const atributos = FASE_UM.atributos.map((id) => PERFIL.catalogo.atributos.find((a) => a.id === id)!);
    montar();
    expect(await screen.findByRole("button", { name: `${atributos[0].nome}, nível 1` })).toBeInTheDocument();
    const chips = screen.getAllByTestId("chip-atributo");
    expect(chips).toHaveLength(atributos.length);
    expect(chips.map((c) => within(c).getByRole("button").getAttribute("aria-label"))).toEqual(atributos.map((a) => `${a.nome}, nível 1`));
    for (const c of chips) expect(c.querySelector("svg")).not.toBeNull();
  });

  it("quarta mostra os 4 cards de dia útil com 'x de y'", async () => {
    montar();
    const d = doDia(QUARTA);
    const esperado: [string, number][] = PERFIL.periodos.ids.map((p) => [PERFIL.periodos.rotulos.util[p], d[p].length]);
    for (const [nome, total] of esperado) {
      expect(total).toBeGreaterThan(0);
      const card = await screen.findByRole("region", { name: nome });
      expect(within(card).getByText(`0 de ${total}`)).toBeInTheDocument();
    }
    expect(screen.getAllByRole("region")).toHaveLength(4);
    expect(screen.queryByText("Livre hoje")).toBeNull();
  });

  it("marcar persiste: desmontar e montar de novo mantém o item marcado", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await userEvent.click(within(card).getByRole("checkbox", { name: NOME_MARCADO }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ID_MARCADO}@2026-12-16`)).toBeTruthy());
    cleanup();

    montar();
    const de_novo = await screen.findByRole("region", { name: ROTULO });
    expect(await within(de_novo).findByRole("checkbox", { name: NOME_MARCADO, checked: true })).toBeInTheDocument();
    expect(within(de_novo).getByText(`1 de ${ANTES.length}`)).toBeInTheDocument();
  });

  it("marcar o último item do período mostra a comemoração; abrir o app com o período já completo não mostra", async () => {
    for (const i of ANTES) await marcar(i.id, "2026-12-16");
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    expect(await within(card).findByText("feito")).toBeInTheDocument();
    expect(statusFechado()).toHaveLength(0);

    const ultimo = ANTES[ANTES.length - 1];
    await userEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(await within(card).findByRole("checkbox", { name: ultimo.nome, checked: false })).toBeInTheDocument();
    expect(statusFechado()).toHaveLength(0);

    await new Promise((r) => setTimeout(r, 350)); // passa a trava de toque duplo do check
    await userEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(await screen.findByText(`${ROTULO} fechado`)).toBeInTheDocument();
  });

  it("marcar um item que não fecha o período não comemora", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await userEvent.click(within(card).getByRole("checkbox", { name: ANTES[0].nome }));
    expect(await within(card).findByText(`1 de ${ANTES.length}`)).toBeInTheDocument();
    expect(statusFechado()).toHaveLength(0);
  });

  it("marcar o último item mostra o toast E a comemoração, e o 'Desfazer' continua clicável", async () => {
    const [ultimo, ...resto] = [...ANTES].reverse();
    for (const i of resto) await marcar(i.id, "2026-12-16");
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await within(card).findByText(`${resto.length} de ${ANTES.length}`);

    await userEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(await screen.findByText(`${ROTULO} fechado`)).toBeInTheDocument();
    expect(screen.getByText(`${ultimo.nome}: feito`)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ultimo.id}@2026-12-16`)).toBeUndefined());
    expect(await within(card).findByRole("checkbox", { name: ultimo.nome, checked: false })).toBeInTheDocument();
    // Desfez o que fechou o período: a comemoração sai junto.
    await waitFor(() => expect(screen.queryByText(`${ROTULO} fechado`)).toBeNull());
  });

  it("Desfazer do toast desmarca no banco", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await userEvent.click(within(card).getByRole("checkbox", { name: NOME_MARCADO }));
    expect(screen.getByText(`${NOME_MARCADO}: feito`)).toBeInTheDocument();
    await waitFor(async () => expect(await db.marcacoes.get(`${ID_MARCADO}@2026-12-16`)).toBeTruthy());

    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ID_MARCADO}@2026-12-16`)).toBeUndefined());
    expect(await within(card).findByText(`0 de ${ANTES.length}`)).toBeInTheDocument();
  });

  it("desmarcar não abre toast", async () => {
    await marcar(ID_MARCADO, "2026-12-16");
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await userEvent.click(await within(card).findByRole("checkbox", { name: NOME_MARCADO, checked: true }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ID_MARCADO}@2026-12-16`)).toBeUndefined());
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("sexta 18/12 mostra 'Noite livre' e não mostra o item da véspera", async () => {
    vi.setSystemTime(SEXTA);
    montar();
    const card = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    expect(within(card).getByText("Noite livre")).toBeInTheDocument();
    expect(screen.queryByText("Apagar a luz")).toBeNull();
  });

  it("quarta não mostra 'Noite livre'", async () => {
    montar();
    await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    expect(screen.queryByText("Noite livre")).toBeNull();
  });

  it("sábado 19/12 começa em A com 'Mesa de jogo'; tocar em 'Fim de semana B' troca pra 'Preparar o jantar' e a escolha persiste", async () => {
    vi.setSystemTime(SABADO);
    montar();
    expect(await screen.findByText("Mesa de jogo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fim de semana A" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Fim de semana B" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("Preparar o jantar")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    expect(await screen.findByText("Preparar o jantar")).toBeInTheDocument();
    expect(screen.queryByText("Mesa de jogo")).toBeNull();
    expect(screen.getByRole("button", { name: "Fim de semana B" })).toHaveAttribute("aria-pressed", "true");
    cleanup();

    montar();
    expect(await screen.findByText("Preparar o jantar")).toBeInTheDocument();
    expect(screen.queryByText("Mesa de jogo")).toBeNull();
  });

  it("se a troca de fim de semana não grava, avisa e fica no A", async () => {
    vi.setSystemTime(SABADO);
    montar();
    expect(await screen.findByText("Mesa de jogo")).toBeInTheDocument();
    const put = vi.spyOn(db.estado, "put").mockRejectedValueOnce(new Error("disco cheio"));
    fireEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fim de semana A" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Mesa de jogo")).toBeInTheDocument();
    put.mockRestore();
  });

  it("sábado usa os rótulos de fim de semana nos cards", async () => {
    vi.setSystemTime(SABADO);
    const fds = PERFIL.periodos.rotulos.fimDeSemana;
    montar();
    expect(await screen.findByRole("region", { name: fds[CEDO] })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: fds[TARDE] })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: ROTULO })).toBeNull();
  });

  it("dia útil não mostra o seletor de fim de semana", async () => {
    montar();
    await screen.findByRole("region", { name: ROTULO });
    expect(screen.queryByRole("button", { name: "Fim de semana A" })).toBeNull();
  });

  it("item aberto: 'Marcar como feito' grava no banco, vira 'Desfazer' sem toast, e a lista do Início mostra marcado", async () => {
    const router = montar(`/item/${ABERTO.id}`);
    expect(await screen.findByRole("button", { name: new RegExp(ROTULO) })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: `Marcar como feito: ${ABERTO.nome}`, pressed: false }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ABERTO.id}@2026-12-16`)).toBeTruthy());
    expect(await screen.findByRole("button", { name: `Marcar como feito: ${ABERTO.nome}`, pressed: true })).toHaveTextContent("Desfazer");
    expect(screen.queryByText(`${ABERTO.nome}: feito`)).toBeNull();

    await router.navigate("/");
    const card = await screen.findByRole("region", { name: ROTULO });
    expect(await within(card).findByRole("checkbox", { name: ABERTO.nome, checked: true })).toBeInTheDocument();
  });
});

/** Vigia o DOM e devolve se `teste` já foi verdade em algum commit desde agora. */
function vigiar(teste: () => boolean) {
  let viu = teste();
  const obs = new MutationObserver(() => {
    if (teste()) viu = true;
  });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  return {
    get viu() {
      if (teste()) viu = true;
      return viu;
    },
    parar: () => obs.disconnect(),
  };
}

const cafeMarcado = () => document.querySelector(`[role=checkbox][aria-label="${NOME_MARCADO}"][aria-checked="true"]`) !== null;

describe("Início real — carga, toque otimista, virada do dia e falha", () => {
  it("com a segunda fase no banco, a primeira nunca aparece durante a carga", async () => {
    await gravarEstado("faseAtual", FASE_DOIS.id);
    const primeira = vigiar(() => (document.body.textContent ?? "").includes(FASE_UM.nome));
    montar();
    expect(primeira.viu).toBe(false);
    expect(await screen.findByRole("heading", { name: FASE_DOIS.nome })).toBeInTheDocument();
    await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    expect(primeira.viu).toBe(false);
    primeira.parar();
  });

  it("o toque acende o check, o 'x de y' e a pílula no mesmo frame, antes do banco responder", async () => {
    const [ultimo, ...resto] = [...ANTES].reverse();
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    fireEvent.click(within(card).getByRole("checkbox", { name: resto[0].nome }));
    expect(within(card).getByRole("checkbox", { name: resto[0].nome })).toHaveAttribute("aria-checked", "true");
    expect(within(card).getByText(`1 de ${ANTES.length}`)).toBeInTheDocument();

    for (const i of resto.slice(1)) fireEvent.click(within(card).getByRole("checkbox", { name: i.nome }));
    fireEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(within(card).getByText("feito")).toBeInTheDocument();
    await waitFor(async () => expect(await db.marcacoes.where("data").equals("2026-12-16").count()).toBe(ANTES.length));
  });

  it("toques rápidos em itens diferentes (antes de o banco responder) fecham o período e comemoram", async () => {
    const [ultimo, penultimo, ...resto] = [...ANTES].reverse();
    for (const i of resto) await marcar(i.id, "2026-12-16");
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await within(card).findByText(`${resto.length} de ${ANTES.length}`);
    fireEvent.click(within(card).getByRole("checkbox", { name: penultimo.nome }));
    fireEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(screen.getByText(`${ROTULO} fechado`)).toBeInTheDocument();
  });

  it("depois que o banco confirma, o toque sai da frente: mudança feita direto no banco aparece", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    fireEvent.click(within(card).getByRole("checkbox", { name: NOME_MARCADO }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ID_MARCADO}@2026-12-16`)).toBeTruthy());
    await act(async () => {
      await desmarcar(ID_MARCADO, "2026-12-16");
    });
    expect(await within(card).findByRole("checkbox", { name: NOME_MARCADO, checked: false })).toBeInTheDocument();
  });

  it("virada da meia-noite: o marcado de ontem não aparece marcado hoje em nenhum momento", async () => {
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59, 0));
    await marcar(ID_MARCADO, "2026-12-16");
    montar();
    expect(await screen.findByRole("checkbox", { name: NOME_MARCADO, checked: true })).toBeInTheDocument();

    vi.setSystemTime(new Date(2026, 11, 17, 0, 5, 0));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    const marcadoHoje = vigiar(cafeMarcado);
    expect(marcadoHoje.viu).toBe(false);
    expect(await screen.findByRole("checkbox", { name: NOME_MARCADO, checked: false })).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(marcadoHoje.viu).toBe(false);
    marcadoHoje.parar();
  });

  it("se a gravação falha, o check volta, o aviso honesto troca o 'feito' e não comemora", async () => {
    const [ultimo, ...resto] = [...ANTES].reverse();
    for (const i of resto) await marcar(i.id, "2026-12-16");
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    await within(card).findByText(`${resto.length} de ${ANTES.length}`);

    const put = vi.spyOn(db.marcacoes, "put").mockRejectedValueOnce(new Error("disco cheio"));
    fireEvent.click(within(card).getByRole("checkbox", { name: ultimo.nome }));
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
    expect(within(card).getByRole("checkbox", { name: ultimo.nome })).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByText(`${ultimo.nome}: feito`)).toBeNull();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    await waitFor(() => expect(screen.queryByText(`${ROTULO} fechado`)).toBeNull());
    expect(await db.marcacoes.get(`${ultimo.id}@2026-12-16`)).toBeUndefined();
    put.mockRestore();
  });

  it("no item aberto, fechar o último item do período comemora; desfazer ali tira a comemoração", async () => {
    const protetor = ANTES.find((i) => i.id === ABERTO.id)!;
    for (const i of ANTES) if (i.id !== protetor.id) await marcar(i.id, "2026-12-16");
    montar(`/item/${ABERTO.id}`);
    await userEvent.click(await screen.findByRole("button", { name: `Marcar como feito: ${ABERTO.nome}`, pressed: false }));
    expect(await screen.findByText(`${ROTULO} fechado`)).toBeInTheDocument();
    expect(screen.queryByText(`${ABERTO.nome}: feito`)).toBeNull();

    await new Promise((r) => setTimeout(r, 350)); // passa a trava de toque duplo do check
    await userEvent.click(screen.getByRole("button", { name: `Marcar como feito: ${ABERTO.nome}`, pressed: true }));
    await waitFor(() => expect(screen.queryByText(`${ROTULO} fechado`)).toBeNull());
    await waitFor(async () => expect(await db.marcacoes.get(`${ABERTO.id}@2026-12-16`)).toBeUndefined());
  });

  it("no item aberto, marcar sem fechar o período não comemora", async () => {
    montar(`/item/${ABERTO.id}`);
    await userEvent.click(await screen.findByRole("button", { name: `Marcar como feito: ${ABERTO.nome}`, pressed: false }));
    await waitFor(async () => expect(await db.marcacoes.get(`${ABERTO.id}@2026-12-16`)).toBeTruthy());
    expect(screen.queryByText(`${ROTULO} fechado`)).toBeNull();
  });
});
