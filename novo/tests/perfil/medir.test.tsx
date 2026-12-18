// O dia de medir com o conteúdo dela: peso, as 3 fotos, as 11 da fita, os textos e os lados.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-23" }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
}));
vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: async (b: Blob) => b }));

import { rotas } from "@/rotas";
import { expoe, PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { gravarMedicao, historico, semearPartida } from "@/dados/medicoes";
import { formatarNumero } from "@/medir/valor";
import { movimentoReduzido } from "../ui/ajuda";

const SEMANAL = "2026-12-23";
const MENSAL = "2027-01-13";

beforeEach(async () => {
  relogio.hoje = SEMANAL;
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

const montar = () => render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/"] })} />);
const tocar = async (nome: string) => userEvent.click(await screen.findByRole("button", { name: nome }));
// O nome acessível do título leva o "n de 11" junto: "Ombro, 2 de 11".
const titulo = (nome: string) => screen.findByRole("heading", { level: 1, name: (n) => n.replace(/, \d+ de \d+$/, "") === nome });
const digitar = async (texto: string) => {
  await userEvent.type(screen.getByRole("textbox"), texto);
  await tocar("Salvar");
};
/** Textos visíveis e nomes acessíveis passam no filtro de discrição dela. */
const conferirDiscricao = (onde: string) => {
  const nomes = Array.from(document.querySelectorAll("[aria-label]")).map((e) => e.getAttribute("aria-label") ?? "");
  for (const t of [document.body.textContent ?? "", ...nomes]) expect(expoe(t), `${onde}: ${t}`).toBe(false);
};

describe("quarta de pesagem", () => {
  it("mostra como se pesar, confere o absurdo com a faixa dela e conclui com a variação", async () => {
    montar();
    expect(await titulo("Hoje é dia de medir. Antes de tudo, 2 minutos")).toBeVisible();
    conferirDiscricao("abertura da pesagem");
    await tocar("Não deu hoje? Adiar pra amanhã (1 vez)");
    conferirDiscricao("confirmação de adiar");
    await tocar("Cancelar");
    await tocar("Começar");
    expect(await screen.findByText("da última vez: 95,5 kg")).toBeVisible();
    await tocar("Como pesar");
    expect(await screen.findByRole("img", { name: "Como medir: Peso" })).toBeVisible();
    expect(screen.getByText(/depois do banheiro/)).toBeVisible();
    expect(screen.getByText(/Balança no piso duro/)).toBeVisible();
    await tocar("Ver tudo");
    conferirDiscricao("peso da pesagem");
    await digitar("955");
    expect(screen.getByText(/955 kg está fora do esperado pra peso \(35–250 kg\)/)).toBeVisible();
    await tocar("Corrigir");
    await userEvent.clear(screen.getByRole("textbox"));
    await digitar("95,1");
    expect(await titulo("Medição concluída")).toBeVisible();
    expect(await screen.findByText("▼ 0,4 kg")).toBeVisible();
    conferirDiscricao("conclusão da pesagem");
    await tocar("Ir pro app");
    expect(await screen.findByText("Fundação")).toBeVisible();
    expect((await historico("peso")).at(-1)).toMatchObject({ valor: 95.1, data: SEMANAL });
  });
});

describe("quarta completa", () => {
  beforeEach(() => {
    relogio.hoje = MENSAL;
  });

  it("do peso à conclusão: fotos com o lado esquerdo, as 11 na ordem, e nada expõe em nenhuma etapa", async () => {
    montar();
    expect(await titulo("Hoje é dia de medir. Antes de tudo, 25 minutos")).toBeVisible();
    expect(screen.getByText("Fita · 11 medidas, cada uma com o como")).toBeVisible();
    conferirDiscricao("abertura");
    await tocar("Começar");
    await titulo("Peso");
    await screen.findByText(/da última vez/);
    await tocar("Como pesar");
    await tocar("Ver tudo");
    conferirDiscricao("peso");
    await digitar("94,8");

    await titulo("Fotos");
    expect(screen.getByText(/timer em 10 s/)).toBeVisible(); // o ajuste do celular fica à vista, sem "Ver tudo"
    await tocar("Ver tudo");
    for (const rotulo of ["Frente", "Lado (esquerdo)", "Costas"]) expect(await screen.findByText(rotulo)).toBeVisible();
    for (const v of VISTAS) {
      await userEvent.upload(screen.getByTestId(`entrada-${v}`), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    }
    await waitFor(() => expect(screen.getByRole("button", { name: "Seguir" })).toBeEnabled());
    conferirDiscricao("fotos");
    await tocar("Seguir");

    await titulo("Antes da fita");
    await tocar("Ver tudo");
    conferirDiscricao("regras da fita");
    await tocar("Entendi, começar");

    const fita = PERFIL.catalogo.medidas.filter((m) => m.id !== "peso");
    expect(fita).toHaveLength(11);
    for (const [i, m] of fita.entries()) {
      await titulo(m.nome);
      expect(screen.getByText(`${i + 1} de 11`)).toBeVisible();
      expect(screen.getByRole("img", { name: `Como medir: ${m.nome}` }).querySelector("svg")).not.toBeNull();
      expect(within(screen.getByRole("list", { name: "Resumo" })).getByText(/^2 medidas/)).toBeVisible();
      for (const passo of PERFIL.catalogo.instrucoes[m.instrucao].passos) expect(screen.getByText(passo)).toBeVisible();
      await screen.findByText(/da última vez/);
      await tocar("Ver tudo");
      conferirDiscricao(m.id);
      await digitar(formatarNumero(PERFIL.partida.medidas[m.id]));
    }

    await titulo("Medição concluída");
    expect(await screen.findAllByText("= 0 cm")).toHaveLength(11);
    expect(screen.getByText("▼ 0,7 kg")).toBeVisible();
    conferirDiscricao("conclusão");
    await tocar("Corrigir Quadril");
    expect(await screen.findByRole("dialog", { name: "Corrigir Quadril" })).toBeVisible();
    conferirDiscricao("corrigir");
    expect(document.body.textContent).not.toMatch(/parabéns|ótimo|muito bem|conseguiu/i);
  }, 20_000);

  it("retomada no meio da fita: depois do pescoço vem o ombro, 2 de 11", async () => {
    await gravarMedicao("peso", 94.8, MENSAL);
    for (const v of VISTAS) await gravarFoto(MENSAL, v, new Blob([v]));
    await gravarMedicao("pescoco", 40, MENSAL);
    montar();
    await tocar("Continuar medindo");
    expect(await screen.findByText("2 de 11")).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Ombro/);
  });
});
