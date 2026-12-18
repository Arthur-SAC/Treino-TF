import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BarraProgresso } from "@/ui/BarraProgresso";
import { COR_ATRIBUTO } from "@/ui/tema";
import { movimentoReduzido } from "./ajuda";

afterEach(() => vi.restoreAllMocks());

describe("<BarraProgresso>", () => {
  it("barra: 0,123 vira aria-valuenow 12; 1,7 vira 100; -1 vira 0", () => {
    const { rerender } = render(<BarraProgresso valor={0.123} rotulo="Etapa um" />);
    const barra = screen.getByRole("progressbar", { name: "Etapa um" });
    expect(barra).toHaveAttribute("aria-valuenow", "12");
    expect(barra).toHaveAttribute("aria-valuemin", "0");
    expect(barra).toHaveAttribute("aria-valuemax", "100");
    rerender(<BarraProgresso valor={1.7} rotulo="Etapa um" />);
    expect(barra).toHaveAttribute("aria-valuenow", "100");
    rerender(<BarraProgresso valor={-1} rotulo="Etapa um" />);
    expect(barra).toHaveAttribute("aria-valuenow", "0");
    rerender(<BarraProgresso valor={0.29} rotulo="Etapa um" />);
    expect(barra).toHaveAttribute("aria-valuenow", "29");
    rerender(<BarraProgresso valor={Number.NaN} rotulo="Etapa um" />);
    expect(barra).toHaveAttribute("aria-valuenow", "0");
  });

  it("trilho e cor vêm dos tokens; cor do atributo pinta o preenchimento", () => {
    const { rerender } = render(<BarraProgresso valor={0.5} rotulo="Base" />);
    const barra = screen.getByRole("progressbar", { name: "Base" });
    expect(barra.className).toContain("bg-trilho");
    const cheio = barra.firstElementChild as HTMLElement;
    expect(cheio.className).toContain("bg-acao");
    rerender(<BarraProgresso valor={0.5} rotulo="Base" cor={COR_ATRIBUTO.musgo} />);
    expect(cheio.className).not.toContain("bg-acao");
    expect(cheio.style.backgroundColor).not.toBe("");
  });

  it("com movimento reduzido já nasce na largura certa", () => {
    movimentoReduzido(true);
    render(<BarraProgresso valor={0.4} rotulo="Base" />);
    const cheio = screen.getByRole("progressbar").firstElementChild as HTMLElement;
    expect(cheio.style.width).toBe("40%");
  });
});
