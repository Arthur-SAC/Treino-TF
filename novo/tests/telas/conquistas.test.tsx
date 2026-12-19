import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

// A11: na E2 a ctx é a partida fixa, então a saída da primeira fase é impossível pela UI.
// Aqui a ctx pode ser trocada por uma que cumpre a saída.
const modo = vi.hoisted(() => ({ primeiraCumprida: false, falharFaseAtual: false }));
// Gravação do avanço que falha (disco cheio, banco bloqueado): só a chave faseAtual rejeita.
vi.mock("@/dados/estado", async (original) => {
  const real = await original<typeof import("@/dados/estado")>();
  return {
    ...real,
    gravarEstado: (chave: string, valor: unknown) =>
      modo.falharFaseAtual && chave === "faseAtual" ? Promise.reject(new Error("falhou")) : real.gravarEstado(chave, valor),
  };
});
vi.mock("@/dados/contexto", async (original) => {
  const real = await original<typeof import("@/dados/contexto")>();
  const { CATALOGO } = await import("@/catalogo");
  const { semanaISO, somarDias } = await import("@/rotina/data");
  return {
    ...real,
    useContextoAvaliacao: (hoje: string) => {
      const ctx = real.useContextoAvaliacao(hoje);
      if (!ctx || !modo.primeiraCumprida) return ctx;
      // As metas saem dos critérios de saída da primeira fase do perfil: cada um é cumprido no limite.
      const medidas = { ...ctx.medidas };
      const treinosPorSemana: Record<string, number> = {};
      for (const c of CATALOGO.fases[0].criteriosSaida) {
        const regra = c.tipo === "calculado" ? c.regra : undefined;
        if (regra?.tipo === "medida-max") medidas[regra.medida] = regra.valor;
        if (regra?.tipo === "treinos-semana") {
          for (let i = 0; i < regra.semanasSeguidas; i++) treinosPorSemana[semanaISO(somarDias(hoje, -7 * i))] = regra.minimo;
        }
      }
      return { ...ctx, medidas, treinosPorSemana };
    },
  };
});

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import type { Fase } from "@/catalogo/tipos";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { PERFIL } from "@perfil";
import type { ContextoAvaliacao } from "@/rotina/niveis";
import { useConquistas } from "@/rotina/useConquistas";
import { AVISO_FALHA_AO_SALVAR } from "@/ui/texto";
import { movimentoReduzido } from "../ui/ajuda";

const QUARTA = new Date(2026, 11, 16, 10, 0, 0);
const [UM, DOIS, TRES, QUATRO] = PERFIL.catalogo.fases; // a inicial, a seguinte, a da comemoração grande e a depois dela
const concluida = (f: Fase) => `${f.nome} concluída`;

beforeEach(async () => {
  // Histórico limpo: entrada de folha que sobrou de um teste quebrado não contamina o próximo.
  window.history.replaceState(null, "");
  modo.primeiraCumprida = false;
  modo.falharFaseAtual = false;
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ctx = (declaracoes: Record<string, string> = {}): ContextoAvaliacao => ({
  hoje: "2026-12-16",
  medidas: { ...PERFIL.partida.medidas },
  cargas: {},
  treinosPorSemana: {},
  diasFeitos: {},
  declaracoes,
});
const PREP_CUMPRIDA = { "saida-tres-a": "2026-12-10", "saida-tres-b": "2026-12-10" };

function montar() {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/"] })} />);
}

async function avancar(de: string, pra: string) {
  await userEvent.click(await screen.findByRole("button", { name: `Abrir a fase ${de}` }));
  const f = await screen.findByRole("dialog", { name: de });
  await userEvent.click(await within(f).findByRole("button", { name: `Avançar pra ${pra}` }));
  await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: de })).toBeNull());
}

