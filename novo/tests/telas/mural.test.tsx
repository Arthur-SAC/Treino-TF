import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
// Encolher de verdade precisa de canvas; aqui só conferimos que o mural pede 1280 e grava o que volta.
const comprimir = vi.hoisted(() => vi.fn(async (b: Blob, _lado: number) => b));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: comprimir }));
const persistir = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/medir/foto", () => ({ pedirArmazenamentoPersistente: persistir }));

import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { adicionarImagem } from "@/dados/mural";
import { Mural } from "@/telas/lista/Mural";
import { ProvedorDesfazer } from "@/ui/Desfazer";
import { AVISO_FALHA_AO_SALVAR } from "@/ui/texto";
import { movimentoReduzido } from "../ui/ajuda";

// Motor, perfil de exemplo: "mural-ideias" tem um pino de cor com nota e um pino com link.
const MURAL = CATALOGO.murais.find((m) => m.id === "mural-ideias")!;
// A imagem é reconhecida pelo id do banco (`data-id` na miniatura), nunca pelo Blob: no banco falso, o Blob que
// volta de uma leitura pode não ser mais um Blob do jsdom (sem `size`), conforme o que rodou antes.
const imagem = (tamanho: number) => new Blob(["x".repeat(tamanho)], { type: "image/jpeg" });
const arquivo = (tamanho: number) => new File(["x".repeat(tamanho)], "f.jpg", { type: "image/jpeg" });

