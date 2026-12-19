import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
// Nenhum exercício real tem notaAcademia (B17): fixture com a nota só da Norte na elevação na máquina.
vi.mock("@/catalogo", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/catalogo")>();
  return {
    ...real,
    CATALOGO: {
      ...real.CATALOGO,
      exercicios: real.CATALOGO.exercicios.map((e) =>
        e.id === "elevacao-maquina" ? { ...e, notaAcademia: { norte: "pino 4, encosto na altura da cintura" } } : e,
      ),
    },
  };
});

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { lerAcademia, NOME_ACADEMIA, salvarAcademia, salvarVariante } from "@/dados/academia";
import { concluirSessao, criarSessao, gravarSerie } from "@/dados/sessoes";
import { marcar } from "@/dados/marcacoes";
import { dataDeISO } from "@/rotina/data";
import { itensDoDia } from "@/rotina/do-dia";
import { rotuloPeriodo } from "@/rotina/fim-de-semana";
import { tocarSom } from "@/ui/som";
import { AVISO_FALHA_AO_SALVAR } from "@/ui/texto";

const QUARTA_17H = new Date("2026-12-16T17:00:00");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA_17H);
  vi.mocked(tocarSom).mockClear();
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/treino/pernas-seg", entradas: string[] = [caminho]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  const r = render(<RouterProvider router={router} />);
  return { router, ...r };
}

/** Espera a sessão carregar (os 6 blocos de Pernas A na tela). */
async function carregada() {
  await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ })).toHaveLength(6));
}

const bloco = (prescricao: string) => screen.getByTestId(`bloco-${prescricao}`);
const linha = (prescricao: string, ordem: number) => screen.getByTestId(`linha-${prescricao}-${ordem}`);
const kg = (prescricao: string, ordem: number) => within(linha(prescricao, ordem)).getByLabelText(/^kg/);
const reps = (prescricao: string, ordem: number) => within(linha(prescricao, ordem)).getByLabelText(/^repetições/);
const check = (prescricao: string, ordem: number) => within(linha(prescricao, ordem)).getByRole("checkbox");
const ultimaDa = (prescricao: string, ordem: number) => within(linha(prescricao, ordem)).getByTestId("ultima-vez");
const nomeDoBloco = (prescricao: string) => within(bloco(prescricao)).getByRole("heading", { level: 2 }).textContent;

function digitar(el: HTMLElement, valor: string) {
  fireEvent.change(el, { target: { value: valor } });
}

/** Digita reps e marca a linha; espera a série feita no banco. */
async function fazer(prescricao: string, ordem: number, r = "10", k?: string) {
  if (k !== undefined) digitar(kg(prescricao, ordem), k);
  digitar(reps(prescricao, ordem), r);
  await waitFor(async () => expect((await db.series.toArray()).filter((s) => s.prescricao === prescricao && s.ordem === ordem && s.reps === Number(r)).length).toBe(1));
  fireEvent.click(check(prescricao, ordem));
  await waitFor(() => expect(check(prescricao, ordem)).toHaveAttribute("aria-checked", "true"));
}

/** O <Check> ignora um segundo toque em menos de 300 ms (relógio monotônico, real nos testes). */
const passarTrava = () => act(() => new Promise<void>((r) => setTimeout(r, 320)));

function barraDescanso(): HTMLElement | undefined {
  return screen.queryAllByRole("status").find((s) => /Descanso/.test(s.textContent ?? ""));
}

async function sessaoAnterior(exercicio: string, kgV: number, repsV: number, data = "2026-12-14", fim = 2000) {
  const s = await criarSessao("pernas-seg", data, "norte", fim - 1000);
  await gravarSerie(s, "elevacao-maquina", 0, exercicio, { kg: kgV, reps: repsV, feitoEm: fim - 500 });
  await concluirSessao(s, fim);
}

describe("sessão: abrir", () => {
  it("/treino/pernas-seg mostra o título 'Segunda · Pernas A (seg)' (dia sai de diaSemana, não de hoje) e 6 blocos com 'ⓘ como fazer'", async () => {
    montar();
    expect(await screen.findByRole("heading", { level: 1, name: "Segunda · Pernas A (seg)" })).toBeInTheDocument();
    await carregada();
    expect(screen.getByText("6 exercícios")).toBeInTheDocument();
    const item = CATALOGO.itens.find((i) => i.id === "treino-pernas-seg")!;
    expect(screen.getByText(CATALOGO.instrucoes[item.instrucao].praQueServe)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "ⓘ como fazer" })).toHaveLength(6);
  });

  it("abrir a tela não cria sessão nem marca o item", async () => {
    montar();
    await carregada();
    expect(await db.sessoes.count()).toBe(0);
    expect(await db.marcacoes.count()).toBe(0);
  });

  it("treino inexistente mostra 'Treino não encontrado'", async () => {
    montar("/treino/nao-existe");
    expect(await screen.findByText("Treino não encontrado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Início/ })).toBeInTheDocument();
  });

  it("B31: a aba Início fica ativa em /treino/*", async () => {
    montar("/treino/pernas-seg");
    await carregada();
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });

  it("B31: a aba Início fica ativa em /exercicio/*", async () => {
    montar("/exercicio/elevacao-barra");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });
});

