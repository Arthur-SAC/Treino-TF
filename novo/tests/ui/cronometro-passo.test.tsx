import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { tocarSom } from "@/ui/som";
import { CronometroPasso } from "@/ui/CronometroPasso";
import { espiarVibracao, movimentoReduzido } from "./ajuda";

let vibrar: ReturnType<typeof espiarVibracao>;
let visivel = true;

function irProFundo(fundo: boolean) {
  visivel = !fundo;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 16, 9, 0, 0));
  vibrar = espiarVibracao();
  vi.mocked(tocarSom).mockClear();
  visivel = true;
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => (visivel ? "visible" : "hidden"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const andar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("<CronometroPasso>", () => {
  it("tocar inicia; mostra o tempo descendo; ⏸ pausa, ▶ retoma, ↺ zera de volta pra '▶ 2:00'", () => {
    render(<CronometroPasso segundos={120} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 2:00" }));
    expect(screen.getByRole("timer")).toHaveTextContent("2:00");
    andar(1000);
    expect(screen.getByRole("timer")).toHaveTextContent("1:59");
    andar(9000);
    expect(screen.getByRole("timer")).toHaveTextContent("1:50");

    const pausar = screen.getByRole("button", { name: "Pausar cronômetro" });
    for (const b of [pausar, screen.getByRole("button", { name: "Zerar cronômetro" })]) {
      expect(b.className).toContain("min-h-toque");
      expect(b.className).toContain("min-w-toque");
    }
    fireEvent.click(pausar);
    andar(30_000);
    expect(screen.getByRole("timer")).toHaveTextContent("1:50");

    const retomar = screen.getByRole("button", { name: "Retomar cronômetro" });
    expect(retomar.className).toContain("min-h-toque");
    fireEvent.click(retomar);
    andar(5000);
    expect(screen.getByRole("timer")).toHaveTextContent("1:45");

    fireEvent.click(screen.getByRole("button", { name: "Zerar cronômetro" }));
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.getByRole("button", { name: "Iniciar cronômetro de 2:00" })).toHaveTextContent("▶ 2:00");
  });

  it("no fim vibra [200, 100, 200] e chama tocarSom('descanso-fim') uma vez só, e não marca o item", () => {
    const onChange = vi.fn();
    render(
      <div onChange={onChange}>
        <CronometroPasso segundos={20} />
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    andar(19_750);
    expect(vibrar).not.toHaveBeenCalled();
    andar(250);
    expect(screen.getByText("Pronto")).toBeInTheDocument();
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(vibrar).toHaveBeenCalledWith([200, 100, 200]);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledWith("descanso-fim");
    andar(10_000);
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("voltando do fundo (visibilitychange) depois do fim, mostra 'Pronto' e não vibra de novo se já vibrou; se passou mais de 10 s do fim, não vibra nem toca", () => {
    const { unmount } = render(<CronometroPasso segundos={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    andar(20_000);
    expect(vibrar).toHaveBeenCalledTimes(1);
    irProFundo(true);
    andar(5000);
    irProFundo(false);
    expect(screen.getByText("Pronto")).toBeInTheDocument();
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    unmount();

    vibrar.mockClear();
    vi.mocked(tocarSom).mockClear();
    render(<CronometroPasso segundos={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    irProFundo(true);
    andar(40_000); // acabou há 20 s, com a tela no fundo
    expect(vibrar).not.toHaveBeenCalled();
    irProFundo(false);
    expect(screen.getByText("Pronto")).toBeInTheDocument();
    expect(vibrar).not.toHaveBeenCalled();
    expect(tocarSom).not.toHaveBeenCalled();
  });

  it("voltando do fundo até 10 s depois do fim, vibra e toca uma vez", () => {
    render(<CronometroPasso segundos={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    irProFundo(true);
    andar(25_000);
    irProFundo(false);
    expect(screen.getByText("Pronto")).toBeInTheDocument();
    expect(vibrar).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledTimes(1);
  });

  it("com movimento reduzido não anima (sem transform)", () => {
    movimentoReduzido(true);
    const { container } = render(<CronometroPasso segundos={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    andar(20_000);
    for (const el of Array.from(container.querySelectorAll<HTMLElement>("*"))) {
      expect(el.style.transform === "" || el.style.transform === "none").toBe(true);
    }
  });

  it("desmontar para o relógio (sair da tela zera)", () => {
    const { unmount } = render(<CronometroPasso segundos={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar cronômetro de 0:20" }));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
