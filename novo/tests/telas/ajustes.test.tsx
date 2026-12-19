import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-21" }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
  passouDaManha: () => false, // manhã: a abertura oferece o adiar
}));
// Mock parcial (P24): a preferência de som é a de verdade; só o áudio é espião.
vi.mock("@/ui/som", async (original) => ({
  ...(await original<typeof import("@/ui/som")>()),
  tocarSom: vi.fn(),
}));
vi.mock("@/medir/arquivo", () => ({ exportarArquivo: vi.fn(async () => "compartilhado") }));

import { rotas } from "@/rotas";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { NOME_ACADEMIA } from "@/dados/academia";
import { gravarEstado } from "@/dados/estado";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";
import { iniciarSom } from "@/dados/som";
import { exportarArquivo } from "@/medir/arquivo";
import { gerarArquivoDeBackup, montarBackup } from "@/medir/backup";
import { cifrar } from "@/medir/cifra";
import { adiar, lerDiaDeMedir } from "@/medir/situacao";
import { preferenciaSom, tocarSom } from "@/ui/som";
import { SecaoSons } from "@/telas/ajustes/SecaoSons";
import { movimentoReduzido } from "../ui/ajuda";

const IDS = PERFIL.medidas.ids;
const N = IDS.length; // 4 no perfil de exemplo
// Perto da partida do exemplo (77 / 93 / 100 / 110), nunca os dela.
const VALORES = [76.4, 92, 101, 109];

async function zerar() {
  db.close();
  await db.delete();
  await db.open();
}

beforeEach(async () => {
  relogio.hoje = "2026-12-21";
  window.history.replaceState(null, "");
  await zerar();
  await semearPartida();
  await iniciarSom();
  vi.mocked(tocarSom).mockClear();
  vi.mocked(exportarArquivo).mockReset();
  vi.mocked(exportarArquivo).mockResolvedValue("compartilhado");
  movimentoReduzido(true);
});
afterEach(() => vi.restoreAllMocks());

function montar(caminho = "/ajustes") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return { router, ...render(<RouterProvider router={router} />) };
}
const secao = (nome: string) => screen.findByRole("region", { name: nome });

/** Um backup com 2N medições (partida + uma fita) e o que mais vier; aqui fica só a partida (N). */
async function arquivoDeBackup(antes?: () => Promise<void>): Promise<File> {
  for (const [i, id] of IDS.entries()) await gravarMedicao(id, VALORES[i], "2026-12-18");
  await antes?.();
  const { blob } = await gerarArquivoDeBackup("2026-12-18", "segredo1");
  const texto = await blob.text();
  await zerar();
  await semearPartida();
  return new File([texto], "treino-2026-12-18.txt", { type: "text/plain" });
}

async function abrirArquivo(arquivo: File, senha = "segredo1") {
  const user = userEvent.setup();
  montar();
  const backup = await secao("Backup");
  await user.type(within(backup).getByLabelText("Senha do backup"), senha);
  await user.upload(within(backup).getByTestId("entrada-backup"), arquivo);
  return { user, backup };
}