describe("useConquistas", () => {
  it("comemorarFase mostra a média uma vez só e grava a chave", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx()));
    act(() => result.current.comemorarFase(UM, DOIS));
    await waitFor(() =>
      expect(result.current.mostrar).toEqual({ tipo: "fase", texto: concluida(UM), subtexto: `Começa ${DOIS.nome}` }),
    );
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).not.toBeNull();
    act(() => result.current.visto());
    expect(result.current.mostrar).toBeNull();

    act(() => result.current.comemorarFase(UM, DOIS));
    await espera(50);
    expect(result.current.mostrar).toBeNull();
  });

  it("chave gravada antes (outra sessão) também impede a média, e desfazer esse avanço não apaga a chave", async () => {
    await gravarEstado(`comemorado:fase:${UM.id}`, "2026-12-01");
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx()));
    act(() => result.current.comemorarFase(UM, DOIS));
    await espera(50);
    expect(result.current.mostrar).toBeNull();
    act(() => result.current.desfazerFase(UM));
    await espera(50);
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).toBe("2026-12-01");
  });

  it("desfazerFase tira a média, apaga a chave que este avanço gravou, e o avanço de verdade comemora", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx()));
    act(() => result.current.comemorarFase(UM, DOIS));
    await waitFor(() => expect(result.current.mostrar?.texto).toBe(concluida(UM)));
    act(() => result.current.desfazerFase(UM));
    expect(result.current.mostrar).toBeNull();
    await waitFor(async () => expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).toBeNull());

    act(() => result.current.comemorarFase(UM, DOIS));
    await waitFor(() => expect(result.current.mostrar?.texto).toBe(concluida(UM)));
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).not.toBeNull();
  });

  it("avança (comemora) → volta → avança de novo → desfaz: a chave fica e o próximo avanço não comemora", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx()));
    act(() => result.current.comemorarFase(UM, DOIS)); // avança
    await waitFor(() => expect(result.current.mostrar?.texto).toBe(concluida(UM)));
    act(() => result.current.visto());
    // "Voltar" não chama nada no hook; avança de novo:
    act(() => result.current.comemorarFase(UM, DOIS));
    act(() => result.current.desfazerFase(UM)); // Desfazer do toast desse re-avanço
    await espera(50);
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).not.toBeNull();
    act(() => result.current.comemorarFase(UM, DOIS)); // próximo avanço
    await espera(50);
    expect(result.current.mostrar).toBeNull();
  });

  it("desfazer antes de a checagem terminar: a média nunca entra na fila e a chave não fica", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx()));
    act(() => {
      result.current.comemorarFase(UM, DOIS);
      result.current.desfazerFase(UM); // antes do lerEstado resolver
    });
    await espera(100);
    expect(result.current.mostrar).toBeNull();
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).toBeNull();
  });

  it("saindo da fase da grande não há média (chegando numa fase sem a marca de revisar)", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, TRES.id, ctx(PREP_CUMPRIDA)));
    await waitFor(() => expect(result.current.mostrar?.tipo).toBe("grande"));
    act(() => result.current.visto());
    // No exemplo, a fase depois da grande tem revisarAoChegar (ver revisar-ao-chegar.test.tsx): aqui, sem a marca.
    act(() => result.current.comemorarFase(TRES, { ...QUATRO, revisarAoChegar: undefined }));
    await espera(50);
    expect(result.current.mostrar).toBeNull();
    expect(await lerEstado(`comemorado:fase:${TRES.id}`, null)).toBeNull();
  });

  it("a grande só com a fase da grande cumprida, ctx carregada e sem a chave; grava a chave ao mostrar", async () => {
    const { result, rerender } = renderHook(
      ({ f, c }: { f: string | undefined; c: ContextoAvaliacao | undefined }) => useConquistas(CATALOGO, f, c),
      { initialProps: { f: TRES.id as string | undefined, c: undefined as ContextoAvaliacao | undefined } },
    );
    await espera(50);
    expect(result.current.mostrar).toBeNull();
    rerender({ f: TRES.id, c: ctx({ "saida-tres-a": "x" }) });
    await espera(50);
    expect(result.current.mostrar).toBeNull();
    rerender({ f: DOIS.id, c: ctx(PREP_CUMPRIDA) }); // outra fase: nada
    await espera(50);
    expect(result.current.mostrar).toBeNull();
    rerender({ f: TRES.id, c: ctx(PREP_CUMPRIDA) });
    await waitFor(() =>
      expect(result.current.mostrar).toEqual({
        tipo: "grande",
        texto: PERFIL.textos.chegouLa,
        subtexto: `Todos os critérios da ${TRES.nome} cumpridos.`,
      }),
    );
    expect(await lerEstado("comemorado:chegou-la", null)).not.toBeNull();
  });

  it("a grande e a média não citam o que vem depois: nenhum texto delas casa com o filtro de discrição", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, TRES.id, ctx(PREP_CUMPRIDA)));
    await waitFor(() => expect(result.current.mostrar?.tipo).toBe("grande"));
    const textos = [result.current.mostrar!.texto, result.current.mostrar!.subtexto];
    act(() => result.current.visto());
    for (let i = 0; i + 1 < CATALOGO.fases.length; i++) {
      const [saiu, entrou] = [CATALOGO.fases[i], CATALOGO.fases[i + 1]];
      act(() => result.current.comemorarFase(saiu, entrou));
      if (saiu.id === PERFIL.faseDaGrande) continue;
      await waitFor(() => expect(result.current.mostrar?.tipo).toBe("fase"));
      textos.push(result.current.mostrar!.texto, result.current.mostrar!.subtexto);
      act(() => result.current.visto());
    }
    expect(textos.length).toBeGreaterThan(4);
    for (const t of textos) expect(PERFIL.expoe(t), t).toBe(false);
  });
});

