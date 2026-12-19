import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { PERFIL } from "@perfil";
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { rotas } from "@/rotas";
import { MedidorDeTom } from "@/voz/MedidorDeTom";

// Task 21c (E6): o medidor de tom no item de voz. No happy-dom não há microfone nem AudioContext (G41): os dois são
// simulados aqui e restaurados no afterEach. A faixa é a do perfil de exemplo, nunca um número dela.
const FAIXA = PERFIL.metas.vozHz!;
const [GRAVE, AGUDO] = FAIXA;
const NO_MEIO = Math.round((GRAVE + AGUDO) / 2);
const NEGADO = "Sem acesso ao microfone. Libere nas permissões do navegador.";

function seno(freq: number, taxa: number, tamanho: number): Float32Array {
  const b = new Float32Array(tamanho);
  for (let i = 0; i < tamanho; i++) b[i] = 0.8 * Math.sin((2 * Math.PI * freq * i) / taxa);
  return b;
}

type Ouvinte = () => void;

/** Microfone, AudioContext e quadros falsos; `quadro()` roda o próximo requestAnimationFrame pendente. */
function simular() {
  const ouvintes = new Map<string, Ouvinte>();
  const track = {
    stop: vi.fn(),
    addEventListener: vi.fn((ev: string, fn: Ouvinte) => void ouvintes.set(ev, fn)),
    removeEventListener: vi.fn((ev: string) => void ouvintes.delete(ev)),
  };
  const stream = { getTracks: () => [track] };
  const getUserMedia = vi.fn((_: MediaStreamConstraints) => Promise.resolve(stream));
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });

  const estado = { hz: NO_MEIO };
  const analyser = {
    fftSize: 0,
    getFloatTimeDomainData: vi.fn((b: Float32Array) => b.set(seno(estado.hz, 44100, b.length))),
  };
  const fonte = { connect: vi.fn(), disconnect: vi.fn() };
  const ctx = {
    sampleRate: 44100,
    createAnalyser: vi.fn(() => analyser),
    createMediaStreamSource: vi.fn(() => fonte),
    close: vi.fn(() => Promise.resolve()),
  };
  const criados: unknown[] = [];
  class AudioContextFalso {
    constructor() {
      criados.push(ctx);
      return ctx as unknown as AudioContextFalso;
    }
  }
  vi.stubGlobal("AudioContext", AudioContextFalso);

  let proximo = 1;
  const pendentes = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", vi.fn((cb: FrameRequestCallback) => (pendentes.set(proximo, cb), proximo++)));
  vi.stubGlobal("cancelAnimationFrame", vi.fn((id: number) => void pendentes.delete(id)));
  const quadro = () =>
    act(() => {
      const [id, cb] = [...pendentes][0] ?? [];
      if (id === undefined || !cb) throw new Error("nenhum quadro pendente");
      pendentes.delete(id);
      cb(0);
    });

  return { track, getUserMedia, ctx, criados, estado, pendentes, quadro, ouvintes };
}

let mic: ReturnType<typeof simular>;
beforeEach(() => {
  mic = simular();
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "mediaDevices");
});

const ligar = () => screen.getByRole("button", { name: "Ligar microfone" });

