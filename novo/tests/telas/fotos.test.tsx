import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => "2026-12-21",
  hojeDeMedir: () => "2026-12-21",
}));
vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: async (b: Blob) => b }));

import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { semearPartida } from "@/dados/medicoes";
import { diaMes } from "@/rotina/data";
import { FotoBlob } from "@/ui/FotoBlob";
import { PERFIL } from "@perfil";
import { movimentoReduzido } from "../ui/ajuda";

const PARTIDA = PERFIL.partida.data;
const NOVA = "2027-01-13";
const MEIO = "2027-01-06";

beforeEach(async () => {
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  // O Blob do banco falso não serve pro createObjectURL de verdade.
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  movimentoReduzido(true);
});
// Desmonta antes de restaurar: a tela ainda montada não pode chamar o createObjectURL de verdade.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function montar(caminho = "/progresso", entradas = [caminho]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  return { router, ...render(<RouterProvider router={router} />) };
}
const tres = async (data: string) => {
  for (const v of VISTAS) await gravarFoto(data, v, new Blob([data + v]));
};
const mandar = async (vista: string) =>
  userEvent.upload(await screen.findByTestId(`entrada-${vista}`), new File(["x"], "f.jpg", { type: "image/jpeg" }));

describe("galeria de fotos", () => {
  it("sem fotos: oferece adicionar as da partida e grava com a data dela", async () => {
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar" }));
    await mandar("frente");
    await waitFor(async () => expect((await db.fotos.toArray())[0]?.data).toBe(PARTIDA));
    expect(await screen.findByText(`Fotos de ${diaMes(PARTIDA)}: faltam 2`)).toBeVisible();
  });

  it("o card da partida segue enquanto faltar vista, abre em 'Completar' e fecha em 'Pronto'", async () => {
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar" }));
    await mandar("frente");
    expect(await screen.findByText(`Fotos de ${diaMes(PARTIDA)}: faltam 2`)).toBeVisible();
    await mandar("lado");
    expect(await screen.findByText(`Fotos de ${diaMes(PARTIDA)}: faltam 1`)).toBeVisible();
    await mandar("tras");
    await waitFor(async () => expect(await db.fotos.count()).toBe(3));
    await userEvent.click(await screen.findByRole("button", { name: "Pronto" }));
    expect(screen.queryByRole("button", { name: "Pronto" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Adicionar" })).toBeNull();
    expect(await screen.findByRole("link", { name: `${diaMes(PARTIDA)} · 3 fotos` })).toBeVisible();
  });

  it("com fotos incompletas da partida, o botão é 'Completar'", async () => {
    await gravarFoto(PARTIDA, "frente", new Blob(["a"]));
    montar();
    expect(await screen.findByRole("button", { name: "Completar" })).toBeVisible();
    expect(await screen.findByRole("link", { name: `${diaMes(PARTIDA)} · 1 foto` })).toBeVisible();
  });

  it("agrupa por data, a mais nova primeiro, com a miniatura desfocada", async () => {
    await tres(PARTIDA);
    await tres(NOVA);
    montar();
    const cards = await screen.findAllByRole("link", { name: /fotos/ });
    expect(cards[0]).toHaveAccessibleName("13/01 · 3 fotos");
    expect(cards[1]).toHaveAccessibleName("16/12 · 3 fotos");
    // A URL da miniatura nasce num efeito: espera a imagem aparecer.
    await waitFor(() => expect(cards[0].querySelector("img")?.className).toMatch(/blur-md/));
  });

  it("tocar abre a comparação com a anterior", async () => {
    await tres(PARTIDA);
    await tres(NOVA);
    montar();
    await userEvent.click((await screen.findAllByRole("link", { name: /fotos/ }))[0]);
    expect(await screen.findByText("16/12")).toBeVisible();
    expect(screen.getByText("13/01")).toBeVisible();
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
  });

  it("a anterior é a mais recente antes desta que tenha a mesma vista", async () => {
    await tres(PARTIDA);
    await gravarFoto(MEIO, "lado", new Blob(["m"]));
    await tres(NOVA);
    montar(`/progresso/fotos/${NOVA}`);
    expect(await screen.findByText("16/12")).toBeVisible(); // frente: pula o dia só com lado
    await userEvent.click(screen.getByRole("tab", { name: "Lado" }));
    expect(screen.getByText("06/01")).toBeVisible();
  });

  it("trocar de vista troca as duas fotos, também pelas setas", async () => {
    await tres(PARTIDA);
    await tres(NOVA);
    montar(`/progresso/fotos/${NOVA}`);
    const frente = await screen.findByRole("tab", { name: "Frente" });
    expect(frente).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Lado" }));
    expect(screen.getByRole("tab", { name: "Lado" })).toHaveAttribute("aria-selected", "true");
    expect(frente).toHaveAttribute("aria-selected", "false");
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Costas" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Costas" })).toHaveFocus();
  });

  it("Home e End vão pra primeira e pra última vista", async () => {
    await tres(PARTIDA);
    await tres(NOVA);
    montar(`/progresso/fotos/${NOVA}`);
    await userEvent.click(await screen.findByRole("tab", { name: "Lado" }));
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Costas" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Costas" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Frente" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Frente" })).toHaveFocus();
  });

  it("primeira série sem anterior avisa", async () => {
    await tres(PARTIDA);
    montar(`/progresso/fotos/${PARTIDA}`);
    expect(await screen.findByText("Primeira série. A comparação aparece na próxima.")).toBeVisible();
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(1));
  });

  it("vista ausente nesse dia avisa", async () => {
    await tres(PARTIDA);
    await gravarFoto(NOVA, "frente", new Blob(["a"]));
    montar(`/progresso/fotos/${NOVA}`);
    await userEvent.click(await screen.findByRole("tab", { name: "Costas" }));
    expect(screen.getByText("Sem foto de costas nesse dia.")).toBeVisible();
  });

  it("data inválida ou sem fotos: mensagem e voltar, sem erro", async () => {
    for (const d of ["invalida", "2030-01-01"]) {
      const { router, unmount } = montar(`/progresso/fotos/${d}`);
      expect(await screen.findByText("Sem fotos nesse dia.")).toBeVisible();
      await userEvent.click(screen.getByRole("button", { name: /Voltar/ }));
      await waitFor(() => expect(router.state.location.pathname).toBe("/progresso"));
      unmount();
    }
  });

  it("voltar com histórico volta de onde veio", async () => {
    await tres(PARTIDA);
    const { router } = montar(`/progresso/fotos/${PARTIDA}`, ["/progresso", `/progresso/fotos/${PARTIDA}`]);
    await userEvent.click(await screen.findByRole("button", { name: /Voltar/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/progresso"));
    expect(router.state.historyAction).toBe("POP");
  });

  it("as duas fotos têm o mesmo tamanho", async () => {
    await tres(PARTIDA);
    await tres(NOVA);
    montar(`/progresso/fotos/${NOVA}`);
    const fotos = await screen.findAllByRole("img");
    expect(fotos[0].parentElement!.className).toBe(fotos[1].parentElement!.className);
  });

  it("revoga as URLs ao sair", async () => {
    await tres(PARTIDA);
    const { unmount } = montar(`/progresso/fotos/${PARTIDA}`);
    await screen.findAllByRole("img");
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("com o card da partida aberto, as fotos já salvas seguem desfocadas", async () => {
    await gravarFoto(PARTIDA, "frente", new Blob(["a"]));
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Completar" }));
    const cartoes = within(await screen.findByRole("list", { name: `Fotos de ${diaMes(PARTIDA)}` }));
    const img = (await cartoes.findAllByRole("presentation", { hidden: true }))[0] ?? cartoes.getAllByRole("img", { hidden: true })[0];
    expect(img.className).toMatch(/blur-md/);
  });

  it("com o card da partida aberto, o nome \"Fotos\" é um só (a galeria)", async () => {
    montar();
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar" }));
    await screen.findByTestId("entrada-frente");
    const comNome = [...screen.queryAllByRole("region", { name: "Fotos" }), ...screen.queryAllByRole("list", { name: "Fotos" })];
    expect(comNome).toHaveLength(1);
  });

  it("com a comparação de uma foto só, esta data fica à direita", async () => {
    await tres(PARTIDA);
    montar(`/progresso/fotos/${PARTIDA}`);
    const legenda = await screen.findByText("16/12");
    expect(legenda.closest("figure")!.className).toMatch(/col-start-2/);
  });
});

describe("FotoBlob", () => {
  it("o mesmo id com Blob novo não recria a URL; id novo recria", () => {
    const { rerender } = render(<FotoBlob blob={new Blob(["a"])} chave={1} alt="x" />);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    rerender(<FotoBlob blob={new Blob(["a"])} chave={1} alt="x" />);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    rerender(<FotoBlob blob={new Blob(["b"])} chave={2} alt="x" />);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});