describe("sessão: linhas", () => {
  it("kg com inputmode decimal, reps com inputmode numeric, ambos com 44 px e texto 16 px", async () => {
    montar();
    await carregada();
    const k = kg("elevacao-maquina", 0);
    const r = reps("elevacao-maquina", 0);
    expect(k).toHaveAttribute("inputmode", "decimal");
    expect(r).toHaveAttribute("inputmode", "numeric");
    expect(r).toHaveAttribute("pattern", "[0-9]*");
    for (const el of [k, r]) {
      expect(el).toHaveAttribute("enterkeyhint", "next");
      expect(el).toHaveClass("min-h-toque", "text-base");
    }
  });

  it("digitar '42,5' grava o rascunho; desmontar e montar de novo mostra '42,5'", async () => {
    const { unmount } = montar();
    await carregada();
    digitar(kg("elevacao-maquina", 1), "42,5");
    await waitFor(async () => expect((await db.series.toArray()).map((s) => s.kg)).toEqual([42.5]));
    unmount();
    montar();
    await carregada();
    expect(kg("elevacao-maquina", 1)).toHaveValue("42,5");
  });

  it("texto intermediário ('42,') fica no campo e não grava lixo", async () => {
    montar();
    await carregada();
    digitar(kg("elevacao-maquina", 0), "42,");
    expect(kg("elevacao-maquina", 0)).toHaveValue("42,");
    digitar(reps("elevacao-maquina", 0), "8");
    await waitFor(async () => expect((await db.series.toArray()).map((s) => [s.kg, s.reps])).toEqual([[null, 8]]));
    expect(kg("elevacao-maquina", 0)).toHaveValue("42,");
  });

  it("duas edições seguidas antes da sessão existir criam UMA sessão, com kg e reps na mesma linha", async () => {
    montar();
    await carregada();
    digitar(kg("elevacao-maquina", 0), "50");
    digitar(reps("elevacao-maquina", 0), "10");
    await waitFor(async () => expect((await db.series.toArray()).map((s) => [s.kg, s.reps])).toEqual([[50, 10]]));
    expect(await db.sessoes.count()).toBe(1);
    const s = (await db.sessoes.toArray())[0];
    expect(s.data).toBe("2026-12-16");
    expect(s.inicioEm).toBe(QUARTA_17H.getTime());
  });

  it("check da série pinta a linha e mostra 'Descanso 1:30' (descansoS 90 da dobra)", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    expect(linha("dobra-sentada", 0)).toHaveClass("bg-concluido-fundo");
    await waitFor(() => expect(barraDescanso()).toHaveTextContent("Descanso 1:30"));
  });

  it("B19: a elevação descansa 2:00", async () => {
    montar();
    await carregada();
    await fazer("elevacao-maquina", 0);
    await waitFor(() => expect(barraDescanso()).toHaveTextContent("Descanso 2:00"));
  });

  it("tocar na linha fora do check não marca", async () => {
    montar();
    await carregada();
    digitar(reps("dobra-sentada", 0), "10");
    await waitFor(async () => expect(await db.series.count()).toBe(1));
    fireEvent.click(linha("dobra-sentada", 0));
    fireEvent.click(within(linha("dobra-sentada", 0)).getByText("1"));
    expect(check("dobra-sentada", 0)).toHaveAttribute("aria-checked", "false");
    expect((await db.series.toArray())[0].feitoEm).toBeUndefined();
    expect(barraDescanso()).toBeUndefined();
  });

  it("check com reps vazio usa a última vez", async () => {
    await sessaoAnterior("elevacao-maquina", 50, 10);
    montar();
    await carregada();
    await waitFor(() => expect(reps("elevacao-maquina", 0)).toHaveAttribute("placeholder", "10"));
    expect(kg("elevacao-maquina", 0)).toHaveAttribute("placeholder", "50");
    expect(ultimaDa("elevacao-maquina", 0)).toHaveTextContent("50 × 10");
    fireEvent.click(check("elevacao-maquina", 0));
    await waitFor(async () => {
      const nova = (await db.sessoes.toArray()).find((s) => s.fimEm === undefined)!;
      const s = (await db.series.where("sessaoId").equals(nova.id!).toArray())[0];
      expect([s.exercicio, s.kg, s.reps, s.feitoEm]).toEqual(["elevacao-maquina", 50, 10, QUARTA_17H.getTime()]);
    });
  });

  it("check sem última vez e sem reps não marca e foca reps com 'Digite as repetições'", async () => {
    montar();
    await carregada();
    fireEvent.click(check("dobra-sentada", 0));
    expect(await within(linha("dobra-sentada", 0)).findByText("Digite as repetições")).toBeInTheDocument();
    expect(document.activeElement).toBe(reps("dobra-sentada", 0));
    expect(check("dobra-sentada", 0)).toHaveAttribute("aria-checked", "false");
    expect(await db.series.count()).toBe(0);
    expect(tocarSom).not.toHaveBeenCalled();
  });

  it("peso inválido não marca e avisa 'Peso inválido'", async () => {
    montar();
    await carregada();
    digitar(kg("dobra-sentada", 0), "4..5");
    digitar(reps("dobra-sentada", 0), "10");
    fireEvent.click(check("dobra-sentada", 0));
    expect(await within(linha("dobra-sentada", 0)).findByText("Peso inválido")).toBeInTheDocument();
    expect(document.activeElement).toBe(kg("dobra-sentada", 0));
  });

  it("B32: kg vazio sem última vez grava 0 e o 0 aparece na linha depois do check", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    await waitFor(() => expect(kg("dobra-sentada", 0)).toHaveValue("0"));
  });

  it("linhas da ponte mostram 'E1' e 'E2' (dá pra distinguir) e 'só esquerda'; a última da elevação mostra '+ parciais'", async () => {
    montar();
    await carregada();
    for (const o of [0, 1]) {
      expect(within(linha("ponte-um-lado", o)).getByText(`E${o + 1}`)).toBeInTheDocument();
      expect(within(linha("ponte-um-lado", o)).getByText("só esquerda")).toBeInTheDocument();
    }
    expect(within(linha("elevacao-maquina", 3)).getByText("+ parciais")).toBeInTheDocument();
    expect(within(linha("elevacao-maquina", 0)).queryByText("+ parciais")).toBeNull();
  });

  it("o check da série toca 'serie' (som.ts mockado) com o rótulo da série", async () => {
    montar();
    await carregada();
    expect(screen.getByRole("checkbox", { name: "Série 2 de Elevação de quadril na máquina" })).toBeInTheDocument();
    await fazer("elevacao-maquina", 1);
    expect(tocarSom).toHaveBeenCalledWith("serie");
  });

  it("B10: o check mostra o toast com 'Desfazer'; desfazer desmarca e cancela o descanso que ela começou", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    expect(await screen.findByText("Série 1 de Dobra de joelho sentada: feita")).toBeInTheDocument();
    await waitFor(() => expect(barraDescanso()).toBeDefined());
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(check("dobra-sentada", 0)).toHaveAttribute("aria-checked", "false"));
    expect(barraDescanso()).toBeUndefined();
    expect((await db.series.toArray())[0].feitoEm).toBeUndefined();
  });

  it("revisão 1: apagar o kg de uma série feita não grava null; ao sair do campo volta o número gravado", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0, "10", "30");
    const campo = kg("dobra-sentada", 0);
    digitar(campo, "");
    expect(campo).toHaveValue("");
    digitar(reps("dobra-sentada", 0), "");
    fireEvent.blur(campo);
    fireEvent.blur(reps("dobra-sentada", 0));
    await waitFor(() => expect(kg("dobra-sentada", 0)).toHaveValue("30"));
    expect(reps("dobra-sentada", 0)).toHaveValue("10");
    const [s] = await db.series.toArray();
    expect([s.kg, s.reps, s.feitoEm]).toEqual([30, 10, QUARTA_17H.getTime()]);
    // corrigir pra outro número válido continua gravando
    digitar(kg("dobra-sentada", 0), "37,5");
    await waitFor(async () => expect((await db.series.toArray())[0].kg).toBe(37.5));
  });

  it("revisão 1: texto inválido numa série feita volta ao número gravado ao sair do campo", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0, "10", "30");
    digitar(kg("dobra-sentada", 0), "3..");
    fireEvent.blur(kg("dobra-sentada", 0));
    await waitFor(() => expect(kg("dobra-sentada", 0)).toHaveValue("30"));
  });

  it("revisão 2: a 'última vez' sai inteira ('42,5 × 10'), em dois pedaços que podem quebrar, sem cortar com reticências", async () => {
    const s = await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
    await gravarSerie(s, "elevacao-maquina", 0, "elevacao-maquina", { kg: 42.5, reps: 10, feitoEm: 1500 });
    await concluirSessao(s, 2000);
    montar();
    await carregada();
    await waitFor(() => expect(ultimaDa("elevacao-maquina", 0)).toHaveTextContent("42,5 × 10"));
    const u = ultimaDa("elevacao-maquina", 0);
    expect(u).not.toHaveClass("truncate");
    expect(u).toHaveClass("flex-wrap");
    expect(Array.from(u.querySelectorAll("span")).map((x) => x.textContent)).toEqual(["42,5", "× 10"]);
  });

  it("revisão 2: a grade cabe a 320 px — colunas fixas + vãos deixam ≥ 64 px pra 'última vez'; campos e check com 44 px de altura", async () => {
    montar();
    await carregada();
    const grade = linha("elevacao-maquina", 0).firstElementChild as HTMLElement;
    const m = /grid-cols-\[([^\]]+)\]/.exec(grade.className)!;
    const px = (v: string) => (v.endsWith("rem") ? parseFloat(v) * 16 : v.endsWith("px") ? parseFloat(v) : 0);
    const fixas = m[1].split("_").filter((c) => !c.startsWith("minmax")).reduce((n, c) => n + px(c), 0);
    const vao = /gap-x-(\d+(?:\.\d+)?)/.exec(grade.className)!;
    const vaos = 4 * parseFloat(vao[1]) * 4;
    // 320 − main px-4 (32) − card px-3 (24) − linha px-1 (8) = 256 px úteis
    expect(256 - fixas - vaos).toBeGreaterThanOrEqual(64);
    for (const el of [kg("elevacao-maquina", 0), reps("elevacao-maquina", 0)]) expect(el).toHaveClass("min-h-toque");
    expect(check("elevacao-maquina", 0)).toHaveClass("min-h-toque", "min-w-toque");
  });

  it("revisão A: desmarcar uma série feita na outra variante mostra Desfazer, que devolve kg, reps e o exercício", async () => {
    montar();
    await carregada();
    await fazer("elevacao-maquina", 0, "10", "50");
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Elevação de quadril com barra" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    await passarTrava();
    fireEvent.click(check("elevacao-maquina", 0));
    expect(await screen.findByText("Série 1 de Elevação de quadril na máquina: desmarcada")).toBeInTheDocument();
    await waitFor(async () => expect((await db.series.toArray())[0].feitoEm).toBeUndefined());
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => {
      const [s] = await db.series.toArray();
      expect([s.exercicio, s.kg, s.reps, s.feitoEm]).toEqual(["elevacao-maquina", 50, 10, QUARTA_17H.getTime()]);
    });
    await waitFor(() => expect(check("elevacao-maquina", 0)).toHaveAttribute("aria-checked", "true"));
    expect(within(linha("elevacao-maquina", 0)).getByText("Elevação de quadril na máquina")).toBeInTheDocument();
  });

  it("B31: desmarcar a linha que originou o descanso cancela; desmarcar outra não", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    await fazer("dobra-sentada", 1);
    await waitFor(() => expect(barraDescanso()).toHaveTextContent("Descanso 1:30"));
    await passarTrava();
    fireEvent.click(check("dobra-sentada", 0)); // não é a origem
    await waitFor(() => expect(check("dobra-sentada", 0)).toHaveAttribute("aria-checked", "false"));
    expect(barraDescanso()).toBeDefined();
    await passarTrava();
    fireEvent.click(check("dobra-sentada", 1)); // a origem
    await waitFor(() => expect(check("dobra-sentada", 1)).toHaveAttribute("aria-checked", "false"));
    expect(barraDescanso()).toBeUndefined();
  });

  it("o descanso que acabou fica com 'Descanso acabou' e 'Fechar'; Fechar tira a barra", async () => {
    montar();
    await carregada();
    await fazer("ponte-um-lado", 0);
    await waitFor(() => expect(barraDescanso()).toHaveTextContent("Descanso 0:45"));
    vi.setSystemTime(new Date(QUARTA_17H.getTime() + 46_000));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(barraDescanso()).toHaveTextContent("Descanso acabou"));
    fireEvent.click(screen.getByRole("button", { name: "Fechar descanso" }));
    expect(barraDescanso()).toBeUndefined();
  });
});

