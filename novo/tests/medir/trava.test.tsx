import { act, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/dados/banco";
import { concluirSessao, criarSessao } from "@/dados/sessoes";
import type { SituacaoMedir } from "@/medir/situacao";
import { TravaDeMedir } from "@/medir/TravaDeMedir";

const atual = vi.hoisted(() => ({ situacao: undefined as unknown }));
vi.mock("@/medir/useSituacaoDoDia", () => ({ useSituacaoDoDia: () => atual.situacao }));

const LIVRE: SituacaoMedir = { status: "livre", proximo: { tipo: "pesagem", data: "2026-12-23" } };
const PENDENTE: SituacaoMedir = {
  status: "pendente", ciclo: "2026-12-23", inicio: "2026-12-23", tipo: "pesagem", atrasado: false, podeAdiar: true,
  feito: { pesagem: false, pesagemPulada: false, fotos: [], fita: [], pulados: [], fotosPuladas: false }, proxima: { etapa: "pesagem" },
};

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho: string, situacao: SituacaoMedir | undefined) {
  atual.situacao = situacao;
  const router = createMemoryRouter(
    [{ path: "/medir", element: <p>tela de medir</p> }, { path: "*", element: <TravaDeMedir><p>o app</p></TravaDeMedir> }],
    { initialEntries: [caminho] },
  );
  // O roteador não rerrenderiza por prop: uma navegação pra mesma rota relê a situação.
  const { rerender } = render(<RouterProvider router={router} />);
  return {
    router,
    mudar: async (s: SituacaoMedir | undefined) => {
      atual.situacao = s;
      await act(async () => {
        await router.navigate(router.state.location.pathname, { replace: true });
      });
      rerender(<RouterProvider router={router} />);
    },
  };
}

describe("TravaDeMedir", () => {
  it("livre mostra o app; pendente leva a /medir trocando a entrada do histórico", async () => {
    montar("/", LIVRE);
    expect(screen.getByText("o app")).toBeInTheDocument();
    const { router } = montar("/lista", PENDENTE);
    expect(await screen.findByText("tela de medir")).toBeInTheDocument();
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("pendente: Ajustes fica aberto (restaurar backup num celular novo)", () => {
    montar("/ajustes", PENDENTE);
    expect(screen.getByText("o app")).toBeInTheDocument();
  });

  it("banco que falha solta o app", () => {
    montar("/", { ...LIVRE, falhou: true });
    expect(screen.getByText("o app")).toBeInTheDocument();
  });

  it("banco que não responde: 3 s de tela creme e depois o app; a resposta tardia ainda vale", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mudar } = montar("/", undefined);
    expect(screen.queryByText("o app")).toBeNull();
    act(() => { vi.advanceTimersByTime(2900); });
    expect(screen.queryByText("o app")).toBeNull();
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.getByText("o app")).toBeInTheDocument();
    vi.useRealTimers();
    await mudar(PENDENTE);
    expect(await screen.findByText("tela de medir")).toBeInTheDocument();
  });

  it("treino em andamento não é derrubado, nem depois de terminar; ao sair da rota, trava", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-22", "norte", Date.now() - 30 * 60_000);
    const { router, mudar } = montar("/treino/pernas-seg", LIVRE);
    const no = screen.getByText("o app");
    await mudar(undefined); // virada do dia: recalculando
    expect(screen.getByText("o app")).toBe(no);
    await mudar(PENDENTE);
    expect(screen.getByText("o app")).toBe(no); // o mesmo nó: a sessão não foi desmontada
    await concluirSessao(id, Date.now());
    await mudar(PENDENTE);
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByText("o app")).toBe(no);
    await act(async () => { await router.navigate("/"); });
    expect(await screen.findByText("tela de medir")).toBeInTheDocument();
  });

  it("na virada do dia, recalcular não desmonta o que está na tela, em nenhuma rota", async () => {
    const { mudar } = montar("/", LIVRE);
    const no = screen.getByText("o app");
    await mudar(undefined);
    expect(screen.getByText("o app")).toBe(no);
    await mudar(LIVRE);
    expect(screen.getByText("o app")).toBe(no);
    await mudar(undefined);
    await mudar(PENDENTE);
    expect(await screen.findByText("tela de medir")).toBeInTheDocument();
  });

  it("com o treino em andamento, abrir e fechar um exercício dele não trava; exercício de fora, sim", async () => {
    await criarSessao("pernas-seg", "2026-12-22", "norte", Date.now() - 30 * 60_000);
    const { router } = montar("/treino/pernas-seg", PENDENTE);
    const ir = (c: string) => act(async () => { await router.navigate(c); });
    const assentar = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));
    expect(await screen.findByText("o app")).toBeInTheDocument();
    for (const c of ["/exercicio/elevacao-maquina", "/exercicio/elevacao-barra", "/treino/pernas-seg"]) {
      await ir(c);
      await assentar();
      expect(router.state.location.pathname).toBe(c);
      expect(screen.getByText("o app")).toBeInTheDocument();
    }
    await ir("/exercicio/remada-polia");
    expect(await screen.findByText("tela de medir")).toBeInTheDocument();
  });

  it("exercício com o treino já terminado, ou aberto há mais de 4 h, trava", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-22", "norte", Date.now() - 30 * 60_000);
    await concluirSessao(id, Date.now());
    await criarSessao("pernas-seg", "2026-12-22", "norte", Date.now() - 241 * 60_000);
    const { router } = montar("/exercicio/elevacao-maquina", PENDENTE);
    await waitFor(() => expect(router.state.location.pathname).toBe("/medir"));
  });

  it("na rota do treino sem sessão aberta, ou com uma aberta há mais de 4 h, trava", async () => {
    const r1 = montar("/treino/pernas-seg", PENDENTE);
    await waitFor(() => expect(r1.router.state.location.pathname).toBe("/medir"));
    await criarSessao("pernas-seg", "2026-12-22", "norte", Date.now() - 241 * 60_000);
    const r2 = montar("/treino/pernas-seg", PENDENTE);
    await waitFor(() => expect(r2.router.state.location.pathname).toBe("/medir"));
  });
});
