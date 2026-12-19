import { cleanup, act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-23", deMedir: undefined as string | undefined, tarde: false }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.deMedir ?? relogio.hoje,
  passouDaManha: () => relogio.tarde,
}));
vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));
vi.mock("@/ui/imagem", () => ({ comprimirImagem: async (b: Blob) => b }));
// Nenhum item do exemplo leva a medir: entra um só aqui.
vi.mock("@/catalogo", async (original) => {
  const real = await original<typeof import("@/catalogo")>();
  const base = real.CATALOGO.itens[0];
  const item = { ...base, id: "registrar", nome: "Registrar as medidas", alvo: { tipo: "medir" as const } };
  return { ...real, CATALOGO: { ...real.CATALOGO, itens: [...real.CATALOGO.itens, item] } };
});

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { gravarMedicao, historico, semearPartida } from "@/dados/medicoes";
import { adiar } from "@/medir/situacao";
import { AVISO_FALHA_AO_SALVAR } from "@/ui/texto";
import { PERFIL } from "@perfil";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const FASE_UM = PERFIL.catalogo.fases[0].nome;
const MASSA = PERFIL.medidas.pesoCorporal;
const SEMANAL = "2026-12-23";
const MENSAL = "2027-01-06";
const persist = vi.fn(async () => true);

beforeEach(async () => {
  relogio.hoje = SEMANAL;
  relogio.deMedir = undefined;
  relogio.tarde = false;
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
  persist.mockClear();
  Object.defineProperty(navigator, "storage", { value: { persist }, configurable: true });
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true, writable: true });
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