describe("sessão: como fazer e academia", () => {
  it("ⓘ abre a folha com a prescrição, 'Ajuste do aparelho' e 'Na Norte:'; trocar pra Sul grava estado academia", async () => {
    await salvarAcademia("norte");
    montar();
    await carregada();
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "ⓘ como fazer" }));
    const folha = await screen.findByRole("dialog");
    expect(within(folha).getByRole("heading", { name: "Elevação de quadril na máquina" })).toBeInTheDocument();
    expect(within(within(folha).getByRole("list", { name: "Resumo" })).getByText(/4 séries de 8–12/)).toBeInTheDocument();
    expect(within(folha).getByRole("heading", { name: "Ajuste do aparelho" })).toBeInTheDocument();
    expect(within(folha).getByText(`Na ${NOME_ACADEMIA.norte}:`)).toBeInTheDocument();
    fireEvent.click(within(folha).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Sul" }));
    await waitFor(async () => expect(await lerAcademia()).toBe("sul"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Sul" })).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "ⓘ como fazer" }));
    const folha2 = await screen.findByRole("dialog");
    expect(within(folha2).queryByText(/^Na /)).toBeNull();
    expect(await db.sessoes.count()).toBe(0); // abrir o "como fazer" e trocar a academia não criam sessão
  });

  it("a folha do 'como fazer' na sessão não mostra o 'pra vocês' (Task 26: ela abre a sessão na academia)", async () => {
    const instrucao = CATALOGO.instrucoes[CATALOGO.exercicios.find((x) => x.id === "elevacao-maquina")!.instrucao];
    const antes = instrucao.praVoces;
    instrucao.praVoces = "Texto que fica em casa.";
    try {
      montar();
      await carregada();
      fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "ⓘ como fazer" }));
      const folha = await screen.findByRole("dialog");
      expect(within(folha).getByRole("heading", { name: "Pra render mais" })).toBeInTheDocument();
      expect(within(folha).queryByText("Texto que fica em casa.")).toBeNull();
      expect(document.body).not.toHaveTextContent("Texto que fica em casa.");
    } finally {
      if (antes === undefined) delete instrucao.praVoces;
      else instrucao.praVoces = antes;
    }
  });

  it("o segmentado Norte | Sul tem 44 px", async () => {
    montar();
    await carregada();
    for (const n of ["Norte", "Sul"]) expect(screen.getByRole("button", { name: n })).toHaveClass("min-h-toque");
  });
});

