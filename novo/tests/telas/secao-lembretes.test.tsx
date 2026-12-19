import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// E6, Task 24: a seção "Lembretes" de /ajustes, com o perfil de exemplo (horários do exemplo, não os dela).

const relogio = vi.hoisted(() => ({ hoje: "2026-12-21", ms: new Date(2026, 11, 21, 20, 0).getTime() }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
  hojeDaNoite: () => relogio.hoje,
  agoraMs: () => relogio.ms,
  passouDaManha: () => false,
}));
vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));
const nativo = vi.hoisted(() => ({ ligado: false }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => nativo.ligado } }));
vi.mock("@capacitor/app", () => ({ App: { addListener: vi.fn(async () => ({ remove: async () => {} })) } }));
const plugin = vi.hoisted(() => ({
  createChannel: vi.fn(async () => {}),
  checkPermissions: vi.fn(async () => ({ display: "granted" })),
  requestPermissions: vi.fn(async () => ({ display: "granted" })),
  checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: "granted" })),
  changeExactNotificationSetting: vi.fn(async () => ({})),
  getPending: vi.fn(async () => ({ notifications: [] })),
  cancel: vi.fn(async () => {}),
  schedule: vi.fn(async () => ({})),
  addListener: vi.fn(async () => ({ remove: async () => {} })),
}));
vi.mock("@capacitor/local-notifications", () => ({ LocalNotifications: plugin }));
vi.mock("@/nativo/capacitor", async (original) => {
  const real = await original<typeof import("@/nativo/capacitor")>();
  return { ...real, ativarLembretes: vi.fn(real.ativarLembretes), testarLembrete: vi.fn(real.testarLembrete), pedirAlarmeExato: vi.fn(real.pedirAlarmeExato) };
});

import { PERFIL } from "@perfil";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { db } from "@/dados/banco";
import { salvarConfigLembrete } from "@/dados/lembretes";
import { marcar } from "@/dados/marcacoes";
import { semearPartida } from "@/dados/medicoes";
import { ativarLembretes, ID_TESTE, pedirAlarmeExato, testarLembrete } from "@/nativo/capacitor";
import { rotas } from "@/rotas";
import { SecaoLembretes } from "@/telas/ajustes/SecaoLembretes";
import { ProvedorDesfazer } from "@/ui/Desfazer";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const L = PERFIL.lembretes!;
const GUIA = CATALOGO.instrucoes[PERFIL.instrucoesDeTela!.naoPerturbe];
const LINK_GUIA = "Fazer só o Treino tocar com o celular quieto";

