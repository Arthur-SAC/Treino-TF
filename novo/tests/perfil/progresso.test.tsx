// O Progresso com o perfil dela: os rótulos, a meta da Fundação no gráfico, as 12 medidas e a partida em 16/12.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-21" }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
}));
vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";
import { expoe, METAS_FASE, PARTIDA } from "@perfil";
import { movimentoReduzido } from "../ui/ajuda";

const v = (x: number) => String(x).replace(".", ",");
const NOMES = [
  "Peso", "Pescoço", "Ombro", "Busto", "Sob-busto", "Cintura fina", "Cintura no umbigo", "Quadril", "Coxa esquerda", "Coxa direita",
  "Braço esquerdo", "Braço direito",
];

// Segunda 21/12 a quarta 16/12 está medida pela partida; de 23/12 em diante a trava pede o peso da semana.
beforeEach(async () => {
  relogio.hoje = "2026-12-21";
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  movimentoReduzido(true);
});
afterEach(() => vi.restoreAllMocks());

/** A pesagem de 23/12, vista no dia seguinte. */
const pesar = async () => {
  relogio.hoje = "2026-12-24";
  await gravarMedicao("peso", 94.8, "2026-12-23");
};
const montar = (caminho = "/progresso") => {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return { router, ...render(<RouterProvider router={router} />) };
};

describe("Progresso dela", () => {
  it("KPIs da partida: Peso 95,5, Cintura 102, C ÷ Q 0,91, medição 1 de 16/12", async () => {
    montar();
    expect(within(await screen.findByRole("group", { name: "Peso" })).getByText(v(PARTIDA.medidas.peso))).toBeVisible();
    expect(within(screen.getByRole("group", { name: "Cintura" })).getByText(v(PARTIDA.medidas.cinturaFina))).toBeVisible();
    expect(within(screen.getByRole("group", { name: "C ÷ Q" })).getByText("0,91")).toBeVisible();
    expect(screen.getByText("Medição 1 · 16/12")).toBeVisible();
  });

  it("pesagem de 94,8 em 23/12: ▼ 0,7 kg e o gráfico com a meta da Fundação", async () => {
    await pesar();
    montar();
    expect(await screen.findByText("▼ 0,7 kg")).toBeVisible();
    const g = screen.getByRole("img", { name: /Meta da fase: 87 kg/ });
    expect(g).toHaveAccessibleName(`Peso de 95,5 kg em 16/12 a 94,8 kg em 23/12. Meta da fase: ${v(METAS_FASE.fundacao.pesoMax)} kg.`);
    expect(screen.getByText(`peso semanal · tracejado = meta da fase, ${v(METAS_FASE.fundacao.pesoMax)} kg · faixa = ritmo esperado`)).toBeVisible();
  });

  it("na Construção não há meta de peso: o gráfico não fala de meta nem de faixa", async () => {
    await gravarEstado("faseAtual", "construcao");
    montar();
    expect(await screen.findByRole("img", { name: "Peso: 95,5 kg em 16/12." })).toBeVisible();
    expect(screen.getByText("peso semanal")).toBeVisible();
  });

  it("card de medidas: Quadril, Cintura no umbigo e Coxa E / D", async () => {
    await pesar();
    await gravarMedicao("quadril", 111, "2026-12-23");
    await gravarMedicao("coxaE", 70, "2026-12-23");
    montar();
    const card = await screen.findByRole("region", { name: "Medidas" });
    expect(await within(card).findByText("112 → 111")).toBeVisible();
    expect(within(card).getByText("Quadril")).toBeVisible();
    expect(within(card).getByText("Cintura no umbigo")).toBeVisible();
    expect(within(card).getByText("109")).toBeVisible();
    expect(within(card).getByText("Coxa E / D")).toBeVisible();
    expect(within(card).getByText("69 / 68 → 70 / 68")).toBeVisible();
  });

  it("'ver todas as medidas' abre as 12, na ordem dela, desde 16/12", async () => {
    await pesar();
    montar();
    await userEvent.click(await screen.findByRole("link", { name: /ver todas as medidas/ }));
    const itens = await within(await screen.findByRole("list", { name: "Medidas" })).findAllByRole("listitem");
    expect(itens).toHaveLength(12);
    expect(itens.map((li) => within(li).getByRole("heading").textContent)).toEqual(NOMES);
    expect(within(itens[0]).getByText("desde 16/12: ▼ 0,7 kg")).toBeVisible();
    expect(within(itens[0]).getByRole("button", { name: "Corrigir Peso" })).toBeVisible();
    expect(within(itens[5]).getByText("16/12 · partida")).toBeVisible();
    expect(within(itens[5]).queryByRole("button")).toBeNull();
  });

  it("nada visível casa com o filtro dela", async () => {
    await pesar();
    for (const caminho of ["/progresso", "/progresso/medidas"]) {
      const { unmount } = montar(caminho);
      await screen.findByText(caminho === "/progresso" ? "0,91" : "94,8 kg");
      const nomes = Array.from(document.querySelectorAll("[aria-label]")).map((e) => e.getAttribute("aria-label") ?? "");
      for (const t of [document.body.textContent ?? "", ...nomes]) expect(expoe(t), `${caminho}: ${t}`).toBe(false);
      unmount();
    }
  });
});