describe("<MedidorDeTom>", () => {
  it("não pede o microfone sem o toque dela", async () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    // Os efeitos e as promessas da montagem terminam aqui, sem espera de relógio (Task 26).
    await act(async () => {});
    expect(mic.getUserMedia).not.toHaveBeenCalled();
    expect(mic.criados).toHaveLength(0);
    expect(screen.getByText("— Hz")).toBeInTheDocument();
  });

  it("'Ligar microfone' pede o microfone e mostra Hz", async () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    expect(mic.getUserMedia).toHaveBeenCalledTimes(1);
    expect(mic.getUserMedia.mock.calls[0][0]).toMatchObject({ audio: expect.anything() });
    await screen.findByRole("button", { name: "Parar microfone" });
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    mic.quadro();
    const leitura = screen.getByText(/^\d+ Hz$/);
    expect(Math.abs(parseInt(leitura.textContent!, 10) - NO_MEIO)).toBeLessThan(5);
    expect(mic.pendentes.size).toBe(1); // um quadro por vez: o laço não acumula requestAnimationFrame
  });

  it("'Parar microfone' para as faixas, fecha o AudioContext e cancela o quadro pendente", async () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    await userEvent.click(screen.getByRole("button", { name: "Parar microfone" }));
    expect(mic.track.stop).toHaveBeenCalled();
    expect(mic.ctx.close).toHaveBeenCalled();
    expect(mic.pendentes.size).toBe(0);
    expect(screen.getByText("— Hz")).toBeInTheDocument();
    expect(ligar()).toBeInTheDocument();
  });

  it("desmontar o componente para todas as faixas e fecha o AudioContext", async () => {
    const { unmount } = render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    unmount();
    expect(mic.track.stop).toHaveBeenCalled();
    expect(mic.ctx.close).toHaveBeenCalled();
    expect(mic.pendentes.size).toBe(0);
  });

  it("se a permissão chega depois de sair da tela, a faixa é parada na hora e nada fica ligado", async () => {
    let liberar!: () => void;
    mic.getUserMedia.mockImplementationOnce(
      () => new Promise((r) => (liberar = () => r({ getTracks: () => [mic.track] } as never))),
    );
    const { unmount } = render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    unmount();
    await act(async () => liberar());
    await waitFor(() => expect(mic.track.stop).toHaveBeenCalled());
    expect(mic.criados).toHaveLength(0);
    expect(mic.pendentes.size).toBe(0);
  });

  it("permissão negada (NotAllowedError) mostra 'Sem acesso ao microfone. Libere nas permissões do navegador.' e o botão volta a 'Ligar'", async () => {
    mic.getUserMedia.mockRejectedValueOnce(new DOMException("Permission denied", "NotAllowedError"));
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    expect(await screen.findByRole("alert")).toHaveTextContent(NEGADO);
    expect(ligar()).toBeInTheDocument();
    expect(mic.criados).toHaveLength(0); // sem permissão, nenhum AudioContext
    expect(mic.pendentes.size).toBe(0);
    expect(screen.queryByText(/Permission denied/)).toBeNull(); // a mensagem do navegador (em inglês) não aparece
  });

  it("negada depois de liberada (AudioContext falha com a faixa aberta): a faixa é parada e a mensagem aparece", async () => {
    class Quebrado {
      constructor() {
        throw new DOMException("bloqueado", "NotAllowedError");
      }
    }
    vi.stubGlobal("AudioContext", Quebrado);
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    expect(await screen.findByRole("alert")).toHaveTextContent(NEGADO);
    expect(mic.track.stop).toHaveBeenCalled();
    expect(ligar()).toBeInTheDocument();
  });

  it("a faixa encerrada pelo sistema (permissão revogada) desliga o medidor e fecha o AudioContext", async () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    await waitFor(() => expect(mic.ouvintes.has("ended")).toBe(true));
    act(() => mic.ouvintes.get("ended")!());
    expect(await screen.findByRole("button", { name: "Ligar microfone" })).toBeInTheDocument();
    expect(mic.ctx.close).toHaveBeenCalled();
    expect(mic.pendentes.size).toBe(0);
  });

  it("sair pro fundo (aba escondida) desliga o microfone", async () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    const original = Object.getOwnPropertyDescriptor(document, "visibilityState");
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    try {
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
      expect(mic.track.stop).toHaveBeenCalled();
      expect(mic.ctx.close).toHaveBeenCalled();
      expect(ligar()).toBeInTheDocument();
    } finally {
      if (original) Object.defineProperty(document, "visibilityState", original);
      else Reflect.deleteProperty(document, "visibilityState");
    }
  });

  it("navegador sem microfone (sem mediaDevices) explica em pt-BR e não quebra", async () => {
    Reflect.deleteProperty(navigator, "mediaDevices");
    render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    expect(await screen.findByRole("alert")).toHaveTextContent("Este navegador não dá acesso ao microfone.");
    expect(ligar()).toBeInTheDocument();
  });

  it("o botão tem área ≥ 44 px e mostra 'grave', 'no alvo' ou 'agudo' em texto, não só cor", async () => {
    const casos: [number, string][] = [
      [GRAVE - 30, "grave"],
      [NO_MEIO, "no alvo"],
      [AGUDO + 40, "agudo"],
    ];
    for (const [hz, texto] of casos) {
      mic.estado.hz = hz;
      const { unmount } = render(<MedidorDeTom faixaHz={FAIXA} />);
      expect(ligar()).toHaveClass("min-h-toque");
      await userEvent.click(ligar());
      expect(screen.getByRole("button", { name: "Parar microfone" })).toHaveClass("min-h-toque");
      await waitFor(() => expect(mic.pendentes.size).toBe(1));
      mic.quadro();
      expect(screen.getByText(texto)).toBeInTheDocument();
      unmount();
    }
  });

  it("mostra a faixa do perfil em texto", () => {
    render(<MedidorDeTom faixaHz={FAIXA} />);
    expect(screen.getByText(`Faixa: ${GRAVE} a ${AGUDO} Hz`)).toBeInTheDocument();
  });

  it("nenhum texto visível nem nome acessível do medidor casa com o expoe", async () => {
    const { container } = render(<MedidorDeTom faixaHz={FAIXA} />);
    await userEvent.click(ligar());
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    mic.quadro();
    const textos = [container.textContent ?? "", ...within(container).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? "")];
    for (const t of textos) expect(expoe(t)).toBe(false);
    expect(container.innerHTML).not.toMatch(/pink|rosa|#f[0-9a-f]{2}c[0-9a-f]{2}/i);
  });
});

describe("item de voz aberto", () => {
  const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
  const itemTom = CATALOGO.itens.find((i) => i.alvo?.tipo === "tom")!;

  beforeEach(async () => {
    await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
    await gravarEstado("faseAtual", "etapa-quatro"); // a fase do exemplo com os itens de bloco
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(SEGUNDA);
  });
  afterEach(() => vi.useRealTimers());

  it("o item com alvo { tipo: 'tom' } mostra o medidor com a faixa do perfil, sem pedir o microfone, e o check", async () => {
    render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [`/item/${itemTom.id}`] })} />);
    const bloco = await screen.findByRole("region", { name: "Medidor de tom" });
    expect(within(bloco).getByText(`Faixa: ${GRAVE} a ${AGUDO} Hz`)).toBeInTheDocument();
    const titulos = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(titulos.slice(1, 3)).toEqual(["Pra que serve", "Medidor de tom"]);
    expect(await screen.findByRole("button", { name: `Marcar como feito: ${itemTom.nome}`, pressed: false })).toBeInTheDocument();
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });

  it("trocar de rota com o microfone ligado para as faixas e fecha o AudioContext", async () => {
    const router = createMemoryRouter(rotas, { initialEntries: ["/", `/item/${itemTom.id}`], initialIndex: 1 });
    render(<RouterProvider router={router} />);
    await userEvent.click(await screen.findByRole("button", { name: "Ligar microfone" }));
    await waitFor(() => expect(mic.pendentes.size).toBe(1));
    await act(() => router.navigate(-1));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(mic.track.stop).toHaveBeenCalled();
    expect(mic.ctx.close).toHaveBeenCalled();
    expect(mic.pendentes.size).toBe(0);
  });
});