beforeEach(async () => {
  nativo.ligado = false;
  relogio.hoje = "2026-12-21"; // segunda, 20:00: noite de véspera de dia útil
  relogio.ms = new Date(2026, 11, 21, 20, 0).getTime();
  for (const f of Object.values(plugin)) f.mockClear();
  plugin.checkPermissions.mockImplementation(async () => ({ display: "granted" }));
  plugin.checkExactNotificationSetting.mockImplementation(async () => ({ exact_alarm: "granted" }));
  plugin.createChannel.mockImplementation(async () => {});
  vi.mocked(ativarLembretes).mockClear();
  vi.mocked(testarLembrete).mockClear();
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
  movimentoReduzido(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function montar() {
  return render(
    <MemoryRouter>
      <ProvedorDesfazer>
        <SecaoLembretes />
      </ProvedorDesfazer>
    </MemoryRouter>,
  );
}
const chave = (nome: string) => screen.findByRole("switch", { name: nome });
const linha = (id: string) => db.lembretes.get(id);

describe("SecaoLembretes", () => {
  it("nada aparece antes de a configuração carregar; depois, a chave geral e uma linha por tipo", async () => {
    montar();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(await chave("Todos os lembretes")).toHaveAttribute("aria-checked", "true");
    // O título da seção é "Lembretes": o interruptor geral não repete o nome (polimento final, P2).
    expect(screen.queryByRole("switch", { name: "Lembretes" })).toBeNull();
    expect(screen.getByText("Todos os lembretes")).toBeVisible();
    for (const nome of ["Manhã", "Pausas", "Treino", "Medidas", "PC", "Leitura"]) expect(screen.getByRole("switch", { name: nome })).toBeInTheDocument();
  });

  it("desligar 'Pausas' salva ligado:false e o toast permite desfazer", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await chave("Pausas"));
    await waitFor(async () => expect(await linha("pausa")).toEqual({ id: "pausa", ligado: false, intervaloMin: L.padrao.porTipo.pausa.intervaloMin }));
    await waitFor(() => expect(screen.getByRole("switch", { name: "Pausas" })).toHaveAttribute("aria-checked", "false"));
    await user.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await linha("pausa"))?.ligado).toBe(true));
  });

  it("intervalo 10 é corrigido para 30 ao sair do campo", async () => {
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Intervalo das pausas, em minutos");
    expect(campo).toHaveValue(L.padrao.porTipo.pausa.intervaloMin);
    await user.clear(campo);
    await user.type(campo, "10");
    await user.tab();
    expect(campo).toHaveValue(30);
    await waitFor(async () => expect((await linha("pausa"))?.intervaloMin).toBe(30));
    await user.clear(campo);
    await user.type(campo, "500");
    await user.tab();
    expect(campo).toHaveValue(120);
    await waitFor(async () => expect((await linha("pausa"))?.intervaloMin).toBe(120));
  });

  // Causa da instabilidade (Task 26): o campo copiava o valor salvo pra o rascunho num useEffect([valor]). O efeito é
  // passivo: sob carga ele roda depois da primeira tecla e devolve o número antigo ("40" + "10" = 4010 → 120). Qualquer
  // mudança do valor no banco com o campo em edição fazia o mesmo. Agora o rascunho só existe enquanto ela edita.
  it("o que ela digita no intervalo não é atropelado quando o valor salvo muda no meio da edição", async () => {
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Intervalo das pausas, em minutos");
    await user.clear(campo);
    await user.type(campo, "6");
    await act(async () => {
      await salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 90 });
      await salvarConfigLembrete({ id: "manha", ligado: true, hora: "06:55" }); // sentinela, gravada depois do 90
    });
    // A consulta reativa entregou a configuração com o 90 quando a hora da manhã (gravada depois) aparece.
    await waitFor(() => expect(screen.getByLabelText("Hora: Manhã")).toHaveValue("06:55"));
    expect(campo).toHaveValue(6);
    await user.type(campo, "0");
    await user.tab();
    expect(campo).toHaveValue(60);
    await waitFor(async () => expect((await linha("pausa"))?.intervaloMin).toBe(60));
  });

  it("fora da edição, o intervalo mostra o valor salvo, mesmo quando ele muda por fora", async () => {
    montar();
    const campo = await screen.findByLabelText("Intervalo das pausas, em minutos");
    await act(() => salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 75 }));
    await waitFor(() => expect(campo).toHaveValue(75));
  });

  it("a hora grava ao sair do campo, uma vez só, mesmo com o campo mudando várias vezes (teclado do computador)", async () => {
    montar();
    const hora = await screen.findByLabelText("Hora: Manhã");
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      hora.focus();
      for (const v of ["07:00", "07:10", "07:15"]) {
        set.call(hora, v);
        hora.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    // Uma gravação qualquer depois dos eventos: a fila do banco é em ordem, então quando ela chega à tela, uma
    // gravação da manhã disparada pelos eventos já teria chegado também.
    await act(() => salvarConfigLembrete({ id: "treino", ligado: true, hora: "18:05" }));
    await waitFor(() => expect(screen.getByLabelText("Hora: Treino")).toHaveValue("18:05"));
    expect((await linha("manha"))?.hora).toBeUndefined();
    expect(hora).toHaveValue("07:15");
    await act(async () => hora.blur());
    await waitFor(async () => expect((await linha("manha"))?.hora).toBe("07:15"));
    expect(await screen.findByText("Manhã às 07:15.")).toBeInTheDocument();
    expect(screen.queryByText("Manhã às 07:00.")).toBeNull();
    expect(screen.queryByText("Manhã às 07:10.")).toBeNull();
  });

  it("a hora mudada e não confirmada grava quando a tela sai (o seletor do celular pode não tirar o foco)", async () => {
    const { unmount } = montar();
    const hora = await screen.findByLabelText("Hora: Manhã");
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      hora.focus();
      set.call(hora, "06:25");
      hora.dispatchEvent(new Event("input", { bubbles: true }));
    });
    unmount();
    await waitFor(async () => expect((await linha("manha"))?.hora).toBe("06:25"));
  });

  it("mostra a hora padrão do perfil e a do dia; ajustar grava a hora, e 'voltar ao padrão' grava hora vazia", async () => {
    const user = userEvent.setup();
    montar();
    const hora = await screen.findByLabelText("Hora: Treino");
    expect(hora).toHaveValue(L.padrao.porTipo.treino.hora);
    expect(screen.getByText(`Na sexta: ${L.horaPorDia!.treino![5]}.`)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Voltar ao padrão/ })).toBeNull();

    await salvarConfigLembrete({ id: "treino", ligado: true, hora: "18:20" });
    await waitFor(() => expect(screen.getByLabelText("Hora: Treino")).toHaveValue("18:20"));
    expect(screen.getByText("Ajustada à mão: vale todo dia.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: `Voltar ao padrão (${L.padrao.porTipo.treino.hora})` }));
    await waitFor(async () => expect(await linha("treino")).toEqual({ id: "treino", ligado: true, hora: "" }));
    await waitFor(() => expect(screen.getByLabelText("Hora: Treino")).toHaveValue(L.padrao.porTipo.treino.hora));
  });

  it("ajustar à mão pra mesma hora do padrão grava (vence a hora do dia; o planejador aceita)", async () => {
    montar();
    const hora = await screen.findByLabelText("Hora: Treino");
    const padrao = L.padrao.porTipo.treino.hora!;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      hora.focus();
      for (const v of ["17:45", padrao]) {
        set.call(hora, v);
        hora.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    await act(async () => hora.blur());
    await waitFor(async () => expect((await linha("treino"))?.hora).toBe(padrao));
    expect(await screen.findByText("Ajustada à mão: vale todo dia.")).toBeInTheDocument();
  });

  it("a nota da janela de cada intervalo só lista os dias em que o item dele existe (Task 26: pausa sem sáb/dom)", async () => {
    const original = L.pausa.fimPorDia;
    L.pausa.fimPorDia = { 5: "12:00", 6: "18:00" }; // o sábado só pra água, como no perfil dela
    try {
      montar();
      const pausa = (await screen.findByLabelText("Intervalo das pausas, em minutos")).closest("div.space-y-1")!;
      expect(pausa).toHaveTextContent(`Das ${L.pausa.inicio} às ${L.pausa.fim}; sexta até 12:00.`);
      expect(pausa).not.toHaveTextContent("sábado");
      const agua = screen.getByLabelText("Intervalo: Água, em minutos").closest("div.space-y-1")!;
      const diasDaAgua = CATALOGO.itens.find((i) => i.id === L.itens.beber)!.dias;
      if (diasDaAgua.includes(6)) expect(agua).toHaveTextContent("sábado até 18:00");
      else expect(agua).not.toHaveTextContent("sábado");
    } finally {
      L.pausa.fimPorDia = original;
    }
  });

  it("a hora própria de sábado ou domingo vem com 'No'", async () => {
    await salvarConfigLembrete({ id: "geral", ligado: true });
    const original = L.horaPorDia!.treino;
    L.horaPorDia!.treino = { 6: "10:00" };
    try {
      montar();
      expect(await screen.findByText("No sábado: 10:00.")).toBeInTheDocument();
    } finally {
      L.horaPorDia!.treino = original;
    }
  });

  it("mudar a hora no campo grava e confirma no toast", async () => {
    montar();
    const hora = await screen.findByLabelText("Hora: Manhã");
    await act(async () => {
      // O seletor de hora do celular entrega o valor inteiro de uma vez.
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      hora.focus();
      set.call(hora, "07:15");
      hora.dispatchEvent(new Event("input", { bubbles: true }));
      hora.blur();
    });
    await waitFor(async () => expect((await linha("manha"))?.hora).toBe("07:15"));
    expect(await screen.findByText("Manhã às 07:15.")).toBeInTheDocument();
  });

  it("PC e Leitura não têm campo de hora editável: mostram a hora de hoje da rampa", async () => {
    montar();
    await chave("PC");
    expect(screen.queryByLabelText("Hora: PC")).toBeNull();
    expect(screen.queryByLabelText("Hora: Leitura")).toBeNull();
    // Semana 0 da rampa do exemplo: deita 00:40, o PC desliga 20 min antes; a leitura vem 5 min depois do PC.
    expect(screen.getByText("Hoje às 00:20 · segue a rampa do sono")).toBeInTheDocument();
    expect(screen.getByText("Hoje às 00:25 · segue a rampa do sono")).toBeInTheDocument();
  });

  it("sexta à noite (fora dos dias dos itens): PC e Leitura dizem que hoje não tocam", async () => {
    relogio.hoje = "2026-12-25";
    relogio.ms = new Date(2026, 11, 25, 20, 0).getTime();
    montar();
    await chave("PC");
    expect(screen.getAllByText("Hoje não toca · segue a rampa do sono")).toHaveLength(2);
    expect(screen.queryByText(/^Hoje às/)).toBeNull();
  });

  it("PC já marcado na noite: o PC não toca e a leitura fica na hora da rampa, sem os 5 min", async () => {
    await marcar(L.itens.pc!, "2026-12-21");
    montar();
    await chave("PC");
    expect(screen.getByText("Hoje não toca · segue a rampa do sono")).toBeInTheDocument();
    expect(screen.getByText("Hoje às 00:20 · segue a rampa do sono")).toBeInTheDocument();
  });

  it("desligar a chave geral grava geral:false e esconde as linhas", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await chave("Todos os lembretes"));
    await waitFor(async () => expect(await linha("geral")).toEqual({ id: "geral", ligado: false }));
    await waitFor(() => expect(screen.queryByRole("switch", { name: "Pausas" })).toBeNull());
  });

  it("gravação que falha avisa", async () => {
    const user = userEvent.setup();
    montar();
    const pausas = await chave("Pausas");
    vi.spyOn(db.lembretes, "put").mockRejectedValueOnce(new Error("cheio"));
    await user.click(pausas);
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
  });

  it("na web mostra a nota de app aberto; no nativo, não", async () => {
    vi.stubGlobal("Notification", { permission: "granted", requestPermission: vi.fn() });
    const { unmount } = montar();
    expect(await screen.findByText("No navegador, os lembretes só tocam com o app aberto.")).toBeInTheDocument();
    unmount();
    nativo.ligado = true;
    montar();
    await chave("Pausas");
    expect(screen.queryByText("No navegador, os lembretes só tocam com o app aberto.")).toBeNull();
  });

  it("na web, sem permissão, 'Permitir notificações' pede ao navegador e liga o geral", async () => {
    const pedir = vi.fn(async () => "granted");
    vi.stubGlobal("Notification", { permission: "default", requestPermission: pedir });
    await salvarConfigLembrete({ id: "geral", ligado: false });
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Permitir notificações" }));
    expect(pedir).toHaveBeenCalled();
    await waitFor(async () => expect((await linha("geral"))?.ligado).toBe(true));
  });

  it("sem permissão mostra 'Permitir notificações' e tocar chama ativarLembretes", async () => {
    nativo.ligado = true;
    plugin.checkPermissions.mockImplementation(async () => ({ display: "prompt" }));
    const user = userEvent.setup();
    montar();
    const botao = await screen.findByRole("button", { name: "Permitir notificações" });
    plugin.checkPermissions.mockImplementation(async () => ({ display: "granted" }));
    await user.click(botao);
    expect(ativarLembretes).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Permitir notificações" })).toBeNull());
    // Permissão nova reagenda na hora (a tabela pode não mudar: o geral já estava ligado).
    await waitFor(() => expect(plugin.schedule).toHaveBeenCalled());
  });

  it("no nativo sem alarme exato, oferece 'Permitir horário exato' com o porquê", async () => {
    nativo.ligado = true;
    plugin.checkExactNotificationSetting.mockImplementation(async () => ({ exact_alarm: "denied" }));
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Permitir horário exato" }));
    expect(screen.getByText("Sem isso o Android atrasa ou junta os lembretes.")).toBeInTheDocument();
    expect(plugin.changeExactNotificationSetting).toHaveBeenCalled();
  });

  it("no nativo, o link do guia abre a folha com os 8 campos da instrução de tela; na web o link não aparece", async () => {
    const { unmount } = montar();
    await chave("Pausas");
    expect(screen.queryByRole("button", { name: LINK_GUIA })).toBeNull();
    unmount();

    nativo.ligado = true;
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: LINK_GUIA }));
    const folha = await screen.findByRole("dialog", { name: LINK_GUIA });
    expect(plugin.createChannel).toHaveBeenCalled();
    expect(within(folha).getByText(GUIA.quanto.replace(/\.$/, ""))).toBeInTheDocument();
    for (const t of ["Pra que serve", "Ajuste do aparelho", "Passo a passo", "Pra render mais", "Como saber se está certo", "Erros comuns", "Como adaptar"]) {
      expect(within(folha).getByRole("heading", { name: t })).toBeInTheDocument();
    }
    for (const passo of GUIA.passos) expect(within(folha).getByText(passo)).toBeInTheDocument();
    expect(within(folha).queryByText(/canal padrão/)).toBeNull();
  });

  it("se o canal próprio não foi criado, o guia diz que os lembretes estão no canal padrão do Android", async () => {
    nativo.ligado = true;
    plugin.createChannel.mockImplementation(async () => {
      throw new Error("sem canal");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: LINK_GUIA }));
    const folha = await screen.findByRole("dialog", { name: LINK_GUIA });
    expect(within(folha).getByText(/estão no canal padrão do Android/)).toBeInTheDocument();
  });

  it("sem permissão de notificação, 'Testar em 10 s' não aparece", async () => {
    nativo.ligado = true;
    plugin.checkPermissions.mockImplementation(async () => ({ display: "prompt" }));
    montar();
    await screen.findByRole("button", { name: "Permitir notificações" });
    expect(screen.queryByRole("button", { name: "Testar em 10 s" })).toBeNull();
  });

  it("'Permitir horário exato' que falha avisa, sem derrubar a tela", async () => {
    nativo.ligado = true;
    plugin.checkExactNotificationSetting.mockImplementation(async () => ({ exact_alarm: "denied" }));
    montar();
    const botao = await screen.findByRole("button", { name: "Permitir horário exato" });
    vi.mocked(pedirAlarmeExato).mockRejectedValueOnce(new Error("plugin caiu"));
    await userEvent.click(botao);
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
  });

  it("'Testar em 10 s' chama testarLembrete", async () => {
    nativo.ligado = true;
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Testar em 10 s" }));
    expect(testarLembrete).toHaveBeenCalled();
    await waitFor(() => expect(plugin.schedule).toHaveBeenCalledWith({ notifications: [expect.objectContaining({ id: ID_TESTE })] }));
    expect(await screen.findByText("O teste toca em 10 s.")).toBeInTheDocument();
  });

  it("todos os rótulos da seção passam no EXPOE (com a folha aberta)", async () => {
    nativo.ligado = true;
    plugin.checkExactNotificationSetting.mockImplementation(async () => ({ exact_alarm: "denied" }));
    const user = userEvent.setup();
    montar();
    await chave("Pausas");
    for (const t of textosParaDiscricao()) expect(PERFIL.expoe(t), t).toBe(false);
    await user.click(screen.getByRole("button", { name: LINK_GUIA }));
    await screen.findByRole("dialog");
    for (const t of textosParaDiscricao()) expect(PERFIL.expoe(t), t).toBe(false);
  });

  it("chaves, botões e campos têm área de toque ≥ 44 px", async () => {
    nativo.ligado = true;
    plugin.checkPermissions.mockImplementation(async () => ({ display: "prompt" }));
    montar();
    await chave("Pausas");
    await screen.findByRole("button", { name: "Permitir notificações" });
    const alvos = Array.from(document.querySelectorAll<HTMLElement>("button, a, input"));
    expect(alvos.length).toBeGreaterThan(10);
    expect(alvos.filter((el) => !/(^|\s)min-h-toque(\s|$)/.test(el.className)).map((el) => el.outerHTML)).toEqual([]);
  });

  it("a instrução de tela do exemplo não é acusada como órfã", () => {
    expect(validarPerfil(PERFIL).filter((e) => e.includes("órfã"))).toEqual([]);
  });
});

