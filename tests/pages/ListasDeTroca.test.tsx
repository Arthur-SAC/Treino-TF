import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ListasDeTroca } from "../../src/pages/path/ListasDeTroca";
import { LISTAS_DE_TROCA } from "../../src/lib/listas-de-troca";
import { EXPOE } from "../../src/lib/discricao";

describe("ListasDeTroca", () => {
  it("lista os 5 grupos e cada item com a grama", () => {
    render(<MemoryRouter><ListasDeTroca /></MemoryRouter>);
    for (const g of ["Proteína magra", "Proteína gorda", "Carboidrato", "Gordura", "Fruta"]) {
      expect(screen.getByRole("heading", { name: g })).toBeInTheDocument();
    }
    const itens = screen.getAllByRole("listitem");
    expect(itens).toHaveLength(LISTAS_DE_TROCA.length);
    for (const li of itens) expect(li.textContent).toMatch(/\d+ ?(g|ml)/);
  });

  it("mostra a medida caseira e não expõe a transição", () => {
    const { container } = render(<MemoryRouter><ListasDeTroca /></MemoryRouter>);
    expect(screen.getByText(/4 colheres de sopa cheias/)).toBeInTheDocument();
    expect(EXPOE.test(container.textContent ?? "")).toBe(false);
  });
});
