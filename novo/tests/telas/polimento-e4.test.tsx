// Polimento da entrega 4 (Medir, Progresso, Ajustes): discrição, alvo de toque, camadas, movimento reduzido e
// primeiro toque. Perfil de exemplo: partida 16/12/2026, completo em 06/01/2027, pesagem em 23/12 e 13/01.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-23" }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
  passouDaManha: () => false, // manhã: a abertura oferece o adiar
}));
vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: async (b: Blob) => b }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { medidaDoCatalogo } from "@/catalogo/consultas";
import { db } from "@/dados/banco";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { gravarMedicao, historico, semearPartida } from "@/dados/medicoes";
import { PERFIL } from "@perfil";
import { arquivosDe, conferirEscadaESemHas, movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const SEMANAL = "2026-12-23";
const MENSAL = "2027-01-06";
const DEPOIS = "2027-01-13";
const FORA = "2026-12-21"; // segunda: fora do dia de medir (sem trava)
const MASSA = PERFIL.medidas.pesoCorporal;
const NOME_MASSA = medidaDoCatalogo(CATALOGO, MASSA).nome;
const ALVOS = "button, a";
const TOQUE = /(^|\s)min-h-toque(\s|$)/;

beforeEach(async () => {
  relogio.hoje = SEMANAL;
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true, writable: true });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x"); // o Blob do banco falso não serve
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  movimentoReduzido(true);
});
// Desmonta antes de restaurar: a tela ainda montada não pode chamar o createObjectURL de verdade.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function abrir(caminho: string) {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return { router, ...render(<RouterProvider router={router} />) };
}
const tocar = async (nome: string | RegExp) => userEvent.click(await screen.findByRole("button", { name: nome }));
const titulo = (nome: string | RegExp) => screen.findByRole("heading", { level: 1, name: nome });
const tres = async (data: string) => {
  for (const v of VISTAS) await gravarFoto(data, v, new Blob([data + v]));
};

/** Cada tela até o ponto em que ela fica pronta (P25): a abertura, o passo do peso e um passo da fita com "Ver tudo". */
const TELAS: [string, () => Promise<void>][] = [
  [
    "/medir (abertura)",
    async () => {
      abrir("/medir");
      await titulo(/Antes de tudo, 3 minutos$/);
    },
  ],
  [
    "/medir (peso)",
    async () => {
      abrir("/medir");
      await tocar("Começar");
      await titulo(NOME_MASSA);
      await screen.findByText(/^da última vez/);
      await tocar("Como pesar");
      await tocar("Ver tudo");
    },
  ],
  [
    "/medir (fita)",
    async () => {
      relogio.hoje = MENSAL;
      await gravarMedicao(MASSA, PERFIL.partida.medidas[MASSA], MENSAL);
      await tres(MENSAL);
      abrir("/medir");
      await tocar("Continuar medindo");
      await tocar("Entendi, começar");
      await screen.findByText(/^da última vez/);
      await tocar("Ver tudo");
    },
  ],
  [
    "/progresso",
    async () => {
      relogio.hoje = FORA;
      abrir("/progresso");
      await screen.findByRole("img", { name: new RegExp(`^${NOME_MASSA}`) });
      await screen.findByText(/^Medição 1/);
    },
  ],
  [
    "/progresso/medidas",
    async () => {
      relogio.hoje = FORA;
      abrir("/progresso/medidas");
      await within(await screen.findByRole("list", { name: "Medidas" })).findAllByRole("listitem");
    },
  ],
  [
    `/progresso/fotos/${DEPOIS}`,
    async () => {
      relogio.hoje = FORA;
      await tres(PERFIL.partida.data);
      await tres(DEPOIS);
      abrir(`/progresso/fotos/${DEPOIS}`);
      await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    },
  ],
  [
    "/ajustes",
    async () => {
      relogio.hoje = FORA;
      abrir("/ajustes");
      await within(await screen.findByRole("region", { name: "Dia de medir" })).findByText(/^Próxima: /);
      await screen.findByText(/^Último backup: /);
      await screen.findByRole("switch", { name: "Pausas" }); // E6: a seção de lembretes entra nas varreduras
    },
  ],
];

