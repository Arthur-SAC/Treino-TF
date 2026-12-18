// A galeria com a partida dela: o card "Fotos de 16/12" e a gravação com a data da partida.
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: async (b: Blob) => b }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { semearPartida } from "@/dados/medicoes";
import { movimentoReduzido } from "../ui/ajuda";

beforeEach(async () => {
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  movimentoReduzido(true);
});
// Desmonta antes de restaurar: a tela ainda montada não pode chamar o createObjectURL de verdade.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("fotos da partida dela", () => {
  it("sem fotos, o Progresso oferece 'Fotos de 16/12' e grava com 2026-12-16", async () => {
    render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/progresso"] })} />);
    expect(await screen.findByText("Fotos de 16/12")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    await userEvent.upload(await screen.findByTestId("entrada-frente"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await waitFor(async () => expect((await db.fotos.toArray())[0]?.data).toBe("2026-12-16"));
  });
});
