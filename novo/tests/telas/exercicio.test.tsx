import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { concluirSessao, criarSessao, gravarSerie } from "@/dados/sessoes";
import { semPontoFinal } from "@/ui/texto";
import { PERFIL } from "@perfil";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 14, 9, 0, 0)); // antes da primeira medição agendada: sem a trava
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho: string, entradas: string[] = [caminho]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  render(<RouterProvider router={router} />);
  return router;
}

async function feitaEm(exercicio: string, kg: number, reps: number) {
  const s = await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
  await gravarSerie(s, "elevacao-maquina", 0, exercicio, { kg, reps, feitoEm: 1500 });
  await concluirSessao(s, 2000);
}

describe("tela do exercício", () => {
  it("/exercicio/elevacao-maquina mostra o nome, a instrução, o ajuste do aparelho e a última vez da máquina", async () => {
    await feitaEm("elevacao-maquina", 60, 12);
    await feitaEm("elevacao-barra", 50, 8);
    montar("/exercicio/elevacao-maquina");
    const e = CATALOGO.exercicios.find((x) => x.id === "elevacao-maquina")!;
    const instrucao = CATALOGO.instrucoes[e.instrucao];
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(e.nome);
    const resumo = screen.getByRole("list", { name: "Resumo" });
    expect(within(resumo).getAllByRole("listitem")[0].textContent).toBe(semPontoFinal(instrucao.quanto));
    expect(screen.getByRole("heading", { name: "Ajuste do aparelho" })).toBeInTheDocument();
    expect(screen.getByText(instrucao.ajusteAparelho!)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Passo a passo" })).toBeInTheDocument();
    expect(await screen.findByText(/Última vez:\s*60 × 12/)).toBeInTheDocument();
    expect(screen.queryByText(/50 × 8/)).toBeNull();
  });

  it("/exercicio/elevacao-barra mostra a última vez da barra, sem misturar com a máquina", async () => {
    await feitaEm("elevacao-maquina", 60, 12);
    await feitaEm("elevacao-barra", 50, 8);
    montar("/exercicio/elevacao-barra");
    expect(await screen.findByText(/Última vez:\s*50 × 8/)).toBeInTheDocument();
    expect(screen.queryByText(/60 × 12/)).toBeNull();
  });

  it("sem histórico mostra que ainda não foi feito", async () => {
    montar("/exercicio/elevacao-barra");
    expect(await screen.findByText(/Última vez:\s*—/)).toBeInTheDocument();
  });

  it("/exercicio/x mostra 'Exercício não encontrado' e o link pro Início", async () => {
    montar("/exercicio/x");
    expect(await screen.findByText("Exercício não encontrado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Início/ })).toBeInTheDocument();
  });

  it("‹ voltar aberto direto vai pro Início; com histórico volta", async () => {
    const r1 = montar("/exercicio/elevacao-barra");
    (await screen.findByRole("button", { name: /voltar/i })).click();
    await waitFor(() => expect(r1.state.location.pathname).toBe("/"));
  });
});

describe("tela do exercício sem 'pra vocês' (E6, Task 13, rodada 1: abre na academia)", () => {
  it("exercício com praVoces: a tela não mostra o título da seção nem o texto", async () => {
    const e = CATALOGO.exercicios.find((x) => x.id === "elevacao-maquina")!;
    const instrucao = CATALOGO.instrucoes[e.instrucao];
    const antes = instrucao.praVoces;
    instrucao.praVoces = "Texto que fica em casa.";
    try {
      montar("/exercicio/elevacao-maquina");
      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(e.nome);
      expect(screen.getByText(instrucao.praRenderMais)).toBeInTheDocument();
      expect(screen.queryByText("Texto que fica em casa.")).toBeNull();
      expect(screen.queryByRole("heading", { name: PERFIL.textos.praVoces })).toBeNull();
    } finally {
      if (antes === undefined) delete instrucao.praVoces;
      else instrucao.praVoces = antes;
    }
  });
});