describe("/ajustes — dia de medir", () => {
  it("os 7 dias em duas linhas, com o padrão marcado depois de carregar", async () => {
    montar();
    const dia = await secao("Dia de medir");
    const botoes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((d) => within(dia).getByRole("button", { name: d }));
    expect(botoes[0].parentElement).toHaveClass("grid-cols-4");
    await waitFor(() => expect(within(dia).getByRole("button", { name: "qua" })).toHaveAttribute("aria-pressed", "true"));
    for (const b of botoes) if (b.textContent !== "qua") expect(b).toHaveAttribute("aria-pressed", "false");
    expect(within(dia).getByText("Se você ainda não se pesou nesta semana e o dia novo já passou, o app pede hoje.")).toBeVisible();
  });

  it("trocar o dia de medir grava e mostra a próxima", async () => {
    relogio.hoje = "2026-12-16";
    montar();
    const dia = await secao("Dia de medir");
    await within(dia).findByText(/^Próxima: /);
    fireEvent.click(within(dia).getByRole("button", { name: "sex" }));
    await waitFor(() => expect(within(dia).getByRole("button", { name: "sex" })).toHaveAttribute("aria-pressed", "true"));
    expect(await lerDiaDeMedir()).toBe(5);
    expect(await within(dia).findByText("Próxima: sexta, 25/12 (só peso)")).toBeVisible();
    expect(await screen.findByText("Dia de medir: sexta.")).toBeVisible();
  });

  it("depois de medir, a próxima nunca é hoje", async () => {
    relogio.hoje = "2026-12-16"; // a partida conta como a medição de hoje
    montar();
    const dia = await secao("Dia de medir");
    const proxima = await within(dia).findByText(/^Próxima: /);
    expect(proxima.textContent).not.toContain("16/12");
    expect(proxima.textContent).toMatch(/^Próxima: quarta, 23\/12 \(/);
  });

  it("com a medição adiada, mostra 'Medir hoje', que leva a /medir", async () => {
    relogio.hoje = "2026-12-23";
    await adiar("2026-12-23", "2026-12-23");
    const { router } = montar();
    const dia = await secao("Dia de medir");
    fireEvent.click(await within(dia).findByRole("button", { name: "Medir hoje" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/medir"));
  });

  it("sem adiamento, não há 'Medir hoje'", async () => {
    montar();
    const dia = await secao("Dia de medir");
    await within(dia).findByText(/^Próxima: /);
    expect(within(dia).queryByRole("button", { name: "Medir hoje" })).toBeNull();
  });
});

describe("/ajustes — âncora #backup", () => {
  it("chega rolado até o backup uma vez só (o ScrollRestoration rola; a tela não repete)", async () => {
    const rolar = vi.fn();
    const antes = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: rolar, configurable: true, writable: true });
    try {
      montar("/ajustes#backup");
      await secao("Backup");
      await screen.findByText(/^Último backup: /);
      const noBackup = rolar.mock.contexts.filter((el) => (el as HTMLElement).id === "backup");
      expect(noBackup).toHaveLength(1);
    } finally {
      if (antes) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", antes);
      else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    }
  });

  it("enquanto os sons carregam, a linha do volume já ocupa o lugar (o backup não desce depois)", () => {
    render(<SecaoSons />);
    // Primeiro quadro: o banco ainda não respondeu.
    const reserva = screen.getByTestId("linha-volume");
    expect(reserva).toHaveClass("min-h-toque");
    expect(reserva).toHaveAttribute("aria-hidden", "true");
  });
});

describe("/ajustes — academia", () => {
  it("um botão por academia do perfil, na ordem, e a padrão marcada", async () => {
    montar();
    const sec = await secao("Academia");
    const nomes = PERFIL.academias.ids.map((a) => NOME_ACADEMIA[a]);
    expect(within(sec).getAllByRole("button").map((b) => b.textContent)).toEqual(nomes);
    await waitFor(() =>
      expect(within(sec).getByRole("button", { name: NOME_ACADEMIA[PERFIL.academias.padrao] })).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("academia grava o estado", async () => {
    montar();
    const sec = await secao("Academia");
    fireEvent.click(within(sec).getByRole("button", { name: "Sul" }));
    await waitFor(async () => expect((await db.estado.get("academia"))?.valor).toBe("sul"));
    await waitFor(() => expect(within(sec).getByRole("button", { name: "Sul" })).toHaveAttribute("aria-pressed", "true"));
    expect(within(sec).getByRole("button", { name: "Norte" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("/ajustes — sons", () => {
  it("desligar 'Sons do app' grava som:ligado false e esconde o volume; ligar de novo mostra", async () => {
    montar();
    const sec = await secao("Sons");
    const chave = within(sec).getByRole("switch", { name: "Sons do app" });
    await waitFor(() => expect(chave).toHaveAttribute("aria-checked", "true"));
    expect(within(sec).getByRole("slider", { name: "Volume" })).toBeVisible();
    fireEvent.click(chave);
    await waitFor(async () => expect((await db.estado.get("som:ligado"))?.valor).toBe(false));
    await waitFor(() => expect(within(sec).queryByRole("slider")).toBeNull());
    expect(preferenciaSom().ligado).toBe(false);
    fireEvent.click(chave);
    await waitFor(async () => expect((await db.estado.get("som:ligado"))?.valor).toBe(true));
    expect(await within(sec).findByRole("slider", { name: "Volume" })).toBeVisible();
  });

  it("mudar o volume pra 30 grava som:volume 0.3 e toca 'check' uma vez", async () => {
    montar();
    const sec = await secao("Sons");
    const volume = await within(sec).findByRole("slider", { name: "Volume" });
    expect(volume).toHaveAttribute("min", "0");
    expect(volume).toHaveAttribute("max", "100");
    expect(volume).toHaveAttribute("step", "10");
    fireEvent.change(volume, { target: { value: "30" } });
    expect(tocarSom).not.toHaveBeenCalled(); // arrastar não toca a cada passo
    fireEvent.pointerUp(volume);
    expect(tocarSom).toHaveBeenCalledTimes(1);
    expect(tocarSom).toHaveBeenCalledWith("check");
    await waitFor(async () => expect((await db.estado.get("som:volume"))?.valor).toBe(0.3));
    expect(preferenciaSom().volume).toBe(0.3);
    expect(within(sec).getByText("30")).toBeVisible();
  });

  it("'Ouvir' toca o check, e a nota diz por onde sai o som", async () => {
    montar();
    const sec = await secao("Sons");
    fireEvent.click(await within(sec).findByRole("button", { name: "Ouvir" }));
    expect(tocarSom).toHaveBeenCalledWith("check");
    expect(within(sec).getByText("Os sons saem pelo volume de mídia do celular. Eles tocam mesmo com as animações reduzidas.")).toBeVisible();
  });
});

describe("/ajustes — backup, exportar", () => {
  const COMPARTILHAR = "Compartilhar (Drive, e-mail)";
  const SALVAR = "Salvar no celular";
  const DOWNLOADS =
    "O arquivo ficou na pasta Downloads deste celular. Mande pro Drive ou pro seu e-mail: se o celular sumir, ele some junto.";

  async function preencher(senha: string, repita: string) {
    const user = userEvent.setup();
    montar();
    const sec = await secao("Backup");
    await user.type(within(sec).getByLabelText("Senha"), senha);
    await user.type(within(sec).getByLabelText("Repita a senha"), repita);
    await user.click(within(sec).getByRole("button", { name: "Gerar backup" }));
    return { user, sec };
  }
  /** Gera e espera os dois botões de entregar. */
  async function gerado() {
    const r = await preencher("segredo1", "segredo1");
    await within(r.sec).findByRole("button", { name: COMPARTILHAR }, { timeout: 5000 });
    return r;
  }

  it("mostra o texto, o aviso franco e 'nunca'", async () => {
    montar();
    const sec = await secao("Backup");
    expect(sec).toHaveAttribute("id", "backup");
    expect(
      within(sec).getByText(
        "Seus dados e fotos só existem neste celular. O backup é um arquivo protegido por senha que você guarda onde quiser (Drive, e-mail pra você).",
      ),
    ).toBeVisible();
    expect(within(sec).getByText("Sem a senha, o backup não abre. Anote a senha num lugar seguro.")).toBeVisible();
    expect(await within(sec).findByText("Último backup: nunca")).toBeVisible();
    expect(within(sec).getByLabelText("Senha")).toHaveAttribute("type", "password");
    expect(within(sec).getByLabelText("Senha")).toHaveAttribute("autocomplete", "new-password");
    expect(within(sec).getByLabelText("Senha do backup")).toHaveAttribute("autocomplete", "current-password");
    expect(within(sec).getByTestId("entrada-backup")).not.toHaveAttribute("accept");
  });

  it("senha curta não gera", async () => {
    const { sec } = await preencher("abc", "abc");
    expect(await within(sec).findByText("Use pelo menos 6 caracteres.")).toBeVisible();
    expect(within(sec).queryByRole("button", { name: COMPARTILHAR })).toBeNull();
  });

  it("senhas diferentes não geram", async () => {
    const { sec } = await preencher("segredo1", "segredo2");
    expect(await within(sec).findByText("As senhas não batem.")).toBeVisible();
    expect(within(sec).queryByRole("button", { name: COMPARTILHAR })).toBeNull();
  });

  it("gerar não entrega nem conta como backup: aparecem 'Compartilhar' e 'Salvar no celular'", async () => {
    const { sec } = await gerado();
    expect(within(sec).getByRole("button", { name: SALVAR })).toBeEnabled();
    expect(exportarArquivo).not.toHaveBeenCalled();
    expect(await db.estado.get("ultimoBackupEm")).toBeUndefined();
    expect(within(sec).getByText("Último backup: nunca")).toBeVisible();
  });

  it("compartilhar (toque novo) entrega o arquivo gerado e grava o último backup", async () => {
    const { user, sec } = await gerado();
    await user.click(within(sec).getByRole("button", { name: COMPARTILHAR }));
    expect(await within(sec).findByText("Último backup: hoje", undefined, { timeout: 5000 })).toBeVisible();
    expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe("2026-12-21");
    const [nome, blob, modo] = vi.mocked(exportarArquivo).mock.calls[0];
    expect(nome).toBe("treino-2026-12-21.txt");
    expect(blob.type).toBe("text/plain");
    expect(modo).toBe("share");
  });

  it("salvar no celular baixa, avisa sem amenizar onde ficou e grava o último backup", async () => {
    vi.mocked(exportarArquivo).mockResolvedValue("baixado");
    const { user, sec } = await gerado();
    await user.click(within(sec).getByRole("button", { name: SALVAR }));
    expect(await within(sec).findByText(DOWNLOADS, undefined, { timeout: 5000 })).toBeVisible();
    expect(vi.mocked(exportarArquivo).mock.calls[0][2]).toBe("download");
    expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe("2026-12-21");
  });

  it("compartilhar pendente: os botões seguem ativos, diz pra salvar no celular, e só conta quando entrega", async () => {
    let soltar!: (r: "compartilhado" | "cancelado") => void;
    vi.mocked(exportarArquivo).mockReturnValueOnce(new Promise((r) => (soltar = r)));
    const { user, sec } = await gerado();
    await user.click(within(sec).getByRole("button", { name: COMPARTILHAR }));
    expect(await within(sec).findByText("Se a folha não abriu, salve no celular.")).toBeVisible();
    expect(within(sec).getByRole("button", { name: COMPARTILHAR })).toBeEnabled();
    expect(within(sec).getByRole("button", { name: SALVAR })).toBeEnabled();
    expect(await db.estado.get("ultimoBackupEm")).toBeUndefined();
    vi.mocked(exportarArquivo).mockResolvedValueOnce("baixado");
    await user.click(within(sec).getByRole("button", { name: SALVAR }));
    expect(await within(sec).findByText(DOWNLOADS)).toBeVisible();
    expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe("2026-12-21");
    await act(async () => soltar("cancelado"));
    expect(within(sec).getByText(DOWNLOADS)).toBeVisible();
    expect(within(sec).queryByRole("alert")).toBeNull();
  });

  it("cancelar o compartilhar não conta como backup nem mostra erro, e os botões continuam", async () => {
    vi.mocked(exportarArquivo).mockResolvedValue("cancelado");
    const { user, sec } = await gerado();
    await user.click(within(sec).getByRole("button", { name: COMPARTILHAR }));
    await waitFor(() => expect(exportarArquivo).toHaveBeenCalled());
    await waitFor(() => expect(within(sec).queryByText("Se a folha não abriu, salve no celular.")).toBeNull());
    expect(await db.estado.get("ultimoBackupEm")).toBeUndefined();
    expect(within(sec).getByText("Último backup: nunca")).toBeVisible();
    expect(within(sec).getByRole("button", { name: SALVAR })).toBeEnabled();
    expect(within(sec).queryByRole("alert")).toBeNull();
  });

  it("'Gerando…' só durante a geração, com o botão desabilitado", async () => {
    let soltar!: () => void;
    const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, "encrypt").mockImplementationOnce(
      (...a: Parameters<typeof encrypt>) => new Promise((r) => (soltar = () => r(encrypt(...a)))),
    );
    const { sec } = await preencher("segredo1", "segredo1");
    const botao = await within(sec).findByRole("button", { name: "Gerando…" }, { timeout: 5000 });
    expect(botao).toBeDisabled();
    await waitFor(() => expect(soltar).toBeDefined(), { timeout: 5000 });
    await act(async () => soltar());
    expect(await within(sec).findByRole("button", { name: COMPARTILHAR }, { timeout: 5000 })).toBeEnabled();
    expect(within(sec).queryByText("Gerando…")).toBeNull();
  });

  it("trocar a senha depois de gerar descarta o arquivo gerado", async () => {
    const { user, sec } = await gerado();
    await user.type(within(sec).getByLabelText("Senha"), "x");
    expect(within(sec).queryByRole("button", { name: COMPARTILHAR })).toBeNull();
    expect(within(sec).getByRole("button", { name: "Gerar backup" })).toBeVisible();
  });

  it("backup que não dá pra gerar mostra a mensagem do erro e não grava nada", async () => {
    // Linha ruim só fica de fora; o erro "dados" sobra quando nada pode ser gerado (aqui, a cifra falha).
    vi.spyOn(crypto.subtle, "encrypt").mockRejectedValueOnce(new RangeError("grande demais"));
    const { sec } = await preencher("segredo1", "segredo1");
    expect(await within(sec).findByText("Há dados que o app não consegue salvar no backup. Nada foi gerado.")).toBeVisible();
    expect(within(sec).queryByRole("button", { name: COMPARTILHAR })).toBeNull();
    expect(await db.estado.get("ultimoBackupEm")).toBeUndefined();
  });

  it("linha ilegível fica de fora e a tela diz quantas, de qual tabela", async () => {
    await db.medicoes.add({ medida: IDS[0], valor: Number.NaN, data: "2026-12-18" });
    const { user, sec } = await gerado();
    expect(within(sec).getByText("Medições: 1 ficou de fora do backup: não deu pra ler.")).toBeVisible();
    await user.click(within(sec).getByRole("button", { name: COMPARTILHAR }));
    await waitFor(async () => expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe("2026-12-21")); // o resto foi salvo
  });

  it("status: há {n} dias", async () => {
    await gravarEstado("ultimoBackupEm", "2026-12-11");
    montar();
    expect(await within(await secao("Backup")).findByText("Último backup: há 10 dias")).toBeVisible();
  });
});

describe("/ajustes — backup, importar", () => {
  it("importar mostra o que vai substituir e Cancelar não muda nada", async () => {
    const arquivo = await arquivoDeBackup();
    const { user, backup } = await abrirArquivo(arquivo);
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    expect(within(cartao).getByText(`Medições: ${2 * N} no arquivo · ${N} aqui`)).toBeVisible();
    expect(within(cartao).getByText("Backup de 18/12/2026")).toBeVisible();
    await user.click(within(cartao).getByRole("button", { name: "Cancelar" }));
    expect(within(backup).queryByRole("group", { name: "Vai substituir" })).toBeNull();
    expect(await db.medicoes.count()).toBe(N);
  });

  it("Substituir tudo pede confirmação no lugar e restaura", async () => {
    const arquivo = await arquivoDeBackup();
    const { user, backup } = await abrirArquivo(arquivo);
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    await user.click(within(cartao).getByRole("button", { name: "Substituir tudo" }));
    expect(await db.medicoes.count()).toBe(N); // ainda não
    await user.click(within(cartao).getByRole("button", { name: "Sim, substituir tudo" }));
    expect(await within(backup).findByText("Backup restaurado.")).toBeVisible();
    expect(await db.medicoes.count()).toBe(2 * N);
    expect(within(backup).getByText("Último backup: há 3 dias")).toBeVisible(); // o do arquivo (P17)
  });

  it("com mais medições aqui do que no arquivo, o cartão diz que o que não está no arquivo some", async () => {
    const arquivo = await arquivoDeBackup();
    for (const d of ["2026-12-19", "2026-12-20", "2026-12-21"]) for (const [i, id] of IDS.entries()) await gravarMedicao(id, VALORES[i], d);
    const { backup } = await abrirArquivo(arquivo);
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    expect(within(cartao).getByText(`Medições: ${2 * N} no arquivo · ${4 * N} aqui`)).toBeVisible();
    expect(within(cartao).getByText("O que está neste celular e não está no arquivo some.")).toBeVisible();
  });

  it("com menos aqui do que no arquivo, sem a linha do que some", async () => {
    const { backup } = await abrirArquivo(await arquivoDeBackup());
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    expect(within(cartao).queryByText("O que está neste celular e não está no arquivo some.")).toBeNull();
  });

  it("restaurou e a trava voltou: Ajustes fica aberto com o aviso, e a próxima aba leva pra /medir com 'Backup restaurado.'", async () => {
    relogio.hoje = "2026-12-23"; // dia de medir do exemplo
    const arquivo = await arquivoDeBackup();
    await adiar("2026-12-23", "2026-12-23"); // o app está solto; o backup não tem o adiamento
    const { user, backup } = await abrirArquivo(arquivo);
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    await user.click(within(cartao).getByRole("button", { name: "Substituir tudo" }));
    await user.click(within(cartao).getByRole("button", { name: "Sim, substituir tudo" }));
    expect(await within(backup).findByText("Backup restaurado.", undefined, { timeout: 5000 })).toBeVisible();
    await user.click(within(screen.getByRole("navigation", { name: "Abas" })).getAllByRole("link")[0]);
    expect(await screen.findByRole("button", { name: "Começar" }, { timeout: 5000 })).toBeVisible();
    expect(screen.getByText("Backup restaurado.")).toBeVisible();
  });

  it("restaurar um backup com som:ligado false desliga o som na hora", async () => {
    const arquivo = await arquivoDeBackup(() => gravarEstado("som:ligado", false));
    expect(preferenciaSom().ligado).toBe(true);
    const { user, backup } = await abrirArquivo(arquivo);
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    await user.click(within(cartao).getByRole("button", { name: "Substituir tudo" }));
    await user.click(within(cartao).getByRole("button", { name: "Sim, substituir tudo" }));
    await within(backup).findByText("Backup restaurado.");
    await waitFor(() => expect(preferenciaSom().ligado).toBe(false));
    await waitFor(() => expect(screen.getByRole("switch", { name: "Sons do app" })).toHaveAttribute("aria-checked", "false"));
  });

  it("tabela do arquivo sem nada legível: o cartão diz que a daqui fica como está", async () => {
    const c = await montarBackup("2026-12-18");
    const tabelas = { ...c.tabelas, fotos: [{ id: 3, data: "2026-12-18", vista: "lado" }] };
    const dados = await cifrar(JSON.stringify({ ...c, tabelas }), "segredo1");
    const texto = JSON.stringify({ app: "treino-novo", formato: 1, criadoEm: "2026-12-18", dados });
    const { backup } = await abrirArquivo(new File([texto], "treino-2026-12-18.txt"));
    const cartao = await within(backup).findByRole("group", { name: "Vai substituir" }, { timeout: 5000 });
    expect(within(cartao).getByText("Fotos: nada legível no arquivo; as daqui ficam como estão.")).toBeVisible();
  });

  it("senha errada no importar avisa e não muda nada", async () => {
    const arquivo = await arquivoDeBackup();
    const { backup } = await abrirArquivo(arquivo, "outra-senha");
    expect(await within(backup).findByText("Senha errada ou arquivo danificado.", undefined, { timeout: 5000 })).toBeVisible();
    expect(within(backup).queryByRole("group", { name: "Vai substituir" })).toBeNull();
    expect(await db.medicoes.count()).toBe(N);
  });

  it("arquivo que não é backup avisa", async () => {
    const { backup } = await abrirArquivo(new File(["oi"], "nota.txt"));
    expect(await within(backup).findByText("Esse arquivo não é um backup deste app.")).toBeVisible();
  });

  it("sem a senha, pede a senha antes de escolher o arquivo", async () => {
    const user = userEvent.setup();
    montar();
    const backup = await secao("Backup");
    await user.click(within(backup).getByRole("button", { name: "Restaurar de um arquivo" }));
    expect(await within(backup).findByText("Digite a senha do backup antes de escolher o arquivo.")).toBeVisible();
  });
});

describe("lembrete no Progresso e barra de abas", () => {
  it("Progresso mostra o lembrete quando nunca fez backup", async () => {
    montar("/progresso");
    expect(await screen.findByText("Você ainda não fez backup.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Fazer agora" })).toHaveAttribute("href", expect.stringContaining("/ajustes#backup"));
  });

  it("com data ilegível, também diz que nunca fez", async () => {
    await gravarEstado("ultimoBackupEm", "ontem");
    montar("/progresso");
    expect(await screen.findByText("Você ainda não fez backup.")).toBeVisible();
  });

  it("backup vencido diz há quantos dias", async () => {
    await gravarEstado("ultimoBackupEm", "2026-12-01");
    montar("/progresso");
    expect(await screen.findByText("Seu último backup foi há 20 dias.")).toBeVisible();
  });

  it("data do último backup no futuro: diz que não confere", async () => {
    await gravarEstado("ultimoBackupEm", "2027-03-01");
    montar("/progresso");
    expect(await screen.findByText("A data do seu último backup não confere. Faça um agora.")).toBeVisible();
  });

  it("backup em dia: sem lembrete", async () => {
    await gravarEstado("ultimoBackupEm", "2026-12-20");
    montar("/progresso");
    await screen.findByRole("heading", { level: 1, name: "Progresso" });
    await screen.findByText(/^Medição 1/);
    expect(screen.queryByText(/backup/i)).toBeNull();
  });

  it("a aba Progresso fica acesa em /ajustes", async () => {
    montar();
    await secao("Backup");
    expect(within(screen.getByRole("navigation", { name: "Abas" })).getByRole("link", { name: /Progresso/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
