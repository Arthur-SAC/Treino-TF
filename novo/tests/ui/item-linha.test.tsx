import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { ItemLinha } from "@/ui/ItemLinha";
import type { ItemRotina } from "@/catalogo/tipos";

const item: ItemRotina = {
  id: "manha",
  nome: "Café da manhã",
  resumo: "Ovos e fruta",
  periodo: "cedo",
  dias: [1, 2, 3, 4, 5],
  instrucao: "i-manha",
  atributo: "prato",
};

function montar(feito = false) {
  const onMarcar = vi.fn();
  const onAbrir = vi.fn();
  render(<ItemLinha item={item} feito={feito} onMarcar={onMarcar} onAbrir={onAbrir} />);
  return { onMarcar, onAbrir };
}

describe("<ItemLinha>", () => {
  it("tocar no nome ou na seta abre e não marca", async () => {
    const { onMarcar, onAbrir } = montar();
    await userEvent.click(screen.getByText("Café da manhã"));
    await userEvent.click(screen.getByText("Ovos e fruta"));
    await userEvent.click(screen.getByTestId("seta"));
    expect(onAbrir).toHaveBeenCalledTimes(3);
    expect(onMarcar).not.toHaveBeenCalled();
  });

  it("tocar no check marca e não abre", async () => {
    const { onMarcar, onAbrir } = montar();
    await userEvent.click(screen.getByRole("checkbox", { name: "Café da manhã" }));
    expect(onMarcar).toHaveBeenCalledWith(true);
    expect(onAbrir).not.toHaveBeenCalled();
  });

  it("feito: check marcado e o check desmarca", async () => {
    const { onMarcar } = montar(true);
    const check = screen.getByRole("checkbox", { name: "Café da manhã" });
    expect(check).toHaveAttribute("aria-checked", "true");
    await userEvent.click(check);
    expect(onMarcar).toHaveBeenCalledWith(false);
  });

  it("a área que abre é um botão com nome e área mínima de 44 px", () => {
    montar();
    const abrir = screen.getByRole("button", { name: /Abrir Café da manhã/ });
    expect(abrir.className).toMatch(/min-h-toque/);
  });
});