describe("/ajustes com a seção de lembretes", () => {
  it("a seção fica entre Sons e Backup", async () => {
    await semearPartida();
    const router = createMemoryRouter(rotas, { initialEntries: ["/ajustes"] });
    render(<RouterProvider router={router} />);
    await chave("Pausas");
    const nomes = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(nomes.indexOf("Sons")).toBeGreaterThan(-1);
    expect(nomes.indexOf("Lembretes")).toBe(nomes.indexOf("Sons") + 1);
    expect(nomes.indexOf("Backup")).toBe(nomes.indexOf("Lembretes") + 1);
  });

  it("no nativo, cada mudança reagenda os lembretes (o layout vê a tabela mudar)", async () => {
    nativo.ligado = true;
    await semearPartida();
    const router = createMemoryRouter(rotas, { initialEntries: ["/ajustes"] });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(plugin.schedule).toHaveBeenCalledTimes(1), { timeout: 5000 });
    await userEvent.click(await chave("Pausas"));
    await waitFor(() => expect(plugin.schedule).toHaveBeenCalledTimes(2), { timeout: 5000 });
    const [lista] = plugin.schedule.mock.calls.at(-1) as unknown as [{ notifications: { id: number }[] }];
    expect(lista.notifications.some((n) => String(n.id).startsWith("2"))).toBe(false); // nenhuma pausa (tipo 2)
  }, 15_000);
});
