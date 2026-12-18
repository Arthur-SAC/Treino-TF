// /ajustes com o perfil dela: as academias dela, na ordem, e a quarta como dia de medir padrão.
import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { semearPartida } from "@/dados/medicoes";

beforeEach(async () => {
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 21, 9, 0, 0)); // segunda: fora do dia de medir
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar() {
  const router = createMemoryRouter(rotas, { initialEntries: ["/ajustes"] });
  render(<RouterProvider router={router} />);
}

describe("/ajustes dela", () => {
  it("academias: Jardins e Siqueira, nessa ordem, com Jardins marcada", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Academia" });
    expect(within(sec).getAllByRole("button").map((b) => b.textContent)).toEqual(["Jardins", "Siqueira"]);
    await waitFor(() => expect(within(sec).getByRole("button", { name: "Jardins" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("o dia de medir padrão é a quarta", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Dia de medir" });
    await waitFor(() => expect(within(sec).getByRole("button", { name: "qua" })).toHaveAttribute("aria-pressed", "true"));
    expect(await within(sec).findByText(/^Próxima: quarta, 23\/12 /)).toBeInTheDocument();
  });
});
