import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { tocarSom } from "@/ui/som";
import { pausarContagem, retomarContagem } from "@/rotina/contagem";
import { iniciarDescanso, type Descanso } from "@/treino/descanso";
import { BarraDescanso, POSICAO_DESCANSO, RESERVA_DESCANSO } from "@/treino/BarraDescanso";
import { espiarVibracao, movimentoReduzido } from "../ui/ajuda";

let vibrar: ReturnType<typeof espiarVibracao>;
let visivel = true;
const origem = { prescricao: "prensa", ordem: 0 };

function irProFundo(fundo: boolean) {
  visivel = !fundo;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}
const andar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** Dono do estado, como a sessão vai ser: pausa/retoma pela contagem. */
function ComDono({ segundos, onAcabou = () => {}, onPular = () => {} }: { segundos: number; onAcabou?: () => void; onPular?: () => void }) {
  const [d, setD] = useState<Descanso | null>(() => iniciarDescanso(Date.now(), segundos, origem));
  return (
    <BarraDescanso
      descanso={d}
      onPausar={() => setD((x) => x && pausarContagem(x, Date.now()))}
      onRetomar={() => setD((x) => x && retomarContagem(x, Date.now()))}
      onPular={onPular}
      onAcabou={onAcabou}
    />
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 17, 17, 0, 0));
  vibrar = espiarVibracao();
  vi.mocked(tocarSom).mockClear();
  visivel = true;
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => (visivel ? "visible" : "hidden"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("<BarraDescanso>", () => {
  it("sem descanso não mostra nada", () => {
    const { container } = render(<BarraDescanso descanso={null} onPausar={() => {}} onRetomar={() => {}} onPular={() => {}} onAcabou={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("mostra 'Descanso 1:30' e desce pelo relógio", () => {
    render(<ComDono segundos={90} />);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso 1:30");
    andar(6000);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso 1:24");
  });

  it("vibra [200, 100, 200] e toca 'descanso-fim' uma vez no fim e chama onAcabou", () => {
    const onAcabou = vi.fn();
    render(<ComDono segundos={20} onAcabou={onAcabou} />);
    andar(19_750);
    expect(vibrar).not.toHaveBeenCalled();
    expect(onAcabou).not.toHaveBeenCalled();
    andar(250);
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(vibrar).toHaveBeenCalledWith([200, 100, 200]);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledWith("descanso-fim");
    expect(onAcabou).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso acabou");
    andar(10_000);
    irProFundo(true);
    irProFundo(false);
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    expect(onAcabou).toHaveBeenCalledTimes(1);
  });

  it("ao voltar do segundo plano (visibilitychange) com mais de 10 s de atraso, não vibra, não toca e mostra 'Descanso acabou'", () => {
    const onAcabou = vi.fn();
    render(<ComDono segundos={20} onAcabou={onAcabou} />);
    irProFundo(true);
    andar(40_000); // acabou há 20 s, com a tela apagada
    expect(vibrar).not.toHaveBeenCalled();
    irProFundo(false);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso acabou");
    expect(vibrar).not.toHaveBeenCalled();
    expect(tocarSom).not.toHaveBeenCalled();
    expect(onAcabou).toHaveBeenCalledTimes(1); // B30: o fim atrasado também avisa o dono
  });

  it("ao voltar do segundo plano até 10 s depois do fim, vibra e toca uma vez", () => {
    render(<ComDono segundos={20} />);
    irProFundo(true);
    andar(25_000);
    irProFundo(false);
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledTimes(1);
  });

  it("ao voltar do fundo no meio do descanso, o tempo vem do horário de fim, não de ticks", () => {
    render(<ComDono segundos={90} />);
    irProFundo(true);
    // Fundo: o navegador segura os timers; só o relógio anda.
    act(() => vi.setSystemTime(Date.now() + 60_000));
    irProFundo(false);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso 0:30");
  });

  it("Pular chama onPular, não vibra e não toca", () => {
    const onPular = vi.fn();
    render(<ComDono segundos={20} onPular={onPular} />);
    fireEvent.click(screen.getByRole("button", { name: "Pular descanso" }));
    expect(onPular).toHaveBeenCalledTimes(1);
    expect(vibrar).not.toHaveBeenCalled();
    expect(tocarSom).not.toHaveBeenCalled();
  });

  it("⏸ vira ▶ e o número para", () => {
    render(<ComDono segundos={90} />);
    andar(10_000);
    fireEvent.click(screen.getByRole("button", { name: "Pausar descanso" }));
    const retomar = screen.getByRole("button", { name: "Retomar descanso" });
    expect(retomar).toHaveTextContent("▶");
    expect(screen.queryByRole("button", { name: "Pausar descanso" })).toBeNull();
    andar(30_000);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso 1:20");
    fireEvent.click(retomar);
    andar(5000);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso 1:15");
    expect(screen.getByRole("button", { name: "Pausar descanso" })).toHaveTextContent("⏸");
  });

  it("⏸ tocado logo depois do fim real (antes do próximo tick) não engole o aviso: vibra, toca e chama onAcabou uma vez", () => {
    const onAcabou = vi.fn();
    render(<ComDono segundos={20} onAcabou={onAcabou} />);
    andar(19_750); // último tick antes do fim: ainda mostra 0:01
    expect(screen.getByRole("button", { name: "Pausar descanso" })).toBeInTheDocument();
    act(() => vi.setSystemTime(Date.now() + 400)); // o fim passou, o tick de 250 ms ainda não veio
    fireEvent.click(screen.getByRole("button", { name: "Pausar descanso" }));
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledWith("descanso-fim");
    expect(onAcabou).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Descanso acabou");
    andar(1000);
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(onAcabou).toHaveBeenCalledTimes(1);
  });

  it("tem aria-live='polite' e botões com 44 px", () => {
    render(<ComDono segundos={90} />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("timer")).toHaveAttribute("aria-live", "off"); // o número não é lido a cada segundo
    for (const b of screen.getAllByRole("button")) {
      expect(b.className).toContain("min-h-toque");
      expect(b.className).toContain("min-w-toque");
    }
  });

  it("fica na escada de camadas (z abaixo de 55) e a posição vem da constante exportada", () => {
    const { container } = render(<ComDono segundos={90} />);
    const barra = container.firstElementChild as HTMLElement;
    expect(barra.className).toContain("fixed");
    for (const cls of POSICAO_DESCANSO.split(" ")) expect(barra.className).toContain(cls);
    const z = /(?:^|\s)z-\[?(\d+)\]?(?:\s|$)/.exec(barra.className);
    expect(z).not.toBeNull();
    expect(Number(z![1])).toBeGreaterThan(40);
    expect(Number(z![1])).toBeLessThan(55);
    expect(RESERVA_DESCANSO).toMatch(/^pb-/);
  });

  it("com movimento reduzido a barra de progresso não tem transição", () => {
    movimentoReduzido(true);
    render(<ComDono segundos={90} />);
    expect(screen.getByRole("progressbar").className).not.toMatch(/transition/);
  });

  it("desmontar para o relógio", () => {
    const { unmount } = render(<ComDono segundos={90} />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
