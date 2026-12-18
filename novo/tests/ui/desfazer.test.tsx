import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { Check } from "@/ui/Check";
import { ProvedorDesfazer, useDesfazer } from "@/ui/Desfazer";
import { usaMovimentoReduzido } from "@/ui/movimento";

function Tela() {
  const [feito, setFeito] = useState(false);
  const { avisar } = useDesfazer();
  return (
    <Check
      feito={feito}
      rotulo="Café"
      onChange={(f) => {
        setFeito(f);
        if (f) avisar("Café feito", () => setFeito(false));
      }}
    />
  );
}

function montar() {
  render(
    <ProvedorDesfazer>
      <Tela />
    </ProvedorDesfazer>,
  );
  return screen.getByRole("checkbox", { name: "Café" });
}

describe("desfazer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("marcar mostra 'Desfazer' e tocar nele reverte", () => {
    const check = montar();
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Café feito")).toBeInTheDocument();
    const botao = screen.getByRole("button", { name: "Desfazer" });
    expect(botao.className).toMatch(/min-h-toque/);
    fireEvent.click(botao);
    expect(check).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
  });

  it("o toast some depois de 5 s", () => {
    const check = montar();
    fireEvent.click(check);
    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
    expect(check).toHaveAttribute("aria-checked", "true");
  });

  it("depois que o toast some, o check ainda desmarca direto", () => {
    const check = montar();
    fireEvent.click(check);
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-checked", "false");
  });

  it("um aviso novo troca o anterior e reinicia os 5 s", () => {
    const desfazer1 = vi.fn();
    const desfazer2 = vi.fn();
    const { result } = renderHook(() => useDesfazer(), { wrapper: ProvedorDesfazer });
    act(() => result.current.avisar("Um", desfazer1));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    act(() => result.current.avisar("Dois", desfazer2));
    expect(screen.queryByText("Um")).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(desfazer2).toHaveBeenCalledTimes(1);
    expect(desfazer1).not.toHaveBeenCalled();
  });

  it("tocar duas vezes em Desfazer só desfaz uma", () => {
    const desfazer = vi.fn();
    const { result } = renderHook(() => useDesfazer(), { wrapper: ProvedorDesfazer });
    act(() => result.current.avisar("Um", desfazer));
    const botao = screen.getByRole("button", { name: "Desfazer" });
    fireEvent.click(botao);
    fireEvent.click(botao);
    expect(desfazer).toHaveBeenCalledTimes(1);
  });

  it("com prefers-reduced-motion, usaMovimentoReduzido() é true", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn((q: string) => ({
      matches: q.includes("prefers-reduced-motion: reduce"),
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      expect(usaMovimentoReduzido()).toBe(true);
    } finally {
      window.matchMedia = original;
    }
    expect(usaMovimentoReduzido()).toBe(false);
  });

  it("aviso sem desfazer (erro) mostra o texto e nenhum botão", () => {
    let avisar: ReturnType<typeof useDesfazer>["avisar"] = () => {};
    function Gancho() {
      avisar = useDesfazer().avisar;
      return null;
    }
    render(
      <ProvedorDesfazer>
        <Gancho />
      </ProvedorDesfazer>,
    );
    act(() => avisar("Não deu pra salvar. Tenta de novo."));
    expect(screen.getByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });
});
