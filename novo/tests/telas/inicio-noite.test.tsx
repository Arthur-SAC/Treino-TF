import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { PERFIL } from "@perfil";

// E6, Task 14c (G9): os itens do período de antes de dormir (o da noite livre) marcados entre 00:00 e 04:00 contam pra
// noite anterior, no Início e no item aberto. O resto do dia segue o calendário. Exemplo: "Apagar a luz" é da véspera
// (domingo a quinta), no período "noite"; "Chá da manhã" é do primeiro período, todo dia.
const NOITE = PERFIL.periodos.noiteLivre;
const CEDO = PERFIL.periodos.ids[0];
const SEXTA_0030 = new Date(2026, 11, 18, 0, 30); // ainda a noite de quinta (17/12)
const QUINTA = "2026-12-17";
const SEXTA = "2026-12-18";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEXTA_0030);
});
afterEach(() => vi.useRealTimers());

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

const ids = async () => (await db.marcacoes.toArray()).map((m) => m.id).sort();

describe("a noite que passa da meia-noite", () => {
  it("às 00:30 da sexta, o Início mostra a noite de quinta: 'Apagar a luz' aparece e marca na quinta", async () => {
    montar();
    const noite = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    // Sexta à noite seria "Noite livre", sem o item da véspera: o card é o da noite de quinta.
    expect(within(noite).queryByText("Noite livre")).toBeNull();
    await userEvent.click(within(noite).getByRole("checkbox", { name: "Apagar a luz", checked: false }));
    await vi.waitFor(async () => expect(await ids()).toEqual([`apagar-luz@${QUINTA}`]));
    expect(await within(noite).findByRole("checkbox", { name: "Apagar a luz", checked: true })).toBeInTheDocument();
  });

  it("segunda às 00:30, marcar no Início cai no domingo (a noite de domingo), com o rótulo do fim de semana", async () => {
    vi.setSystemTime(new Date(2026, 11, 14, 0, 30));
    montar();
    // O card é o da noite de domingo: rótulo de fim de semana, não o de dia útil.
    const noite = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.fimDeSemana[NOITE] });
    await userEvent.click(within(noite).getByRole("checkbox", { name: "Apagar a luz", checked: false }));
    await vi.waitFor(async () => expect(await ids()).toEqual(["apagar-luz@2026-12-13"]));
  });

  it("às 00:30, o primeiro período continua no dia do calendário", async () => {
    montar();
    const cedo = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[CEDO] });
    await userEvent.click(within(cedo).getByRole("checkbox", { name: "Chá da manhã", checked: false }));
    await vi.waitFor(async () => expect(await ids()).toEqual([`manha@${SEXTA}`]));
  });

  it("o que já foi marcado na noite de quinta aparece marcado às 00:30", async () => {
    await db.marcacoes.put({ id: `apagar-luz@${QUINTA}`, itemId: "apagar-luz", data: QUINTA });
    montar();
    const noite = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    expect(await within(noite).findByRole("checkbox", { name: "Apagar a luz", checked: true })).toBeInTheDocument();
  });

  it("às 00:30, o item aberto da noite marca na noite anterior", async () => {
    montar("/item/apagar-luz");
    await userEvent.click(await screen.findByRole("button", { name: "Marcar como feito: Apagar a luz", pressed: false }));
    await vi.waitFor(async () => expect(await ids()).toEqual([`apagar-luz@${QUINTA}`]));
  });

  it("às 00:30, o item aberto do primeiro período marca no dia do calendário", async () => {
    montar("/item/manha");
    await userEvent.click(await screen.findByRole("button", { name: "Marcar como feito: Chá da manhã", pressed: false }));
    await vi.waitFor(async () => expect(await ids()).toEqual([`manha@${SEXTA}`]));
  });

  it("às 04:00 a noite já é a de sexta (livre): o item da véspera some", async () => {
    vi.setSystemTime(new Date(2026, 11, 18, 4, 0));
    montar();
    const noite = await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
    expect(within(noite).getByText("Noite livre")).toBeInTheDocument();
    expect(screen.queryByText("Apagar a luz")).toBeNull();
  });
});