beforeEach(async () => {
  window.history.replaceState(null, "");
  await db.imagensMural.clear();
  comprimir.mockClear();
  persistir.mockClear();
  let n = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:url-${++n}`);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  movimentoReduzido(true);
});
// Desmonta antes de restaurar: a tela ainda montada não pode chamar o createObjectURL de verdade.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function montar() {
  return render(
    <ProvedorDesfazer>
      <Mural mural={MURAL} />
    </ProvedorDesfazer>,
  );
}
const pinos = () => screen.findByRole("list", { name: "Pinos" });
const srcs = () => Array.from(document.querySelectorAll("img")).map((i) => i.getAttribute("src"));
/** Os ids das imagens dela, na ordem da tela. */
const ordem = () => Array.from(document.querySelectorAll<HTMLElement>("li[data-id]")).map((li) => Number(li.dataset.id));

describe("mural: pinos do catálogo", () => {
  it("pinos do catálogo aparecem em colunas, com amostra de cor e nota", async () => {
    montar();
    const lista = await pinos();
    expect(lista).toHaveClass("columns-2");
    const itens = within(lista).getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    for (const li of itens) expect(li).toHaveClass("break-inside-avoid");
    expect(itens[0]).toHaveTextContent("Uma cor");
    expect(itens[0]).toHaveTextContent("Uma nota curta.");
    const amostras = itens[0].querySelectorAll("[data-amostra]");
    expect(amostras).toHaveLength(1);
    expect(amostras[0]).toHaveStyle({ backgroundColor: "#5A6B2A" });
  });

  it("pino com link abre fora: target _blank e rel noopener noreferrer", async () => {
    montar();
    const link = within(await pinos()).getByRole("link", { name: /Uma lembrança/ });
    expect(link).toHaveAttribute("href", "https://exemplo.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    // O link nunca vira miniatura embutida.
    expect(link.querySelector("img")).toBeNull();
  });

  it("mural vazio de imagens dela mostra só os pinos, sem buraco", async () => {
    montar();
    const itens = within(await pinos()).getAllByRole("listitem");
    expect(itens.map((li) => li.textContent)).toEqual([expect.stringContaining("Uma cor"), expect.stringContaining("Uma lembrança")]);
    expect(document.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Adicionar do celular" })).toBeVisible();
  });
});

describe("mural: imagens dela, só no aparelho", () => {
  it("nenhum <img> aponta pra http(s): só blob: das imagens dela", async () => {
    const a = await adicionarImagem(MURAL.id, imagem(3));
    const b = await adicionarImagem(MURAL.id, imagem(4));
    montar();
    await waitFor(() => expect(srcs()).toHaveLength(2));
    expect(ordem()).toEqual([b, a]); // a mais nova primeiro
    for (const src of srcs()) expect(src).toMatch(/^blob:/);
    for (const img of Array.from(document.querySelectorAll("img"))) {
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img).toHaveAttribute("decoding", "async");
    }
  });

  it("enquanto o banco carrega, o mural não aparece só com os pinos pra depois empurrá-los", async () => {
    await adicionarImagem(MURAL.id, imagem(5));
    montar();
    expect(screen.queryByRole("list", { name: "Pinos" })).toBeNull();
    const itens = within(await pinos()).getAllByRole("listitem");
    expect(itens).toHaveLength(3);
    expect(within(itens[0]).getByRole("button", { name: /Abrir imagem/ })).toBeInTheDocument();
  });

  it("'Adicionar do celular' aceita só imagem (accept=image/*) e a imagem aparece no topo do mural", async () => {
    const antiga = await adicionarImagem(MURAL.id, imagem(3));
    montar();
    const entrada = screen.getByTestId("entrada-mural");
    expect(entrada).toHaveAttribute("accept", "image/*");
    await waitFor(() => expect(srcs()).toHaveLength(1));
    await userEvent.upload(entrada, arquivo(7));
    await waitFor(() => expect(srcs()).toHaveLength(2));
    const nova = (await db.imagensMural.toArray()).map((l) => l.id!).find((id) => id !== antiga)!;
    expect(ordem()).toEqual([nova, antiga]);
    const primeiro = within(await pinos()).getAllByRole("listitem")[0];
    expect(primeiro.querySelector("img")?.getAttribute("src")).toMatch(/^blob:/);
    expect(comprimir).toHaveBeenCalledWith(expect.any(Blob), 1280);
    expect(persistir).toHaveBeenCalled();
    expect(await db.imagensMural.count()).toBe(2);
  });

  it("gravação que falha avisa e não deixa buraco no mural", async () => {
    vi.spyOn(db.imagensMural, "add").mockRejectedValue(new Error("cheio"));
    montar();
    await pinos();
    await userEvent.upload(screen.getByTestId("entrada-mural"), arquivo(7));
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeInTheDocument();
    expect(within(await pinos()).getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("mural: tela cheia e remover", () => {
  it("remover pede um toque em 'Remover' e mostra 'Desfazer', que devolve a imagem", async () => {
    const id = await adicionarImagem(MURAL.id, imagem(6));
    montar();
    await userEvent.click(await screen.findByRole("button", { name: /Abrir imagem/ }));
    expect(document.body).toHaveClass("folha-aberta"); // o toast desce pro pé da tela, por cima da tela cheia
    const tela = await screen.findByRole("dialog");
    expect(tela).toHaveAttribute("aria-modal", "true");
    expect(tela.className).toMatch(/\bz-\[60\]/);
    expect(within(tela).getByRole("img").getAttribute("src")).toMatch(/^blob:/);
    const remover = within(tela).getByRole("button", { name: "Remover" });
    expect(remover).toHaveClass("min-h-toque");
    await userEvent.click(remover);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.body).not.toHaveClass("folha-aberta");
    await waitFor(async () => expect(await db.imagensMural.count()).toBe(0));
    expect(screen.queryByRole("button", { name: /Abrir imagem/ })).toBeNull();
    expect(await screen.findByText("Imagem removida")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    // Volta com o mesmo id, no mesmo lugar.
    await waitFor(async () => expect((await db.imagensMural.toArray()).map((l) => l.id)).toEqual([id]));
    expect(await screen.findByRole("button", { name: /Abrir imagem/ })).toBeInTheDocument();
  });

  it("remover a do meio de 3 e desfazer: ela volta ao mesmo lugar, entre as outras duas", async () => {
    const [a, b, c] = [await adicionarImagem(MURAL.id, imagem(6)), await adicionarImagem(MURAL.id, imagem(7)), await adicionarImagem(MURAL.id, imagem(8))];
    montar();
    await waitFor(() => expect(ordem()).toEqual([c, b, a])); // a mais nova primeiro
    await userEvent.click(screen.getByRole("button", { name: "Abrir imagem 2 de 3" }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Remover" }));
    await waitFor(() => expect(ordem()).toEqual([c, a]));
    await userEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(ordem()).toEqual([c, b, a])); // com o mesmo id, no meio
    expect(srcs()).toHaveLength(3);
  });

  it("a miniatura reserva altura antes de a imagem nascer (as colunas não pulam)", async () => {
    await adicionarImagem(MURAL.id, imagem(6));
    montar();
    const miniatura = await screen.findByRole("button", { name: /Abrir imagem/ });
    expect(miniatura).toHaveClass("min-h-24");
  });

  it("fecha no ✕ e no Escape e devolve o foco à miniatura", async () => {
    await adicionarImagem(MURAL.id, imagem(6));
    montar();
    const miniatura = await screen.findByRole("button", { name: /Abrir imagem/ });
    await userEvent.click(miniatura);
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(miniatura).toHaveFocus();
    await userEvent.click(miniatura);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(miniatura).toHaveFocus();
  });

  it("o voltar do Android fecha a tela cheia, e o Tab fica dentro dela", async () => {
    await adicionarImagem(MURAL.id, imagem(6));
    montar();
    await userEvent.click(await screen.findByRole("button", { name: /Abrir imagem/ }));
    const tela = await screen.findByRole("dialog");
    const botoes = within(tela).getAllByRole("button");
    botoes[botoes.length - 1].focus();
    await userEvent.tab();
    expect(tela.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    await waitFor(() => expect(window.history.state?.folha).toBeTruthy());
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.body.style.overflow).toBe("");
    expect(await db.imagensMural.count()).toBe(1);
  });
});
