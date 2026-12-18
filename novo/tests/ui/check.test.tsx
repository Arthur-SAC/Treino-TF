import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { Check } from "@/ui/Check";
import { tocarSom } from "@/ui/som";

const tocar = vi.mocked(tocarSom);

// Trava de toque duplo lê performance.now(): o relógio fica na mão do teste, sem depender do tempo real.
function relogioFalso(inicio: number) {
  let agora = inicio;
  vi.spyOn(performance, "now").mockImplementation(() => agora);
  return { andar: (ms: number) => void (agora += ms) };
}

describe("<Check>", () => {
  let vibrate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    tocar.mockClear();
    vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true, writable: true });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toque marca uma vez e chama onChange(true)", async () => {
    const onChange = vi.fn();
    render(<Check feito={false} onChange={onChange} rotulo="Café" />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Café" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("toque duplo em menos de 300 ms conta como um só (relógio controlado)", () => {
    const relogio = relogioFalso(1000);
    const onChange = vi.fn();
    const { rerender } = render(<Check feito={false} onChange={onChange} rotulo="Café" />);
    const el = screen.getByRole("checkbox");
    fireEvent.click(el);
    rerender(<Check feito onChange={onChange} rotulo="Café" />);
    relogio.andar(299);
    fireEvent.click(el);
    expect(onChange.mock.calls).toEqual([[true]]);
  });

  it("a partir de 300 ms o toque seguinte vale de novo (relógio controlado)", () => {
    const relogio = relogioFalso(1000);
    const onChange = vi.fn();
    const { rerender } = render(<Check feito={false} onChange={onChange} rotulo="Café" />);
    const el = screen.getByRole("checkbox");
    fireEvent.click(el);
    rerender(<Check feito onChange={onChange} rotulo="Café" />);
    relogio.andar(300);
    fireEvent.click(el);
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it("toque num check feito desmarca (onChange(false))", async () => {
    const onChange = vi.fn();
    render(<Check feito onChange={onChange} rotulo="Café" />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("tem papel checkbox, aria-checked e área mínima de 44 px", () => {
    const { rerender } = render(<Check feito={false} onChange={() => {}} rotulo="Café" />);
    const el = screen.getByRole("checkbox", { name: "Café" });
    expect(el.tagName).toBe("BUTTON");
    expect(el).toHaveAttribute("role", "checkbox");
    expect(el).toHaveAttribute("aria-checked", "false");
    expect(el.className).toMatch(/min-h-toque/);
    expect(el.className).toMatch(/min-w-toque/);
    rerender(<Check feito onChange={() => {}} rotulo="Café" />);
    expect(el).toHaveAttribute("aria-checked", "true");
  });

  it("vibra ao marcar quando navigator.vibrate existe", async () => {
    render(<Check feito={false} onChange={() => {}} rotulo="Café" />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(vibrate).toHaveBeenCalledWith(15);
  });

  it("não vibra ao desmarcar e não lança sem navigator.vibrate", async () => {
    const { unmount } = render(<Check feito onChange={() => {}} rotulo="Café" />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(vibrate).not.toHaveBeenCalled();
    unmount();
    Object.defineProperty(navigator, "vibrate", { value: undefined, configurable: true, writable: true });
    const onChange = vi.fn();
    render(<Check feito={false} onChange={onChange} rotulo="Café" />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("marcar toca 'check'; desmarcar não toca; som={null} não toca; som='serie' toca 'serie'", async () => {
    const r1 = render(<Check feito={false} onChange={() => {}} rotulo="A" />);
    await userEvent.click(screen.getByRole("checkbox", { name: "A" }));
    expect(tocar.mock.calls).toEqual([["check"]]);
    r1.unmount();

    tocar.mockClear();
    const r2 = render(<Check feito onChange={() => {}} rotulo="B" />);
    await userEvent.click(screen.getByRole("checkbox", { name: "B" }));
    expect(tocar).not.toHaveBeenCalled();
    r2.unmount();

    const r3 = render(<Check feito={false} onChange={() => {}} rotulo="C" som={null} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "C" }));
    expect(tocar).not.toHaveBeenCalled();
    r3.unmount();

    render(<Check feito={false} onChange={() => {}} rotulo="D" som="serie" />);
    await userEvent.click(screen.getByRole("checkbox", { name: "D" }));
    expect(tocar.mock.calls).toEqual([["serie"]]);
  });

  it("o toque ignorado pela trava não toca som nem vibra", () => {
    const relogio = relogioFalso(5000);
    render(<Check feito={false} onChange={() => {}} rotulo="Café" />);
    const el = screen.getByRole("checkbox");
    fireEvent.click(el);
    relogio.andar(50);
    fireEvent.click(el);
    expect(tocar).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });
  it("aparência de botão: texto muda entre marcar e desfazer, com a mesma trava e o mesmo som", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Check feito={false} onChange={onChange} rotulo="Café" aparencia="botao" textos={{ marcar: "Marcar como feito", desmarcar: "Desfazer" }} />,
    );
    const botao = screen.getByRole("button", { name: "Marcar como feito: Café" });
    expect(botao).toHaveTextContent("Marcar como feito");
    expect(botao).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(botao);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(tocar).toHaveBeenCalledWith("check");
    rerender(
      <Check feito onChange={onChange} rotulo="Café" aparencia="botao" textos={{ marcar: "Marcar como feito", desmarcar: "Desfazer" }} />,
    );
    // Nome acessível fixo; o estado vem do aria-pressed, o texto visível muda pra "Desfazer".
    const desfazer = screen.getByRole("button", { name: "Marcar como feito: Café", pressed: true });
    expect(desfazer).toBe(botao);
    expect(desfazer).toHaveTextContent("Desfazer");
    expect(desfazer).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
