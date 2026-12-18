import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
// Nenhum exercício real tem notaAcademia ainda (B17): fixture com a nota só da Norte.
vi.mock("@/catalogo", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/catalogo")>();
  return {
    ...real,
    CATALOGO: {
      ...real.CATALOGO,
      exercicios: real.CATALOGO.exercicios.map((e) =>
        e.id === "elevacao-maquina" ? { ...e, notaAcademia: { norte: "pino 4, encosto na altura da cintura" } } : e,
      ),
    },
  };
});

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { NOME_ACADEMIA, salvarAcademia } from "@/dados/academia";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 14, 9, 0, 0)); // antes da primeira medição agendada: sem a trava
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho: string) {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
}

describe("nota da academia", () => {
  it("mostra 'Na Norte:' com o texto quando a academia atual tem nota", async () => {
    await salvarAcademia("norte");
    montar("/exercicio/elevacao-maquina");
    expect(await screen.findByText(`Na ${NOME_ACADEMIA.norte}:`)).toBeInTheDocument();
    expect(screen.getByText(/pino 4, encosto/)).toBeInTheDocument();
  });

  it("não mostra a nota da Norte quando a academia atual é a Sul", async () => {
    await salvarAcademia("sul");
    montar("/exercicio/elevacao-maquina");
    await screen.findByText(/Última vez/);
    expect(screen.queryByText(/pino 4/)).toBeNull();
    expect(screen.queryByText(/^Na /)).toBeNull();
  });
});
