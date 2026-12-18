import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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
import { CATALOGO, expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { gravarMedicao, historico, semearPartida } from "@/dados/medicoes";
import { diaMes } from "@/rotina/data";
import { PERFIL } from "@perfil";
import { Progresso } from "@/telas/Progresso";
import { movimentoReduzido } from "../ui/ajuda";

// Perfil de exemplo: massa 77, volta da cintura 93, volta do quadril 100; meta da primeira etapa 75.
const MASSA = PERFIL.medidas.pesoCorporal;
const NOME_MASSA = CATALOGO.medidas.find((m) => m.id === MASSA)!.nome;
const { destaque, razao, resumo } = PERFIL.progresso;
const PARTIDA = PERFIL.partida.data;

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

function montar(caminho = "/progresso") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return { router, ...render(<RouterProvider router={router} />) };
}
const kpi = (rotulo: string) => screen.findByRole("group", { name: rotulo });

describe("Progresso — sem a tela pular ao carregar", () => {
  it("no primeiro quadro, o kicker e os 3 KPIs (com a linha de variação) já ocupam o lugar", () => {
    render(
      <MemoryRouter>
        <Progresso />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("kicker")).toHaveClass("min-h-4");
    const reserva = screen.getByTestId("kpis");
    expect(reserva).toHaveClass("invisible");
    expect(reserva).toHaveAttribute("aria-hidden", "true");
    expect(reserva.querySelectorAll("[data-testid=delta]")).toHaveLength(3);
    for (const d of Array.from(reserva.querySelectorAll("[data-testid=delta]"))) expect(d).toHaveClass("min-h-4");
    expect(screen.getByTestId("legenda-grafico")).toHaveClass("min-h-4");
  });

  it("carregado, a linha sem variação mantém a altura", async () => {
    montar();
    const g = await kpi(NOME_MASSA);
    await within(g).findByText(/\d/);
    expect(within(g).getByTestId("delta")).toHaveClass("min-h-4");
  });
});