function montar(caminho = "/", entradas = [caminho]) {
  const router = createMemoryRouter(rotas, { initialEntries: entradas, initialIndex: entradas.length - 1 });
  return { router, ...render(<RouterProvider router={router} />) };
}
const tocar = async (nome: string | RegExp) => userEvent.click(await screen.findByRole("button", { name: nome }));
// O nome acessível do título leva o "n de 11" junto: "Ombro, 2 de 11".
const titulo = (nome: string) => screen.findByRole("heading", { level: 1, name: (n) => n.replace(/, \d+ de \d+$/, "") === nome });
async function digitar(texto: string, salvar = true) {
  await userEvent.type(await screen.findByRole("textbox"), texto);
  if (salvar) await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
}
const entrada = (vista: string) => screen.findByTestId(`entrada-${vista}`);
const mandar = async (vista: string) => userEvent.upload(await entrada(vista), new File(["x"], "f.jpg", { type: "image/jpeg" }));
const virarODia = (dia: string) =>
  act(() => {
    relogio.hoje = dia;
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
/** Já pesou e já tem as 3 fotos do dia do completo. */
async function ateAFita() {
  relogio.hoje = MENSAL;
  await gravarMedicao(MASSA, 76.6, MENSAL);
  for (const v of VISTAS) await gravarFoto(MENSAL, v, new Blob([v]));
}

describe("trava e abertura", () => {
  it("carregando: não mostra nem o Início nem a trava (sem piscar)", () => {
    montar();
    expect(screen.queryByText(FASE_UM)).toBeNull();
    expect(screen.queryByText("Hoje é dia de medir")).toBeNull();
  });
  it("dia de medir: abrir '/' cobre o app, sem a barra de abas", async () => {
    montar();
    expect(await screen.findByText("Hoje é dia de medir")).toBeVisible();
    expect(screen.queryByRole("link", { name: "Início" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Hoje é dia de medir. Antes de tudo, 3 minutos" })).toBeVisible();
    const etapas = within(screen.getByRole("list", { name: "Etapas" })).getAllByRole("listitem");
    expect(etapas).toHaveLength(1);
  });
  it("completo: os minutos do perfil (18 no exemplo) e as 3 etapas, com a contagem da fita", async () => {
    relogio.hoje = MENSAL;
    await gravarMedicao(MASSA, 76.6, MENSAL);
    montar();
    expect(await titulo("Hoje é dia de medir. Antes de tudo, 18 minutos")).toBeVisible();
    const etapas = within(screen.getByRole("list", { name: "Etapas" })).getAllByRole("listitem");
    expect(etapas.map((e) => e.textContent)).toEqual([
      expect.stringMatching(/Massa.*feito/),
      expect.stringMatching(/3 fotos · mesma marca no chão.*falta/),
      expect.stringMatching(/Fita · 3 medidas, cada uma com o como.*falta/),
    ]);
    expect(screen.getByRole("button", { name: "Continuar medindo" })).toBeVisible();
  });
  it("atrasada: diz de que dia é a medição", async () => {
    relogio.hoje = "2026-12-25";
    montar();
    expect(await screen.findByText("A medição de quarta ficou pra trás")).toBeVisible();
  });
  it("dia livre: /medir volta pro Início", async () => {
    relogio.hoje = "2026-12-16";
    montar("/medir");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
  });
  it("o voltar a partir de /medir pendente cai na trava de novo, sem laço nem tela em branco", async () => {
    const { router } = montar("/medir", ["/lista", "/medir"]);
    await screen.findByText("Hoje é dia de medir");
    await act(async () => { await router.navigate(-1); });
    expect(await screen.findByText("Hoje é dia de medir")).toBeVisible();
    expect(router.state.location.pathname).toBe("/medir");
  });
});

const ADIAR = "Não deu hoje? Adiar pra amanhã (1 vez)";

describe("depois da manhã", () => {
  it("oferece 'Medir amanhã cedo' no lugar do adiar; não gasta o adiamento e trava de novo no dia seguinte", async () => {
    relogio.tarde = true;
    const r = montar();
    expect(await screen.findByText(/Já passou da manhã/)).toBeVisible();
    expect(screen.queryByText(/Adiar pra amanhã/)).toBeNull();
    expect(screen.getByRole("button", { name: "Começar" })).toBeVisible();
    await tocar("Medir amanhã cedo");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    expect(await screen.findByText("Medição adiada pra amanhã")).toBeVisible();
    expect(await db.estado.where("chave").startsWith("adiamento:").count()).toBe(0);
    r.unmount();
    relogio.hoje = "2026-12-24";
    relogio.tarde = false;
    montar();
    expect(await screen.findByText(/ficou pra trás/)).toBeVisible();
    expect(screen.getByRole("button", { name: ADIAR })).toBeVisible();
  });
  it("de manhã não aparece", async () => {
    montar();
    await screen.findByRole("button", { name: ADIAR });
    expect(screen.queryByRole("button", { name: "Medir amanhã cedo" })).toBeNull();
  });
});

describe("celular novo", () => {
  it("da trava dá pra abrir Ajustes e restaurar sem gastar o adiamento", async () => {
    const { router } = montar();
    await userEvent.click(await screen.findByRole("link", { name: "Celular novo? Restaurar backup" }));
    expect(await screen.findByRole("region", { name: "Backup" }, { timeout: 5000 })).toBeVisible();
    expect(router.state.location.pathname).toBe("/ajustes");
    expect(await db.estado.where("chave").startsWith("adiamento:").count()).toBe(0);
  });
  it("depois de começar a medir, o link some", async () => {
    await gravarMedicao(MASSA, 76.6, SEMANAL);
    relogio.hoje = MENSAL; // completa: pesagem feita não fecha
    await gravarMedicao(MASSA, 76.4, MENSAL);
    montar();
    await screen.findByRole("button", { name: "Continuar medindo" });
    expect(screen.queryByRole("link", { name: /Restaurar backup/ })).toBeNull();
  });
});

describe("adiar", () => {
  it("pede confirmação no lugar; 'Cancelar' não gasta o adiamento", async () => {
    const { router } = montar();
    await tocar(ADIAR);
    expect(screen.getByText("Adiar pra amanhã? Só dá 1 vez por medição.")).toBeVisible();
    for (const nome of ["Adiar", "Cancelar"]) expect(screen.getByRole("button", { name: nome })).toHaveClass("min-h-toque");
    expect(await db.estado.where("chave").startsWith("adiamento:").count()).toBe(0);
    await tocar("Cancelar");
    expect(screen.getByRole("button", { name: ADIAR })).toBeVisible();
    expect(await db.estado.where("chave").startsWith("adiamento:").count()).toBe(0);
    expect(router.state.location.pathname).toBe("/medir");
  });
  it("já adiada: sem bronca e sem dizer que o app está fechado; 'Voltar pro app' leva ao Início com replace", async () => {
    await adiar(SEMANAL, SEMANAL);
    const { router } = montar("/medir");
    await screen.findByRole("button", { name: "Começar" });
    expect(screen.getByText("Adiada pra amanhã")).toBeVisible();
    expect(screen.queryByText(/Você já adiou/)).toBeNull();
    expect(screen.queryByText(/O app abre depois disso/)).toBeNull();
    await tocar("Voltar pro app");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });
  it("adiar: volta pro Início; no dia seguinte trava sem a opção de adiar", async () => {
    const r = montar();
    await tocar(ADIAR);
    await tocar("Adiar");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    r.unmount();
    relogio.hoje = "2026-12-24";
    montar();
    expect(await screen.findByText("Você já adiou esta medição uma vez.")).toBeVisible();
    expect(screen.queryByText(/Adiar pra amanhã/)).toBeNull();
  });
  it("quem adiou ainda pode medir no mesmo dia, e terminar mostra a conclusão", async () => {
    await adiar(SEMANAL, SEMANAL);
    montar("/medir");
    await tocar("Começar");
    await digitar("76,6");
    expect(await titulo("Medição concluída")).toBeVisible();
  });
  it("item com alvo medir mostra 'Ir medir' e não marca", async () => {
    await adiar(SEMANAL, SEMANAL);
    const { router } = montar("/item/registrar");
    await tocar("Ir medir");
    expect(router.state.location.pathname).toBe("/medir");
    expect(await screen.findByRole("button", { name: "Começar" })).toBeVisible();
    expect(await db.marcacoes.count()).toBe(0);
  });
});

describe("dia de medir vira às 4h", () => {
  // 00:20 da quinta: o relógio já diz 24, o dia de medir ainda é a quarta 23.
  const madrugada = () => {
    relogio.hoje = "2026-12-24";
    relogio.deMedir = SEMANAL;
  };
  it("o peso salvo de madrugada fica com a data do dia de medir", async () => {
    madrugada();
    montar();
    expect(await screen.findByText("Hoje é dia de medir")).toBeVisible();
    await tocar("Começar");
    await digitar("76,6");
    expect(await titulo("Medição concluída")).toBeVisible();
    expect((await historico(MASSA)).at(-1)).toMatchObject({ data: SEMANAL, valor: 76.6 });
  });
  it("adiar de madrugada vale até o dia seguinte do dia de medir", async () => {
    madrugada();
    montar();
    await tocar(ADIAR);
    await tocar("Adiar");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    expect(await db.estado.get(`adiamento:${SEMANAL}`)).toMatchObject({ valor: "2026-12-24" });
  });
});

describe("sem balança hoje", () => {
  it("antes de adiar não aparece: a saída é o adiar", async () => {
    montar();
    await tocar("Começar");
    await screen.findByRole("textbox");
    expect(screen.queryByRole("button", { name: "Sem balança hoje" })).toBeNull();
  });
  it("já adiada: pede confirmação no lugar, pula a pesagem da semana, libera o app e o 'Desfazer' volta pro peso", async () => {
    await adiar(SEMANAL, SEMANAL);
    relogio.hoje = "2026-12-24";
    const { router } = montar();
    await tocar("Começar");
    await tocar("Sem balança hoje");
    expect(screen.getByText("Pular a pesagem desta semana?")).toBeVisible();
    await tocar("Cancelar");
    expect(await db.estado.get(`medir:${SEMANAL}`)).toBeUndefined();
    await tocar("Sem balança hoje");
    await tocar("Pular a pesagem");
    expect(await titulo("Medição concluída")).toBeVisible();
    expect(await screen.findByText("Pesagem pulada nesta semana.")).toBeVisible();
    expect(await db.estado.get(`medir:${SEMANAL}`)).toMatchObject({ valor: { pesagemPulada: true } });
    await tocar("Desfazer");
    expect(await titulo("Massa")).toBeVisible();
    await tocar("Sem balança hoje");
    await tocar("Pular a pesagem");
    await tocar("Ir pro app");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
  });
});

describe("passo de uma medida", () => {
  it("o passo do peso começa pelo campo; 'Como pesar' recolhido abre o desenho e o como", async () => {
    montar();
    await tocar("Começar");
    const campo = await screen.findByRole("textbox");
    expect(await screen.findByText("da última vez: 77 kg")).toBeVisible();
    expect(within(screen.getByRole("list", { name: "Resumo" })).getByRole("listitem")).toHaveTextContent("Até as últimas repetições");
    const instrucao = CATALOGO.instrucoes["i-registrar-massa"];
    expect(screen.queryByRole("img", { name: "Como medir: Massa" })).toBeNull();
    expect(screen.queryByText(instrucao.passos[0])).toBeNull();
    const como = screen.getByRole("button", { name: "Como pesar" });
    expect(como).toHaveAttribute("aria-expanded", "false");
    // O campo e o Salvar vêm antes do como: acima da dobra.
    expect(campo.compareDocumentPosition(como) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Salvar" }).compareDocumentPosition(como) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await tocar("Como pesar");
    expect(como).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("img", { name: "Como medir: Massa" })).toBeVisible();
    expect(screen.getByText(instrucao.passos[0])).toBeVisible();
    expect(screen.queryByText(instrucao.praRenderMais)).toBeNull();
    await tocar("Ver tudo");
    expect(screen.getByText(instrucao.praRenderMais)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Não consegui medir esta" })).toBeNull(); // só na fita
  });
  it("texto que não é número diz o formato, sem vermelho; vazio e pela metade não dizem nada", async () => {
    montar();
    await tocar("Começar");
    const campo = await screen.findByRole("textbox");
    await screen.findByText("da última vez: 77 kg");
    expect(screen.queryByText(/Digite só o número/)).toBeNull();
    await userEvent.type(campo, "76,");
    expect(screen.queryByText(/Digite só o número/)).toBeNull();
    await userEvent.type(campo, "x");
    const dica = screen.getByText("Digite só o número (ex.: 77,5)");
    expect(dica).toBeVisible();
    expect(dica.className).not.toMatch(/text-acao/);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    await userEvent.clear(campo);
    expect(screen.queryByText(/Digite só o número/)).toBeNull();
  });
  it("campo vazio ou pela metade não salva, sem mensagem de erro enquanto digita", async () => {
    montar();
    await tocar("Começar");
    const campo = await screen.findByRole("textbox");
    expect(campo).toHaveAttribute("inputmode", "decimal");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    await userEvent.type(campo, "76,");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.type(campo, "6");
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled());
  });
  it("520 pede confirmação; Corrigir mantém no passo com o foco no campo; 'Está certo' salva", async () => {
    montar();
    await tocar("Começar");
    await digitar("520");
    expect(await screen.findByText(/fora do esperado/)).toBeVisible();
    await tocar("Corrigir");
    expect(screen.queryByText(/fora do esperado/)).toBeNull();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(await db.medicoes.where({ data: SEMANAL }).count()).toBe(0);
    await tocar("Salvar");
    await tocar("Está certo, salvar");
    expect(await titulo("Medição concluída")).toBeVisible();
    expect((await historico(MASSA)).at(-1)).toMatchObject({ valor: 520, data: SEMANAL });
  });
  it("salto grande mostra o valor anterior; mudar o texto tira a pergunta", async () => {
    montar();
    await tocar("Começar");
    await digitar("72,5");
    expect(await screen.findByText(/Da última vez foi 77 kg.*4,5 kg/)).toBeVisible();
    await userEvent.type(screen.getByRole("textbox"), "{Backspace}");
    expect(screen.queryByText(/Da última vez foi/)).toBeNull();
  });
  it("se a gravação falha: fica no passo, com o que ela digitou, e avisa", async () => {
    montar();
    await tocar("Começar");
    await screen.findByText("da última vez: 77 kg");
    vi.spyOn(db.medicoes, "add").mockRejectedValue(new Error("cheio"));
    await digitar("76,6");
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeVisible();
    expect(screen.getByRole("textbox")).toHaveValue("76,6");
    vi.mocked(db.medicoes.add).mockRestore();
    await tocar("Salvar");
    expect(await titulo("Medição concluída")).toBeVisible();
  });
});

describe("conclusão", () => {
  it("dia de peso: '76,6' + Salvar conclui e libera o app", async () => {
    const { router } = montar();
    await tocar("Começar");
    await digitar("76,6");
    expect(await titulo("Medição concluída")).toBeVisible();
    const variacao = await screen.findByText("▼ 0,4 kg");
    expect(variacao).toBeVisible();
    expect(variacao.className).toContain("text-texto-secundario"); // subir ou descer é só número
    expect(screen.queryByText(/Faça um backup/)).toBeNull();
    await tocar("Ir pro app");
    expect(await screen.findByText(FASE_UM)).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
  });
  it("número errado: 'Desfazer' no toast apaga o valor e volta pro passo, inclusive da conclusão", async () => {
    montar();
    await tocar("Começar");
    await digitar("76,6");
    await titulo("Medição concluída");
    expect(screen.getByText("Massa: 76,6 kg")).toBeVisible();
    await tocar("Desfazer");
    expect(await titulo("Massa")).toBeVisible();
    expect(await db.medicoes.where({ data: SEMANAL }).count()).toBe(0);
    await digitar("76,3");
    expect(await screen.findByText("▼ 0,7 kg")).toBeVisible();
  });
});

describe("banco que falha no meio da medição", () => {
  it("não diz que concluiu: avisa e 'Tentar de novo' recarrega a página", async () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});
    const recarregar = vi.spyOn(window.location, "reload").mockImplementation(() => {});
    montar();
    await tocar("Começar");
    await screen.findByRole("textbox");
    const real = db.transaction.bind(db) as (...a: unknown[]) => unknown;
    vi.spyOn(db, "transaction").mockImplementation(((...a: unknown[]) =>
      a[0] === "r" ? Promise.reject(new Error("banco quebrou")) : real(...a)) as never);
    await digitar("76,6");
    expect(await titulo("Não deu pra ler o que já foi salvo.")).toBeVisible();
    expect(screen.queryByText("Medição concluída")).toBeNull();
    const botao = screen.getByRole("button", { name: "Tentar de novo" });
    expect(botao).toHaveClass("min-h-toque");
    await userEvent.click(botao);
    expect(recarregar).toHaveBeenCalledTimes(1);
    expect(registro).toHaveBeenCalled();
  });
});

describe("corrigir na conclusão", () => {
  it("abre com o valor, salva na data da medição mesmo em outro dia, e o 'Desfazer' traz o número de volta", async () => {
    montar();
    await tocar("Começar");
    await digitar("76,6");
    await tocar("Corrigir Massa");
    const folha = await screen.findByRole("dialog", { name: "Corrigir Massa" });
    const campo = within(folha).getByRole("textbox");
    expect(campo).toHaveValue("76,6");
    expect(await within(folha).findByText("da última vez: 77 kg")).toBeVisible(); // a anterior, não a que está sendo corrigida
    virarODia("2026-12-24");
    await userEvent.clear(campo);
    await userEvent.type(campo, "76,3");
    await userEvent.click(within(folha).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByText("▼ 0,7 kg")).toBeVisible();
    expect((await historico(MASSA)).map((m) => [m.data, m.valor])).toEqual([[PERFIL.partida.data, 77], [SEMANAL, 76.3]]);
    await tocar("Desfazer");
    expect(await screen.findByText("▼ 0,4 kg")).toBeVisible();
  });
  it("usa a mesma conferência: absurdo pede confirmação antes de gravar", async () => {
    montar();
    await tocar("Começar");
    await digitar("76,6");
    await tocar("Corrigir Massa");
    const folha = await screen.findByRole("dialog", { name: "Corrigir Massa" });
    const campo = within(folha).getByRole("textbox");
    await within(folha).findByText(/da última vez/);
    await userEvent.clear(campo);
    expect(within(folha).getByRole("button", { name: "Salvar" })).toBeDisabled();
    await userEvent.type(campo, "766");
    await userEvent.click(within(folha).getByRole("button", { name: "Salvar" }));
    expect(within(folha).getByText(/fora do esperado/)).toBeVisible();
    await userEvent.click(within(folha).getByRole("button", { name: "Corrigir" }));
    expect(campo).toHaveFocus();
    expect((await historico(MASSA)).at(-1)?.valor).toBe(76.6);
  });
  it("dá pra corrigir duas vezes seguidas", async () => {
    montar();
    await tocar("Começar");
    await digitar("76,6");
    for (const [texto, variacao] of [["76,3", "▼ 0,7 kg"], ["76,2", "▼ 0,8 kg"]]) {
      await tocar("Corrigir Massa");
      const folha = await screen.findByRole("dialog", { name: "Corrigir Massa" });
      await within(folha).findByText(/da última vez/);
      await userEvent.clear(within(folha).getByRole("textbox"));
      await userEvent.type(within(folha).getByRole("textbox"), texto);
      await userEvent.click(within(folha).getByRole("button", { name: "Salvar" }));
      expect(await screen.findByText(variacao)).toBeVisible();
    }
  });
});

describe("virada do dia com a tela aberta", () => {
  it("a etapa e o número digitado continuam; gesto no meio do recálculo não grava com a situação velha", async () => {
    montar();
    await tocar("Começar");
    await screen.findByText(/da última vez/);
    await digitar("76,6", false);
    const campo = screen.getByRole("textbox");
    virarODia("2026-12-24");
    expect(screen.getByRole("textbox")).toBe(campo);
    act(() => screen.getByRole("button", { name: "Salvar" }).click()); // ainda recalculando
    await waitFor(() => expect(screen.getByTestId("medir")).toHaveAttribute("aria-busy", "false"));
    expect(screen.getByRole("textbox")).toBe(campo);
    expect(campo).toHaveValue("76,6");
    expect(await db.medicoes.where("data").above(PERFIL.partida.data).count()).toBe(0);
    await tocar("Salvar");
    await titulo("Medição concluída");
    expect((await historico(MASSA)).at(-1)).toMatchObject({ valor: 76.6, data: "2026-12-24" });
  });
});

describe("leitor de tela", () => {
  it("a abertura começa no topo, com o foco no título", async () => {
    montar();
    expect(await titulo("Hoje é dia de medir. Antes de tudo, 3 minutos")).toHaveFocus();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });
  it("o título focado da abertura leva o aviso de cima (atrasada ou adiada) junto", async () => {
    relogio.hoje = "2026-12-24";
    const { unmount } = montar();
    expect(await titulo("A medição de quarta ficou pra trás. Antes de tudo, 3 minutos")).toHaveFocus();
    unmount();
    relogio.hoje = SEMANAL;
    await adiar(SEMANAL, SEMANAL);
    montar("/medir");
    expect(await titulo("Adiada pra amanhã. Antes de tudo, 3 minutos")).toHaveFocus();
  });
  it("o título da medida diz em qual ela está", async () => {
    await ateAFita();
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    await tocar("Continuar medindo");
    expect(await screen.findByRole("heading", { level: 1, name: "Volta do quadril, 2 de 3" })).toHaveFocus();
  });
  it("o input de arquivo fica fora da árvore de acessibilidade; o botão abre ele, e 'Salvando' é anunciado", async () => {
    relogio.hoje = MENSAL;
    await gravarMedicao(MASSA, 76.6, MENSAL);
    montar();
    await tocar("Continuar medindo");
    const input = await entrada("frente");
    expect(input).toHaveAttribute("hidden");
    const abrir = vi.spyOn(input, "click").mockImplementation(() => {});
    await tocar("Adicionar frente");
    expect(abrir).toHaveBeenCalledTimes(1);
    let soltar = () => {};
    vi.spyOn(db.fotos, "add").mockReturnValue(new Promise((_, nao) => { soltar = () => nao(new Error("cheio")); }) as never);
    await mandar("frente");
    expect(await screen.findByText("Salvando frente")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Salvando frente" })).toBeDisabled();
    await act(async () => soltar());
  });
  it("a conclusão diz o que é valor e o que é variação", async () => {
    montar();
    await tocar("Começar");
    await digitar("76,6");
    expect(await screen.findByText("Valor: 76,6 kg. Variação: 0,4 kg a menos.")).toHaveClass("sr-only");
  });
});

describe("fotos", () => {
  beforeEach(async () => {
    relogio.hoje = MENSAL;
    await gravarMedicao(MASSA, 76.6, MENSAL);
  });
  it("foto enviada aparece com 'Trocar' e pede armazenamento persistente; o input não força a câmera", async () => {
    montar();
    await tocar("Continuar medindo");
    const input = await entrada("frente");
    expect(input).toHaveAttribute("accept", "image/*");
    expect(input).not.toHaveAttribute("capture");
    await mandar("frente");
    expect(await screen.findByRole("button", { name: "Trocar frente" })).toBeVisible();
    expect(persist).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Seguir" })).toBeDisabled();
  });
  it("o lado vem do perfil e 'tras' aparece como Costas", async () => {
    montar();
    await tocar("Continuar medindo");
    expect(await screen.findByText("Lado (direito)")).toBeVisible();
    expect(screen.getByRole("button", { name: "Adicionar lado (direito)" })).toBeVisible();
    expect(screen.getByText("Costas")).toBeVisible();
  });
  it("com as 3, continua nas fotos até 'Seguir', que leva às regras da fita", async () => {
    montar();
    await tocar("Continuar medindo");
    for (const v of VISTAS) await mandar(v);
    await waitFor(() => expect(screen.getByRole("button", { name: "Seguir" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Trocar costas" })).toBeVisible();
    await tocar("Seguir");
    expect(await screen.findByRole("img", { name: "Como medir: regras da fita" })).toBeVisible();
  });
  it("trocar uma foto de ontem substitui a dela, sem deixar a antiga", async () => {
    await gravarFoto(MENSAL, "frente", new Blob(["a"]));
    relogio.hoje = "2027-01-07";
    montar();
    await tocar("Continuar medindo");
    await screen.findByRole("button", { name: "Trocar frente" });
    const antes = (await db.fotos.toArray())[0].id;
    await mandar("frente");
    await waitFor(async () => expect((await db.fotos.toArray())[0].id).not.toBe(antes));
    expect(await db.fotos.count()).toBe(1);
  });
  it("'Sem fotos hoje' pede confirmação, pula pra fita e o 'Desfazer' traz as fotos de volta", async () => {
    montar();
    await tocar("Continuar medindo");
    await tocar("Sem fotos hoje");
    await tocar("Cancelar");
    expect(await titulo("Fotos")).toBeVisible();
    await tocar("Sem fotos hoje");
    await tocar("Pular as fotos");
    expect(await screen.findByRole("img", { name: "Como medir: regras da fita" })).toBeVisible();
    await tocar("Desfazer");
    expect(await titulo("Fotos")).toBeVisible();
  });
  it("fita já feita (mensal retomada): a 3ª foto não pula pra conclusão antes do 'Seguir'", async () => {
    for (const id of PERFIL.medidas.ids) if (id !== MASSA) await gravarMedicao(id, PERFIL.partida.medidas[id], MENSAL);
    montar();
    await tocar("Continuar medindo");
    for (const v of VISTAS) await mandar(v);
    await waitFor(() => expect(screen.getByRole("button", { name: "Seguir" })).toBeEnabled());
    await tocar("Seguir");
    expect(await titulo("Medição concluída")).toBeVisible();
    expect(await screen.findByText("As fotos ficam neste celular. Faça um backup.")).toBeVisible();
    expect(screen.getByRole("link", { name: /backup/i })).toHaveAttribute("href", "/ajustes");
  });
  it("revoga a URL da miniatura ao sair", async () => {
    await gravarFoto(MENSAL, "frente", new Blob(["a"]));
    const { unmount } = montar();
    await tocar("Continuar medindo");
    await screen.findByRole("button", { name: "Trocar frente" });
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:x");
  });
  it("os cartões só aparecem com as fotos já lidas", async () => {
    await gravarFoto(MENSAL, "frente", new Blob(["a"]));
    const vistos: string[] = [];
    const olho = new MutationObserver(() => {
      const b = document.querySelector('[data-testid="entrada-frente"]')?.parentElement?.querySelector("button");
      if (b) vistos.push(b.getAttribute("aria-label")!);
    });
    olho.observe(document.body, { childList: true, subtree: true, attributes: true });
    montar();
    await tocar("Continuar medindo");
    await screen.findByRole("button", { name: "Trocar frente" });
    olho.disconnect();
    expect(new Set(vistos)).toEqual(new Set(["Trocar frente"]));
  });
  it("foto que não grava: avisa e o cartão continua vazio", async () => {
    vi.spyOn(db.fotos, "add").mockRejectedValue(new Error("cheio"));
    montar();
    await tocar("Continuar medindo");
    await mandar("frente");
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeVisible();
    expect(await screen.findByRole("button", { name: "Adicionar frente" })).toBeEnabled();
  });
});

describe("fita", () => {
  beforeEach(ateAFita);

  it("antes da primeira medida aparecem as regras, uma vez", async () => {
    montar();
    await tocar("Continuar medindo");
    expect(await screen.findByRole("img", { name: "Como medir: regras da fita" })).toBeVisible();
    await tocar("Entendi, começar");
    expect(await titulo("Volta da cintura")).toBeVisible();
    expect(screen.getByText("1 de 3")).toBeVisible();
  });
  it("retomada no meio da fita: vai direto pra próxima, sem repetir as regras", async () => {
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    await tocar("Continuar medindo");
    expect(await titulo("Volta do quadril")).toBeVisible();
    expect(screen.getByText("2 de 3")).toBeVisible();
  });
  it("cada etapa começa no topo, com o foco no título e o campo vazio", async () => {
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    await tocar("Continuar medindo");
    await titulo("Volta do quadril");
    vi.mocked(window.scrollTo).mockClear();
    await digitar("100");
    const h1 = await titulo("Volta do ombro");
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(h1).toHaveFocus();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
  it("'Não consegui medir esta' pede confirmação, pula e o 'Desfazer' volta", async () => {
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    await tocar("Continuar medindo");
    await titulo("Volta do quadril");
    await tocar("Não consegui medir esta");
    expect(await titulo("Volta do quadril")).toBeVisible();
    await tocar("Pular esta medida");
    expect(await titulo("Volta do ombro")).toBeVisible();
    await tocar("Desfazer");
    expect(await titulo("Volta do quadril")).toBeVisible();
  });
  it("a conclusão compara cada medida feita com a anterior e não inventa a pulada", async () => {
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    await tocar("Continuar medindo");
    await digitar("101");
    await titulo("Volta do ombro");
    await tocar("Não consegui medir esta");
    await tocar("Pular esta medida");
    await titulo("Medição concluída");
    const linhas = within(await screen.findByRole("list", { name: "Medidas" })).getAllByRole("listitem");
    expect(linhas.map((l) => l.textContent)).toEqual([
      expect.stringMatching(/^Massa.*76,6 kg.*▼ 0,4 kg/),
      expect.stringMatching(/^Volta da cintura.*92 cm.*▼ 1 cm/),
      expect.stringMatching(/^Volta do quadril.*101 cm.*▲ 1 cm/),
    ]);
  });
});

describe("animação e toque", () => {
  it("com movimento reduzido a etapa entra seca; sem ele, desliza 24 px com fade", async () => {
    const r = montar();
    await tocar("Começar");
    await titulo("Massa");
    const seca = screen.getByTestId("etapa");
    expect([seca.style.opacity, seca.style.transform].join("")).toMatch(/^1?(none)?$/);
    r.unmount();
    movimentoReduzido(false);
    montar();
    await tocar("Começar");
    const anima = await screen.findByTestId("etapa");
    expect(anima.style.transform).toMatch(/translateX/);
  });
  it("todo alvo de toque tem min-h-toque e nenhum texto expõe, da abertura à conclusão", async () => {
    await ateAFita();
    await db.fotos.clear();
    await gravarMedicao("volta-cintura", 92, MENSAL);
    montar();
    const conferir = () => {
      for (const el of Array.from(document.querySelectorAll<HTMLElement>("button, a"))) expect(el.className, el.textContent ?? "").toMatch(/(^|\s)min-h-toque(\s|$)/);
      for (const t of textosParaDiscricao()) expect(PERFIL.expoe(t), t).toBe(false);
    };
    await screen.findByText("Hoje é dia de medir");
    conferir();
    await tocar("Continuar medindo");
    await titulo("Fotos");
    conferir();
    await tocar("Sem fotos hoje");
    conferir();
    await tocar("Pular as fotos");
    await titulo("Volta do quadril");
    await tocar("Ver tudo");
    conferir();
    await digitar("100");
    await titulo("Volta do ombro");
    await digitar("110");
    await titulo("Medição concluída");
    conferir();
  });
});
