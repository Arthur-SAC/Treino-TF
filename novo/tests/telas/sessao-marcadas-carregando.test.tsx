// M8: a conclusão decide a festa e o "já marcado" mesmo quando as marcações do dia ainda não
// chegaram do banco (o hook devolve `undefined` enquanto carrega). Aqui elas nunca chegam.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
vi.mock("@/dados/marcacoes", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/dados/marcacoes")>();
  return {
    ...real,
    useMarcacoesOtimistas: (data: string) => ({ ...real.useMarcacoesOtimistas(data), marcadas: undefined }),
  };
});

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { marcar } from "@/dados/marcacoes";
import { dataDeISO } from "@/rotina/data";
import { itensDoDia } from "@/rotina/do-dia";
import { rotuloPeriodo } from "@/rotina/fim-de-semana";

const SEGUNDA = "2026-12-14";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${SEGUNDA}T17:00:00`));
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const item = CATALOGO.itens.find((i) => i.id === "treino-pernas-seg")!;
const fechado = `${rotuloPeriodo(item.periodo, SEGUNDA)} fechado`;

async function marcarRestoDaTarde(incluindoOTreino: boolean) {
  const doDia = itensDoDia(CATALOGO, "etapa-um", dataDeISO(SEGUNDA));
  for (const i of doDia[item.periodo]) if (incluindoOTreino || i.id !== item.id) await marcar(i.id, SEGUNDA);
}

async function concluirComUma() {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/treino/pernas-seg"] })} />);
  await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ })).toHaveLength(6));
  const linha = screen.getByTestId("linha-dobra-sentada-0");
  fireEvent.change(within(linha).getByLabelText(/^repetições/), { target: { value: "10" } });
  await waitFor(async () => expect((await db.series.toArray()).some((s) => s.reps === 10)).toBe(true));
  fireEvent.click(within(linha).getByRole("checkbox"));
  await waitFor(() => expect(within(linha).getByRole("checkbox")).toHaveAttribute("aria-checked", "true"));
  fireEvent.click(screen.getByRole("button", { name: "Terminar treino" }));
  fireEvent.click(await screen.findByRole("button", { name: "Terminar assim mesmo" }));
  await screen.findByText("Treino concluído");
}

describe("sessão: concluir com as marcações do dia ainda carregando", () => {
  it("o resto da tarde feito: comemora mesmo assim (lê as marcações do banco)", async () => {
    await marcarRestoDaTarde(false);
    await concluirComUma();
    expect(await screen.findByText(fechado)).toBeInTheDocument();
    await waitFor(async () => expect(await db.marcacoes.get(`${item.id}@${SEGUNDA}`)).toBeDefined());
  });

  it("o treino já marcado: não marca de novo nem comemora", async () => {
    await marcarRestoDaTarde(true);
    const marcarEspia = vi.spyOn(db.marcacoes, "put");
    await concluirComUma();
    expect(screen.queryByText(fechado)).toBeNull();
    expect(marcarEspia).not.toHaveBeenCalled();
  });
});