describe("polimento da entrega 4", () => {
  it.each(TELAS)("nenhum texto visível nem nome acessível expõe em %s", async (_nome, montar) => {
    await montar();
    for (const t of textosParaDiscricao()) expect(expoe(t), t).toBe(false);
  });

  it.each(TELAS)("botões e links de %s têm área ≥ 44 px (min-h-toque)", async (nome, montar) => {
    await montar();
    const alvos = Array.from(document.querySelectorAll<HTMLElement>(ALVOS));
    expect(alvos.length, nome).toBeGreaterThan(0);
    const sem = alvos.filter((el) => !TOQUE.test(el.className)).map((el) => el.getAttribute("aria-label") ?? el.textContent);
    expect(sem, nome).toEqual([]);
  });

  it("nenhum z- fora da escada da E2 e nenhum :has nas telas novas", () => {
    const arquivos = arquivosDe([
      "telas/Medir.tsx", "telas/Progresso.tsx", "telas/ProgressoMedidas.tsx", "telas/ProgressoFotos.tsx", "telas/Ajustes.tsx",
      "ui/Desenho.tsx", "ui/GraficoPeso.tsx", "ui/FotoBlob.tsx", "ui/estilos.ts", "ui/imagem.ts",
      "telas/medir", "telas/progresso", "telas/ajustes", "medir",
    ]);
    expect(arquivos.length).toBeGreaterThan(20);
    conferirEscadaESemHas(arquivos);
  });

  it("com movimento reduzido, trocar de etapa no /medir é instantâneo", async () => {
    relogio.hoje = MENSAL;
    abrir("/medir");
    await tocar("Começar");
    await titulo(NOME_MASSA);
    await screen.findByText(/^da última vez/);
    await userEvent.type(screen.getByRole("textbox"), "76,6");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    // A etapa seguinte nasce pronta: sem deslizar e sem fade.
    const fotos = await titulo("Fotos");
    const etapa = fotos.closest<HTMLElement>("[data-testid=etapa]")!;
    expect(etapa.style.transform === "" || etapa.style.transform === "none").toBe(true);
    expect(etapa.style.opacity === "" || etapa.style.opacity === "1").toBe(true);
    expect(document.querySelectorAll("[data-testid=etapa]")).toHaveLength(1);
  });

  it("sem movimento reduzido, a etapa nova entra deslizando (o contraste do teste acima)", async () => {
    vi.mocked(window.matchMedia).mockRestore();
    movimentoReduzido(false);
    abrir("/medir");
    await tocar("Começar");
    const etapa = (await titulo(NOME_MASSA)).closest<HTMLElement>("[data-testid=etapa]")!;
    expect(etapa.style.transform).toMatch(/translateX/);
  });

  it("botão de ação desabilitado fica neutro, não rosa (o vermelho a 60% sobre o creme)", async () => {
    abrir("/medir");
    await tocar("Começar");
    await screen.findByText(/^da última vez/);
    const salvar = screen.getByRole("button", { name: "Salvar" });
    expect(salvar).toBeDisabled();
    expect(salvar.className).toMatch(/disabled:bg-trilho/);
  });

  it("a galeria do Progresso tem o título 'Fotos' visível, que nomeia a seção", async () => {
    relogio.hoje = FORA;
    abrir("/progresso");
    const titulo = await screen.findByRole("heading", { level: 2, name: "Fotos" });
    expect(screen.getByRole("region", { name: "Fotos" })).toContainElement(titulo);
  });

  it("as abas da comparação e a chave de som afundam ao pressionar (e não com movimento reduzido)", async () => {
    relogio.hoje = FORA;
    await tres(PERFIL.partida.data);
    abrir(`/progresso/fotos/${PERFIL.partida.data}`);
    for (const aba of await screen.findAllByRole("tab")) expect(aba.className).toMatch(/active:scale-\[0\.97\].*motion-reduce:active:scale-100/);
    cleanup();
    abrir("/ajustes");
    expect((await screen.findByRole("switch", { name: "Sons do app" })).className).toMatch(/active:scale-\[0\.97\]/);
  });

  it("'Como pesar' afunda ao tocar como as abas (e não com movimento reduzido)", async () => {
    abrir("/medir");
    await tocar("Começar");
    await screen.findByText(/^da última vez/);
    const como = screen.getByRole("button", { name: "Como pesar" });
    expect(como.className).toMatch(/active:scale-\[0\.97\].*motion-reduce:active:scale-100/);
    expect(como.className).toMatch(/\btouch-manipulation\b/);
  });

  it("o primeiro toque em Salvar salva (sem precisar de foco prévio nem toque duplo)", async () => {
    abrir("/medir");
    await tocar("Começar");
    await screen.findByText(/^da última vez/);
    await userEvent.type(screen.getByRole("textbox"), "76,6");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" })); // um toque só
    await waitFor(async () => expect((await historico(MASSA)).at(-1)).toMatchObject({ valor: 76.6, data: SEMANAL }));
    expect(await titulo("Medição concluída")).toBeVisible();
  });
});
