import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";

const SEGUNDA = new Date(2026, 11, 14, 17, 0, 0);

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("item de treino abre a sessão", () => {
  it("na segunda, tocar no nome 'Treino · Pernas A' abre a sessão e não marca", async () => {
    const user = userEvent.setup();
    const router = montar();
    await user.click(await screen.findByText("Treino · Pernas A"));
    await waitFor(() => expect(router.state.location.pathname).toBe("/treino/pernas-seg"));
    expect(await db.marcacoes.count()).toBe(0);
  });

  it("o check do item na lista continua marcando direto (gesto explícito)", async () => {
    const user = userEvent.setup();
    const router = montar();
    await user.click(await screen.findByRole("checkbox", { name: "Treino · Pernas A" }));
    await waitFor(async () => expect(await db.marcacoes.count()).toBe(1));
    expect(router.state.location.pathname).toBe("/");
  });

  it("/item/treino-pernas-seg mostra 'Abrir o treino' no lugar de 'Marcar como feito'", async () => {
    const user = userEvent.setup();
    const router = montar("/item/treino-pernas-seg");
    const botao = await screen.findByRole("button", { name: "Abrir o treino" });
    expect(screen.queryByRole("button", { name: /Marcar como feito/ })).toBeNull();
    await user.click(botao);
    await waitFor(() => expect(router.state.location.pathname).toBe("/treino/pernas-seg"));
    expect(await db.marcacoes.count()).toBe(0);
  });

  it("item sem alvo segue com 'Marcar como feito'", async () => {
    montar("/item/manha");
    expect(await screen.findByRole("button", { name: /Marcar como feito/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Abrir o treino" })).toBeNull();
  });
});