describe("sessão: trocar variante", () => {
  it("todo bloco tem botão de troca, nas duas academias", async () => {
    const { unmount } = montar();
    await carregada();
    for (const p of CATALOGO.treinos[0].exercicios) {
      expect(within(bloco(p.exercicio)).getByRole("button", { name: /^Trocar/ })).toBeInTheDocument();
    }
    unmount();
    await salvarAcademia("sul");
    montar();
    await carregada();
    for (const p of CATALOGO.treinos[0].exercicios) {
      expect(within(bloco(p.exercicio)).getByRole("button", { name: /^Trocar/ })).toBeInTheDocument();
    }
  });

  it("na Norte o bloco mostra 'Elevação de quadril na máquina' e 'Trocar exercício'; a folha lista barra e chão; escolher a barra troca, a última vez muda e a escolha volta ao reabrir", async () => {
    await sessaoAnterior("elevacao-maquina", 60, 12, "2026-12-11", 2000);
    await sessaoAnterior("elevacao-barra", 50, 8, "2026-12-14", 5000);
    const { unmount } = montar();
    await carregada();
    expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril na máquina");
    await waitFor(() => expect(ultimaDa("elevacao-maquina", 0)).toHaveTextContent("60 × 12"));
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    const folha = await screen.findByRole("dialog");
    expect(within(folha).getByRole("button", { name: "Elevação de quadril com barra" })).toBeInTheDocument();
    expect(within(folha).getByRole("button", { name: "Elevação de quadril no chão" })).toBeInTheDocument();
    fireEvent.click(within(folha).getByRole("button", { name: "Elevação de quadril com barra" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(ultimaDa("elevacao-maquina", 0)).toHaveTextContent("50 × 8");
    expect(await screen.findByText("Trocado por Elevação de quadril com barra")).toBeInTheDocument();
    unmount();
    montar();
    await carregada();
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
  });

  it("B6: na Sul, sem escolha salva, também abre com 'Elevação de quadril na máquina' e 'Trocar exercício'; a barra escolhida na Norte não vale na Sul", async () => {
    await salvarVariante("norte", "elevacao-maquina", "elevacao-barra");
    await salvarAcademia("sul");
    montar();
    await carregada();
    expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril na máquina");
    expect(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" })).toBeInTheDocument();
  });

  it("prensa: 'Trocar: Prensa sentada' troca com um toque só", async () => {
    montar();
    await carregada();
    fireEvent.click(within(bloco("prensa")).getByRole("button", { name: "Trocar: Prensa sentada" }));
    await waitFor(() => expect(nomeDoBloco("prensa")).toBe("Prensa sentada"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(bloco("prensa")).getByRole("button", { name: "Trocar: Prensa 45°" })).toBeInTheDocument();
  });

  async function duasNaMaquinaEDepoisBarra() {
    await fazer("elevacao-maquina", 0, "10", "50");
    await fazer("elevacao-maquina", 1, "9", "50");
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Elevação de quadril com barra" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
  }

  it("com 2 séries feitas na máquina, trocar pra barra: as 2 continuam gravadas como 'elevacao-maquina' e mostram o nome dela; as 2 que faltam gravam 'elevacao-barra'", async () => {
    montar();
    await carregada();
    await duasNaMaquinaEDepoisBarra();
    for (const o of [0, 1]) expect(within(linha("elevacao-maquina", o)).getByText("Elevação de quadril na máquina")).toBeInTheDocument();
    expect(within(linha("elevacao-maquina", 2)).queryByText("Elevação de quadril na máquina")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Série 3 de Elevação de quadril com barra" })).toBeInTheDocument();
    await fazer("elevacao-maquina", 2, "8", "30");
    await fazer("elevacao-maquina", 3, "8", "30");
    const series = (await db.series.toArray()).sort((a, b) => a.ordem - b.ordem);
    expect(series.map((s) => s.exercicio)).toEqual(["elevacao-maquina", "elevacao-maquina", "elevacao-barra", "elevacao-barra"]);
  });

  it("Desfazer da troca volta as linhas pendentes como estavam, com o kg digitado", async () => {
    montar();
    await carregada();
    digitar(kg("elevacao-maquina", 2), "42,5");
    await waitFor(async () => expect((await db.series.toArray()).map((s) => s.kg)).toEqual([42.5]));
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Elevação de quadril com barra" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    await waitFor(() => expect(kg("elevacao-maquina", 2)).toHaveValue(""));
    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril na máquina"));
    await waitFor(() => expect(kg("elevacao-maquina", 2)).toHaveValue("42,5"));
    const [s] = await db.series.toArray();
    expect([s.exercicio, s.kg]).toEqual(["elevacao-maquina", 42.5]);
  });

  it("revisão B: Desfazer da troca também volta uma linha criada depois da troca (sem o kg da outra variante)", async () => {
    montar();
    await carregada();
    digitar(kg("elevacao-maquina", 1), "50"); // a sessão já existe
    await waitFor(async () => expect(await db.series.count()).toBe(1));
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Elevação de quadril com barra" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    digitar(kg("elevacao-maquina", 2), "30"); // linha nova, nasce na barra
    await waitFor(async () => expect((await db.series.toArray()).find((x) => x.ordem === 2)?.exercicio).toBe("elevacao-barra"));
    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril na máquina"));
    await waitFor(async () => {
      const series = (await db.series.toArray()).sort((a, b) => a.ordem - b.ordem);
      expect(series.map((x) => [x.ordem, x.exercicio, x.kg])).toEqual([[1, "elevacao-maquina", 50], [2, "elevacao-maquina", null]]);
    });
    await waitFor(() => expect(kg("elevacao-maquina", 2)).toHaveValue(""));
    expect(kg("elevacao-maquina", 1)).toHaveValue("50");
  });

  it("trocar no meio, fechar e reabrir: feitas e pendentes voltam cada uma no seu exercício", async () => {
    const { unmount } = montar();
    await carregada();
    await duasNaMaquinaEDepoisBarra();
    unmount();
    montar();
    await carregada();
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    for (const o of [0, 1]) {
      expect(check("elevacao-maquina", o)).toHaveAttribute("aria-checked", "true");
      expect(within(linha("elevacao-maquina", o)).getByText("Elevação de quadril na máquina")).toBeInTheDocument();
    }
    expect(check("elevacao-maquina", 2)).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("checkbox", { name: "Série 4 de Elevação de quadril com barra" })).toBeInTheDocument();
  });

  it("trocar a academia no topo muda só as linhas pendentes", async () => {
    await salvarVariante("sul", "elevacao-maquina", "elevacao-barra");
    montar();
    await carregada();
    await fazer("elevacao-maquina", 0, "10", "50");
    digitar(kg("elevacao-maquina", 1), "50");
    await waitFor(async () => expect(await db.series.count()).toBe(2));
    fireEvent.click(screen.getByRole("button", { name: "Sul" }));
    await waitFor(() => expect(nomeDoBloco("elevacao-maquina")).toBe("Elevação de quadril com barra"));
    await waitFor(async () => {
      const series = (await db.series.toArray()).sort((a, b) => a.ordem - b.ordem);
      expect(series.map((s) => [s.exercicio, s.kg])).toEqual([["elevacao-maquina", 50], ["elevacao-barra", null]]);
    });
    expect(check("elevacao-maquina", 0)).toHaveAttribute("aria-checked", "true");
    expect(kg("elevacao-maquina", 1)).toHaveValue("");
  });
});

describe("sessão: terminar", () => {
  it("Terminar com zero séries avisa e não conclui", async () => {
    montar();
    await carregada();
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    expect(await screen.findByText("Nenhuma série marcada. Marque ao menos uma ou descarte o treino.")).toBeInTheDocument();
    expect(await db.sessoes.count()).toBe(0);
    expect(await db.marcacoes.count()).toBe(0);
  });

  it("com 1 de 19 séries marcada, Terminar pede confirmação 'Faltam 18 séries'", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    expect(await screen.findByText("Faltam 18 séries. Terminar assim mesmo?")).toBeInTheDocument();
    expect((await db.sessoes.toArray())[0].fimEm).toBeUndefined();
  });

  async function terminarComUma() {
    await fazer("dobra-sentada", 0);
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    const confirmar = await screen.findByRole("button", { name: "Terminar assim mesmo" });
    fireEvent.click(confirmar);
    fireEvent.click(confirmar);
  }

  it("concluir grava fimEm, marca treino-pernas-seg@2026-12-16 e mostra o resumo; dois toques marcam uma vez", async () => {
    const marcarEspia = vi.spyOn(db.marcacoes, "put");
    montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText("1 de 19")).toBeInTheDocument();
    // M10: o rótulo "Séries" já diz o que é; o número não repete a palavra.
    expect(screen.getByText("Séries").nextElementSibling).toHaveTextContent(/^1 de 19$/);
    expect(screen.getByRole("button", { name: "Voltar ao Início" })).toBeInTheDocument();
    expect(await screen.findByText("Treino concluído")).toBeInTheDocument();
    await waitFor(async () => expect((await db.marcacoes.toArray()).map((m) => m.id)).toEqual(["treino-pernas-seg@2026-12-16"]));
    expect((await db.sessoes.toArray())[0].fimEm).toBe(QUARTA_17H.getTime());
    expect(marcarEspia).toHaveBeenCalledTimes(1);
  });

  it("o resumo mostra o que subiu, por exercício", async () => {
    await sessaoAnterior("elevacao-maquina", 50, 10);
    montar();
    await carregada();
    await fazer("elevacao-maquina", 0, "10", "55");
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    fireEvent.click(await screen.findByRole("button", { name: "Terminar assim mesmo" }));
    expect(await screen.findByText("Subiu: Elevação de quadril na máquina 50 → 55 kg")).toBeInTheDocument();
    expect(screen.getByText("550 kg")).toBeInTheDocument();
  });

  it("Voltar ao Início vai pro Início", async () => {
    const { router } = montar();
    await carregada();
    await terminarComUma();
    fireEvent.click(await screen.findByRole("button", { name: "Voltar ao Início" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("sessão começada 23:50 e concluída 00:10 marca na data de início", async () => {
    vi.setSystemTime(new Date("2026-12-15T23:50:00"));
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    vi.setSystemTime(new Date("2026-12-16T00:10:00"));
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    fireEvent.click(await screen.findByRole("button", { name: "Terminar assim mesmo" }));
    await screen.findByText("1 de 19");
    await waitFor(async () => expect((await db.marcacoes.toArray()).map((m) => m.id)).toEqual(["treino-pernas-seg@2026-12-15"]));
    expect(screen.getByText("20 min")).toBeInTheDocument();
  });

  it("Desfazer reabre a sessão e desmarca o item", async () => {
    montar();
    await carregada();
    await terminarComUma();
    await screen.findByText("Treino concluído");
    await waitFor(async () => expect(await db.marcacoes.count()).toBe(1));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.marcacoes.count()).toBe(0));
    await waitFor(async () => expect((await db.sessoes.toArray())[0]).not.toHaveProperty("fimEm"));
    await carregada();
    expect(check("dobra-sentada", 0)).toHaveAttribute("aria-checked", "true");
  });

  it("B13: a marcação do item falha → a sessão volta a ser rascunho e avisa; nada fica pela metade", async () => {
    vi.spyOn(db.marcacoes, "put").mockRejectedValue(new Error("disco cheio"));
    montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeInTheDocument();
    await waitFor(async () => expect((await db.sessoes.toArray())[0]).not.toHaveProperty("fimEm"));
    expect(await db.marcacoes.count()).toBe(0);
    await carregada();
    expect(screen.queryByText("1 de 19")).toBeNull();
  });

  it("B13: concluir a sessão falha → avisa e não marca o item", async () => {
    vi.spyOn(db.sessoes, "update").mockRejectedValue(new Error("disco cheio"));
    const marcarEspia = vi.spyOn(db.marcacoes, "put");
    montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeInTheDocument();
    expect(marcarEspia).not.toHaveBeenCalled();
    expect(screen.queryByText("1 de 19")).toBeNull();
    // o botão destrava: dá pra tentar de novo
    vi.mocked(db.sessoes.update).mockRestore();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
    fireEvent.click(await screen.findByRole("button", { name: "Terminar assim mesmo" }));
    expect(await screen.findByText("1 de 19")).toBeInTheDocument();
  });

  it("B15: concluir no dia do treino, com o resto da tarde feito, comemora o período", async () => {
    vi.setSystemTime(new Date("2026-12-14T17:00:00")); // segunda
    const item = CATALOGO.itens.find((i) => i.id === "treino-pernas-seg")!;
    const doDia = itensDoDia(CATALOGO, "etapa-um", dataDeISO("2026-12-14"));
    for (const i of doDia[item.periodo]) if (i.id !== item.id) await marcar(i.id, "2026-12-14");
    montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText(`${rotuloPeriodo(item.periodo, "2026-12-14")} fechado`)).toBeInTheDocument();
  });

  it("I1: item do treino já marcado na lista: concluir não marca de novo nem comemora; Desfazer só reabre a sessão e mantém a marcação dela", async () => {
    vi.setSystemTime(new Date("2026-12-14T17:00:00")); // segunda
    const item = CATALOGO.itens.find((i) => i.id === "treino-pernas-seg")!;
    const doDia = itensDoDia(CATALOGO, "etapa-um", dataDeISO("2026-12-14"));
    for (const i of doDia[item.periodo]) await marcar(i.id, "2026-12-14"); // o resto da tarde e o próprio treino
    const marcarEspia = vi.spyOn(db.marcacoes, "put");
    montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText("Treino concluído")).toBeInTheDocument();
    expect(screen.queryByText(`${rotuloPeriodo(item.periodo, "2026-12-14")} fechado`)).toBeNull();
    expect(marcarEspia).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.sessoes.toArray())[0]).not.toHaveProperty("fimEm"));
    await carregada();
    expect(await db.marcacoes.get("treino-pernas-seg@2026-12-14")).toBeDefined();
  });

  it("I1: segunda sessão do mesmo treino no mesmo dia não comemora de novo; o Desfazer dela não apaga a marcação da primeira", async () => {
    vi.setSystemTime(new Date("2026-12-14T17:00:00")); // segunda
    const item = CATALOGO.itens.find((i) => i.id === "treino-pernas-seg")!;
    const doDia = itensDoDia(CATALOGO, "etapa-um", dataDeISO("2026-12-14"));
    for (const i of doDia[item.periodo]) if (i.id !== item.id) await marcar(i.id, "2026-12-14");
    const fechado = `${rotuloPeriodo(item.periodo, "2026-12-14")} fechado`;
    const primeira = montar();
    await carregada();
    await terminarComUma();
    expect(await screen.findByText(fechado)).toBeInTheDocument();
    await waitFor(async () => expect(await db.marcacoes.get("treino-pernas-seg@2026-12-14")).toBeDefined());
    primeira.unmount();

    const marcarEspia = vi.spyOn(db.marcacoes, "put");
    montar();
    await carregada();
    await passarTrava();
    await terminarComUma();
    expect(await screen.findByText("Treino concluído")).toBeInTheDocument();
    expect(screen.queryByText(fechado)).toBeNull();
    expect(marcarEspia).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.sessoes.toArray()).filter((s) => s.fimEm === undefined)).toHaveLength(1));
    await carregada();
    expect(await db.marcacoes.get("treino-pernas-seg@2026-12-14")).toBeDefined();
  });

  it("M1: rascunho de outro dia continuado e concluído não mostra duração absurda", async () => {
    const s = await criarSessao("pernas-seg", "2026-12-15", "norte", new Date("2026-12-15T18:00:00").getTime());
    await gravarSerie(s, "dobra-sentada", 0, "dobra-sentada", { kg: 30, reps: 10 });
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Continuar" }));
    await carregada();
    await terminarComUma();
    expect(await screen.findByText("1 de 19")).toBeInTheDocument();
    expect(screen.queryByText("Duração")).toBeNull();
    expect(screen.queryByText(/\d+ min/)).toBeNull();
  });
});

