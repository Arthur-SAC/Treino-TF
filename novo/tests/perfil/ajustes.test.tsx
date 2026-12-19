// /ajustes com o perfil dela: as academias dela, na ordem, e a quarta como dia de medir padrão.
import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { semearPartida } from "@/dados/medicoes";
import { PERFIL } from "@perfil";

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
  it("academias: Academia 1 e Academia 2, nessa ordem, com a 1 marcada", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Academia" });
    expect(within(sec).getAllByRole("button").map((b) => b.textContent)).toEqual(["Academia 1", "Academia 2"]);
    await waitFor(() => expect(within(sec).getByRole("button", { name: "Academia 1" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("o dia de medir padrão é a quarta", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Dia de medir" });
    await waitFor(() => expect(within(sec).getByRole("button", { name: "qua" })).toHaveAttribute("aria-pressed", "true"));
    expect(await within(sec).findByText(/^Próxima: quarta, 23\/12 /)).toBeInTheDocument();
  });

  it("lembretes: água e lanche ligados (Task 6: os itens existem); PC e leitura sem campo de hora", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Lembretes" });
    for (const nome of ["Água", "Lanche antes do treino"]) {
      const chave = await within(sec).findByRole("switch", { name: nome });
      await waitFor(() => expect(chave).toHaveAttribute("aria-checked", "true"));
      expect(chave).not.toBeDisabled();
    }
    expect(within(sec).queryByText("Chega com o cardápio.")).toBeNull();
    expect(await within(sec).findByLabelText("Hora: Lanche antes do treino")).toHaveValue(PERFIL.lembretes!.padrao.porTipo.lanchar.hora);
    expect(within(sec).queryByLabelText("Hora: PC")).toBeNull();
    expect(within(sec).queryByLabelText("Hora: Leitura")).toBeNull();
    expect(within(sec).getAllByText(/segue a rampa do sono$/)).toHaveLength(2);
  });

  it("lembretes: a hora mostrada sem ajuste é a do perfil (treino) e a da sexta vem escrita", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Lembretes" });
    expect(await within(sec).findByLabelText("Hora: Treino")).toHaveValue(PERFIL.lembretes!.padrao.porTipo.treino.hora);
    expect(within(sec).getByText(`Na sexta: ${PERFIL.lembretes!.horaPorDia!.treino![5]}.`)).toBeInTheDocument();
  });

  // Revisão da E6: a tela diz o que o planejador faz (manhã só seg–sex; água junto da pausa nos dias de pausa).
  it("lembretes: a manhã diz 'só de segunda a sexta' e a água diz que vai junto da pausa", async () => {
    montar();
    const sec = await screen.findByRole("region", { name: "Lembretes" });
    expect(await within(sec).findByText("Só de segunda a sexta.")).toBeInTheDocument();
    expect(within(sec).getByText("De segunda a sexta, vai junto no aviso da pausa, no intervalo da pausa; no sábado e no domingo, toca sozinha.")).toBeInTheDocument();
  });
});