describe("Progresso", () => {
  it("o título e o acesso a Ajustes", async () => {
    montar();
    expect(await screen.findByRole("heading", { level: 1, name: "Progresso" })).toBeVisible();
    expect(await screen.findByRole("link", { name: "Ajustes" })).toHaveAttribute("href", expect.stringContaining("/ajustes"));
  });

  it("mostra os KPIs da partida, sem variação", async () => {
    montar();
    expect(await screen.findByText("77")).toBeVisible();
    expect(screen.getByText("93")).toBeVisible();
    expect(screen.getByText("0,93")).toBeVisible();
    expect(within(await kpi(NOME_MASSA)).getByText("77")).toBeVisible();
    expect(within(await kpi(destaque.rotulo)).getByText("93")).toBeVisible();
    expect(within(await kpi(razao.rotulo)).getByText("0,93")).toBeVisible();
    expect(screen.queryByText(/[▼▲]/)).toBeNull();
    expect(screen.getByText(`Medição 1 · ${diaMes(PARTIDA)}`)).toBeVisible();
  });

  it("depois de uma pesagem mostra a variação, em texto neutro", async () => {
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76.3, "2026-12-23");
    montar();
    const delta = await screen.findByText("▼ 0,7 kg");
    expect(delta).toBeVisible();
    expect(delta).toHaveClass("text-texto-secundario");
    expect(delta.className).not.toMatch(/text-(acao|concluido)/);
  });

  it("depois da fita: a medição conta, e os deltas da cintura e da razão aparecem", async () => {
    // Fora do dia da completa, pra a trava não levar a /medir (a fita vale em qualquer dia).
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76, "2026-12-23");
    await gravarMedicao(destaque.medida, 91, "2026-12-23");
    await gravarMedicao(razao.den, 101, "2026-12-23");
    montar();
    expect(await screen.findByText("Medição 2 · 23/12")).toBeVisible();
    expect(within(await kpi(destaque.rotulo)).getByText("▼ 2 cm")).toBeVisible();
    expect(within(await kpi(razao.rotulo)).getByText("0,90")).toBeVisible();
    expect(within(await kpi(razao.rotulo)).getByText("▼ 0,03")).toBeVisible();
  });

  it("o gráfico descreve o peso e a meta da fase, com a legenda", async () => {
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76.3, "2026-12-23");
    montar();
    const g = await screen.findByRole("img", { name: /Meta da fase: 75 kg/ });
    expect(g).toBeVisible();
    expect(g).toHaveAccessibleName(`${NOME_MASSA} de 77 kg em ${diaMes(PARTIDA)} a 76,3 kg em 23/12. Meta da fase: 75 kg.`);
    expect(screen.getByText(`${NOME_MASSA.toLowerCase()} semanal · tracejado = meta da fase, 75 kg · faixa = ritmo esperado`)).toBeVisible();
  });

  it("fase sem meta de peso: nem a legenda nem o rótulo falam de meta ou faixa", async () => {
    await gravarEstado("faseAtual", PERFIL.catalogo.fases[1].id);
    montar();
    const g = await screen.findByRole("img", { name: new RegExp(`^${NOME_MASSA}`) });
    expect(g).toHaveAccessibleName(`${NOME_MASSA}: 77 kg em ${diaMes(PARTIDA)}.`);
    expect(screen.getByText(`${NOME_MASSA.toLowerCase()} semanal`)).toBeVisible();
    expect(screen.queryByText(/meta|faixa/)).toBeNull();
  });

  it("card de medidas: partida → atual, com os rótulos do perfil", async () => {
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76.6, "2026-12-23");
    await gravarMedicao(razao.den, 101, "2026-12-23");
    montar();
    const card = await screen.findByRole("region", { name: "Medidas" });
    expect(await within(card).findByText("100 → 101")).toBeVisible();
    expect(within(card).getByText(resumo[0].rotulo)).toBeVisible();
    expect(within(card).getByText(resumo[1].rotulo)).toBeVisible();
    expect(within(card).getByText("100 / 110 → 101 / 110")).toBeVisible();
  });

  it("'ver todas as medidas' abre a lista com todas, na ordem do catálogo", async () => {
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76.3, "2026-12-23");
    const { router } = montar();
    await userEvent.click(await screen.findByRole("link", { name: /ver todas as medidas/ }));
    expect(router.state.location.pathname).toBe("/progresso/medidas");
    const lista = await screen.findByRole("list", { name: "Medidas" });
    const itens = await within(lista).findAllByRole("listitem");
    expect(itens).toHaveLength(CATALOGO.medidas.length);
    expect(itens.map((li) => within(li).getByRole("heading").textContent)).toEqual(CATALOGO.medidas.map((m) => m.nome));
    expect(within(itens[0]).getByText("76,3 kg")).toBeVisible();
    expect(within(itens[0]).getByText("23/12")).toBeVisible();
    expect(within(itens[0]).getByText(`desde ${diaMes(PARTIDA)}: ▼ 0,7 kg`)).toBeVisible();
    // A partida vem do perfil: sem variação e sem "Corrigir".
    expect(within(itens[1]).getByText("93 cm")).toBeVisible();
    expect(within(itens[1]).getByText(`${diaMes(PARTIDA)} · partida`)).toBeVisible();
    expect(within(itens[1]).queryByRole("button", { name: /Corrigir/ })).toBeNull();
  });

  it("corrigir a última medição aparece na lista sem recarregar e fica na data dela", async () => {
    relogio.hoje = "2026-12-24";
    await gravarMedicao(MASSA, 76.3, "2026-12-23");
    montar("/progresso/medidas");
    await userEvent.click(await screen.findByRole("button", { name: `Corrigir ${NOME_MASSA}` }));
    const folha = await screen.findByRole("dialog", { name: `Corrigir ${NOME_MASSA}` });
    const campo = within(folha).getByRole("textbox");
    await userEvent.clear(campo);
    await userEvent.type(campo, "76,5");
    await waitFor(() => expect(within(folha).getByRole("button", { name: "Salvar" })).toBeEnabled());
    await userEvent.click(within(folha).getByRole("button", { name: "Salvar" }));
    const lista = await screen.findByRole("list", { name: "Medidas" });
    expect(await within(lista).findByText("76,5 kg")).toBeVisible();
    await waitFor(async () => expect((await historico(MASSA)).map((m) => [m.data, m.valor])).toEqual([[PARTIDA, 77], ["2026-12-23", 76.5]]));
  });

  it("nenhum texto visível casa com a discrição", async () => {
    for (const caminho of ["/progresso", "/progresso/medidas"]) {
      const { unmount } = montar(caminho);
      await screen.findByText(caminho === "/progresso" ? "0,93" : "93 cm");
      const nomes = Array.from(document.querySelectorAll("[aria-label]")).map((e) => e.getAttribute("aria-label") ?? "");
      for (const t of [document.body.textContent ?? "", ...nomes]) expect(expoe(t), `${caminho}: ${t}`).toBe(false);
      unmount();
    }
  });
});
