import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { semPontoFinal } from "@/ui/texto";

const ITEM = "alongar-cedo"; // item com instrução completa
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("item aberto", () => {
  it("item aberto mostra o quanto como etiqueta abaixo do nome e não como seção", async () => {
    montar(`/item/${ITEM}`);
    const instrucao = CATALOGO.instrucoes[CATALOGO.itens.find((i) => i.id === ITEM)!.instrucao];
    const nome = await screen.findByRole("heading", { level: 1 });
    const resumo = screen.getByRole("list", { name: "Resumo" });
    // a etiqueta vem logo depois do nome, junto do chip do atributo
    expect(nome.nextElementSibling).toBe(resumo);
    const chips = within(resumo).getAllByRole("listitem");
    expect(chips[0].textContent).toBe(semPontoFinal(instrucao.quanto));
    expect(within(resumo).getByTestId("chip-atributo")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Quanto" })).toBeNull();
    expect(screen.queryByText("Quanto")).toBeNull();
  });

  it("o corpo é a instrução completa: seções na ordem e cronômetro nos passos com espera", async () => {
    montar(`/item/${ITEM}`);
    const titulos = (await screen.findAllByRole("heading")).slice(1).map((h) => h.textContent);
    expect(titulos[0]).toBe("Pra que serve");
    expect(titulos).toContain("Passo a passo");
    // O exemplo dá espera de 0:45 aos dois primeiros passos; o terceiro não tem.
    expect(screen.getAllByRole("button", { name: "Iniciar cronômetro de 0:45" })).toHaveLength(2);
    const passos = within(screen.getByRole("heading", { name: "Passo a passo" }).parentElement!).getAllByRole("listitem");
    expect(passos).toHaveLength(3);
    expect(within(passos[2]).queryByRole("button", { name: /Iniciar cronômetro/ })).toBeNull();
  });
});
