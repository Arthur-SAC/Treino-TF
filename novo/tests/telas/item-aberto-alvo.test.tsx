import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
// O exemplo não tem item de medir: um, só aqui, pra conferir o outro ramo que navega.
vi.mock("@/catalogo", async (original) => {
  const real = await original<typeof import("@/catalogo")>();
  const item = { ...real.CATALOGO.itens[0], id: "ir-medir", nome: "Registrar", alvo: { tipo: "medir" as const } };
  return { ...real, CATALOGO: { ...real.CATALOGO, itens: [...real.CATALOGO.itens, item] } };
});

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";

// G4: só treino e medir navegam; os alvos de bloco (refeição, sono, posição, tom) continuam marcáveis no item aberto.
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const nome = (id: string) => CATALOGO.itens.find((i) => i.id === id)!.nome;

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  await gravarEstado("faseAtual", "etapa-quatro"); // a fase do exemplo com os itens de bloco e o cardápio completo
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("item aberto com alvo de bloco", () => {
  it("item com alvo { tipo: 'sono' } mostra o Check no item aberto, marca e desfaz; nenhum 'Abrir o treino'", async () => {
    const router = montar("/item/deitar-cedo");
    const rotulo = `Marcar como feito: ${nome("deitar-cedo")}`;
    await userEvent.click(await screen.findByRole("button", { name: rotulo, pressed: false }));
    expect(await screen.findByRole("button", { name: rotulo, pressed: true })).toHaveTextContent("Desfazer");
    expect(await db.marcacoes.count()).toBe(1);

    await new Promise((r) => setTimeout(r, 350)); // passa a trava de toque duplo do check (300 ms)
    await userEvent.click(screen.getByRole("button", { name: rotulo, pressed: true }));
    expect(await screen.findByRole("button", { name: rotulo, pressed: false })).toHaveTextContent("Marcar como feito");
    await vi.waitFor(async () => expect(await db.marcacoes.count()).toBe(0));

    expect(screen.queryByRole("button", { name: "Abrir o treino" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ir medir" })).toBeNull();
    expect(router.state.location.pathname).toBe("/item/deitar-cedo");
  });

  it("posição e tom também marcam no item aberto", async () => {
    for (const id of ["trocar-apoio", "cantarolar"]) {
      const { unmount } = render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [`/item/${id}`] })} />);
      expect(await screen.findByRole("button", { name: `Marcar como feito: ${nome(id)}`, pressed: false })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Abrir o treino" })).toBeNull();
      unmount();
    }
  });

  it("item com alvo refeição mostra o bloco da refeição logo depois de 'Pra que serve' e o Check", async () => {
    montar("/item/almoco-marmita");
    const bloco = await screen.findByRole("region", { name: "Almoço de hoje" });
    const titulos = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(titulos.slice(1, 3)).toEqual(["Pra que serve", "Almoço de hoje"]);
    expect(bloco).toHaveTextContent("200 g cozida no prato");
    expect(await screen.findByRole("button", { name: `Marcar como feito: ${nome("almoco-marmita")}`, pressed: false })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Abrir o treino" })).toBeNull();
  });

  it("item com alvo treino continua com o botão de navegação", async () => {
    const treino = CATALOGO.itens.find((i) => i.alvo?.tipo === "treino")!;
    const router = montar(`/item/${treino.id}`);
    const botao = await screen.findByRole("button", { name: "Abrir o treino" });
    expect(screen.queryByRole("button", { name: /Marcar como feito/ })).toBeNull();
    await userEvent.click(botao);
    expect(router.state.location.pathname).toBe(`/treino/${treino.alvo?.tipo === "treino" ? treino.alvo.treino : ""}`);
  });

  it("item com alvo medir continua com 'Ir medir' e não marca", async () => {
    const router = montar("/item/ir-medir");
    const caminhos: string[] = [];
    router.subscribe((estado) => caminhos.push(estado.location.pathname));
    const botao = await screen.findByRole("button", { name: "Ir medir" });
    expect(screen.queryByRole("button", { name: /Marcar como feito/ })).toBeNull();
    await userEvent.click(botao);
    // A tela de medir pode mandar de volta (não é dia de medir): o que importa é que o botão levou até ela.
    expect(caminhos).toContain("/medir");
    expect(await db.marcacoes.count()).toBe(0);
  });
});