describe("sessão: rascunho e descarte", () => {
  async function rascunhoDe15() {
    const s = await criarSessao("pernas-seg", "2026-12-15", "norte", new Date("2026-12-15T18:00:00").getTime());
    await gravarSerie(s, "dobra-sentada", 0, "dobra-sentada", { kg: 30, reps: 10 });
    return s;
  }

  it("rascunho de 15/12 mostra 'Treino começado em 15/12'; Descartar apaga e começa vazio", async () => {
    await rascunhoDe15();
    montar();
    expect(await screen.findByText("Treino começado em 15/12")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Descartar e começar de novo" }));
    await carregada();
    expect(await db.sessoes.count()).toBe(0);
    expect(kg("dobra-sentada", 0)).toHaveValue("");
    expect(screen.queryByText("Treino começado em 15/12")).toBeNull();
  });

  it("Continuar mantém o rascunho e a data original", async () => {
    const id = await rascunhoDe15();
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Continuar" }));
    await carregada();
    expect(kg("dobra-sentada", 0)).toHaveValue("30");
    await fazer("dobra-sentada", 1);
    expect(await db.sessoes.count()).toBe(1);
    expect((await db.sessoes.get(id))!.data).toBe("2026-12-15");
  });

  it("B31: 'Descartar treino' pelo menu ⋯, com confirmação: apaga, volta ao Início e nada fica marcado", async () => {
    const { router } = montar("/treino/pernas-seg", ["/", "/treino/pernas-seg"]);
    await carregada();
    await fazer("dobra-sentada", 0);
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Descartar treino" }));
    expect(await screen.findByText(/Apagar as séries deste treino\?/)).toBeInTheDocument();
    expect(await db.sessoes.count()).toBe(1); // ainda não apagou: pede confirmação
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await db.sessoes.count()).toBe(0);
    expect(await db.series.count()).toBe(0);
    expect(await db.marcacoes.count()).toBe(0);
  });
});