describe("Avançar de fase no Início", () => {
  // Sem esperar as saídas animadas (folha, toast, média: ~250 ms cada, em tempo real): o que se
  // testa aqui é a regra da comemoração, não a animação. Com elas, o teste longo passava de 5 s
  // sob a carga da suíte em paralelo.
  beforeEach(() => movimentoReduzido(true));

  it("avançar da primeira fase mostra a média 'concluída' / 'Começa …'; o Desfazer devolve a comemoração pro avanço de verdade", async () => {
    modo.primeiraCumprida = true;
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    await avancar(UM.nome, DOIS.nome);
    expect(await screen.findByText(concluida(UM))).toBeInTheDocument();
    expect(screen.getByText(`Começa ${DOIS.nome}`)).toBeInTheDocument();
    expect(await screen.findByText(/^Fase 2 · semana/)).toBeInTheDocument();

    // Desfazer (toque errado) tira a média e apaga a chave: o avanço de verdade ainda comemora.
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(concluida(UM))).toBeNull());
    await waitFor(async () => expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).toBeNull());

    await avancar(UM.nome, DOIS.nome);
    expect(await screen.findByText(concluida(UM))).toBeInTheDocument();
    expect(await screen.findByText(/^Fase 2 · semana/)).toBeInTheDocument();
  });

  // Separado do anterior (era um teste só, com 3 avanços): sob a carga da suíte em paralelo ele
  // passava de 5 s. Cada um agora refaz só o caminho que precisa.
  it("depois de comemorar e Voltar, re-avançar não repete a média", async () => {
    modo.primeiraCumprida = true;
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    await avancar(UM.nome, DOIS.nome);
    await userEvent.click(await screen.findByRole("button", { name: new RegExp(concluida(UM)) })); // viu
    await waitFor(() => expect(screen.queryByText(concluida(UM))).toBeNull());

    // "Voltar" não mexe na chave: avançar de novo não comemora outra vez.
    await userEvent.click(await screen.findByRole("button", { name: `Abrir a fase ${DOIS.nome}` }));
    const f = await screen.findByRole("dialog", { name: DOIS.nome });
    await userEvent.click(within(f).getByRole("button", { name: `Voltar pra ${UM.nome}` }));
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    expect(await screen.findByText(/^Fase 1 · semana/)).toBeInTheDocument();
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).not.toBeNull();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await avancar(UM.nome, DOIS.nome);
    expect(await screen.findByText(/^Fase 2 · semana/)).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(concluida(UM))).toBeNull();
  });

  it("se a gravação do avanço falha: aviso honesto, sem média e sem gravar comemorado:fase", async () => {
    modo.primeiraCumprida = true;
    modo.falharFaseAtual = true;
    montar();
    expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
    await avancar(UM.nome, DOIS.nome);
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(concluida(UM))).toBeNull();
    expect(await lerEstado(`comemorado:fase:${UM.id}`, null)).toBeNull();
    expect(screen.getByText("Fase 1 · semana 1")).toBeInTheDocument();
  });

  it("avançar a partir da fase da grande não mostra a média", async () => {
    await gravarEstado("faseAtual", TRES.id);
    for (const [id, em] of Object.entries(PREP_CUMPRIDA)) await declarar(id, em);
    await gravarEstado("comemorado:chegou-la", "2026-12-10"); // A10
    montar();
    await avancar(TRES.nome, QUATRO.nome);
    expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(/concluída/)).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    // A fase de chegada do exemplo tem revisarAoChegar: no lugar da média, só o aviso (G20).
    expect(await screen.findByText(PERFIL.textos.revisarAoChegar!)).toBeInTheDocument();
  });
});
