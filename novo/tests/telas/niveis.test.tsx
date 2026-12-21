import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { CHAVE_COMEMORAR_NIVEL, CHAVE_RECALCULAR_NIVEIS, chaveAgoraNao, chaveManter, chaveNivelAceito } from "@/dados/niveis";
import { AVISO_FALHA_AO_SALVAR } from "@/ui/texto";
import { movimentoReduzido } from "../ui/ajuda";

const QUARTA = new Date(2026, 11, 16, 10, 0, 0);
const [UM, , TRES, QUATRO] = PERFIL.catalogo.fases; // a primeira, a da comemoração grande e a depois dela
const [CRITERIO_A, CRITERIO_B] = TRES.criteriosSaida; // os dois declarados da fase da grande
// Atributo de nível 1 com um critério declarado no nível 2 (declarar sobe o nível), e o que tem critério calculado.
const DECLARAVEL = { id: "ritmo", nome: "Ritmo", criterio: "Ritmo na semana toda", nivel2: "ritmo-n2", niveis: 3 };
const CALCULADO = { nome: "Medida", criterio: "Volta da cintura até 89 cm", niveis: 3 };

beforeEach(async () => {
  // Histórico limpo: entrada de folha que sobrou de um teste quebrado não contamina o do voltar do Android.
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar() {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/"] })} />);
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const folha = (nome: string) => screen.findByRole("dialog", { name: nome });
const grande = () => screen.findByRole("dialog", { name: PERFIL.textos.chegouLa }, { timeout: 3000 });

async function abrirAtributo(nome: string, nivel = 1) {
  await userEvent.click(await screen.findByRole("button", { name: `${nome}, nível ${nivel}` }));
  return folha(nome);
}

async function abrirFase(nome: string) {
  await userEvent.click(await screen.findByRole("button", { name: `Abrir a fase ${nome}` }));
  return folha(nome);
}

/** O z-index (classe z-[n] ou z-n do Tailwind) da camada fixa mais próxima. */
function camada(el: HTMLElement): number {
  for (let e: HTMLElement | null = el; e; e = e.parentElement) {
    const m = /(?:^|\s)z-\[?(\d+)\]?(?:\s|$)/.exec(e.className);
    if (m) return Number(m[1]);
  }
  return 0;
}

async function declararPelaFolha(f: HTMLElement, descricao: string) {
  // A folha abre antes de o banco responder (o conteúdo chega depois): espera o botão.
  await userEvent.click(await within(f).findByRole("button", { name: `Já cumpri: ${descricao}` }));
  await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
}

describe("Folha do atributo", () => {
  it("tocar no chip do atributo calculado abre a folha com 'Nível 1 de N' e o critério do Nv 2 como calculado, sem botão", async () => {
    montar();
    const f = await abrirAtributo(`${CALCULADO.nome}`);
    expect(within(f).getByText(`Nível 1 de ${CALCULADO.niveis}`)).toBeInTheDocument();
    const linha = within(f).getByText(`${CALCULADO.criterio}`).closest("li") as HTMLElement;
    expect(within(linha).getByText("calculado pelo app")).toBeInTheDocument();
    expect(within(linha).getByRole("progressbar")).toBeInTheDocument();
    expect(within(linha).queryByRole("button")).toBeNull();
    expect(within(f).queryByRole("button", { name: /Já cumpri/ })).toBeNull();
  });

  it("'Já cumpri' só abre a confirmação; Cancelar não grava", async () => {
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await userEvent.click(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` }));
    expect(within(f).getByText(`Confirmar que já cumpriu: ${DECLARAVEL.criterio}?`)).toBeInTheDocument();
    await espera(30);
    expect(await db.declaracoes.count()).toBe(0);

    await userEvent.click(within(f).getByRole("button", { name: "Cancelar" }));
    expect(within(f).queryByText(/Confirmar que já cumpriu/)).toBeNull();
    expect(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` })).toBeInTheDocument();
    await espera(30);
    expect(await db.declaracoes.count()).toBe(0);
  });

  it("Confirmar declara: o chip fica no 1, a folha mostra o Nv 2 pronto e, fechada, o aviso do Início pede o aceite", async () => {
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await declararPelaFolha(f, `${DECLARAVEL.criterio}`);
    await waitFor(async () => expect(await db.declaracoes.get(`${DECLARAVEL.nivel2}`)).toEqual({ criterioId: `${DECLARAVEL.nivel2}`, em: "2026-12-16" }));
    // A linha vira "declarado" com o próprio Desfazer; o toast também oferece desfazer.
    expect(await within(f).findByText("declarado em 16/12")).toBeInTheDocument();
    expect(within(f).getByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` })).toBeInTheDocument();
    expect(screen.getByText("Declarado")).toBeInTheDocument();
    // Nada sobe sozinho: a folha continua no 1 e oferece o 2.
    expect(await within(f).findByText("pronto pra aceitar")).toBeInTheDocument();
    expect(within(f).getByText(`Nível 1 de ${DECLARAVEL.niveis}`)).toBeInTheDocument();
    expect(within(f).getByRole("button", { name: "Aceitar o Nv 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();

    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    const aviso = await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` });
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBeNull();

    // Aceitar sobe o chip, comemora, avisa no toast e grava o aceito.
    await userEvent.click(within(aviso).getByRole("button", { name: "Aceitar" }));
    expect(await screen.findByText(`${DECLARAVEL.nome} subiu pro Nv 2`)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    expect(screen.getByText(`${DECLARAVEL.nome}: Nv 2 aceito`)).toBeInTheDocument();
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(2);
    await waitFor(() => expect(screen.queryByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).toBeNull());
  });

  it("os botões do aviso têm 44 px e nenhum usa rosa", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    const aviso = await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` });
    for (const b of within(aviso).getAllByRole("button")) {
      expect(b.className).toMatch(/\bmin-h-toque\b/);
      expect(b.className).not.toMatch(/rosa|pink/);
    }
  });

  it("aceitar pela folha: o chip sobe já, e a comemoração espera a folha fechar", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await userEvent.click(await within(f).findByRole("button", { name: "Aceitar o Nv 2" }));
    expect(await within(f).findByText(`Nível 2 de ${DECLARAVEL.niveis}`)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    expect(within(f).queryByRole("button", { name: /Aceitar o Nv/ })).toBeNull(); // o 3 não está pronto
    expect(screen.queryByText(`${DECLARAVEL.nome} subiu pro Nv 2`)).toBeNull();
    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    expect(await screen.findByText(`${DECLARAVEL.nome} subiu pro Nv 2`)).toBeInTheDocument();
  });

  it("dois níveis prontos: um por vez, cada um com o seu aviso", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await declarar("ritmo-n3", "2026-12-11");
    montar();
    await userEvent.click(within(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).getByRole("button", { name: "Aceitar" }));
    const doTres = await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 3 pronto` });
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(2);
    await espera(350); // a trava do toque duplo: o aviso do 3 nasceu no lugar do que ela tocou
    await userEvent.click(within(doTres).getByRole("button", { name: "Aceitar" }));
    await waitFor(async () => expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(3));
  });

  it("toque duplo no Aceitar não aceita o nível seguinte sem ela ter lido", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await declarar("ritmo-n3", "2026-12-11");
    montar();
    await userEvent.click(within(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).getByRole("button", { name: "Aceitar" }));
    await userEvent.click(within(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 3 pronto` })).getByRole("button", { name: "Aceitar" }));
    await espera(50);
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(2);
  });

  it("\"Agora não\": o aviso some, o chip fica no 1 e o aviso volta depois dos dias do perfil", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    await userEvent.click(within(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).getByRole("button", { name: "Agora não" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).toBeNull());
    expect(screen.getByText(`${DECLARAVEL.nome}: o aviso volta em ${PERFIL.metas.nivelAgoraNaoDias} dias`)).toBeInTheDocument();
    expect(await lerEstado(chaveAgoraNao(DECLARAVEL.id), null)).toBe("2026-12-16");
    expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();
    cleanup();

    // Um dia antes de vencer: ainda quieto. A folha, que ela abre por conta própria, continua deixando aceitar.
    vi.setSystemTime(new Date(2026, 11, 16 + PERFIL.metas.nivelAgoraNaoDias - 1, 10, 0, 0));
    montar();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByRole("region", { name: /pronto$/ })).toBeNull();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    expect(await within(f).findByRole("button", { name: "Aceitar o Nv 2" })).toBeInTheDocument();
    cleanup();

    vi.setSystemTime(new Date(2026, 11, 16 + PERFIL.metas.nivelAgoraNaoDias, 10, 0, 0));
    montar();
    expect(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).toBeInTheDocument();
  });

  it("aceitou com a folha aberta e o app fechou: ao reabrir comemora uma vez", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await userEvent.click(await within(f).findByRole("button", { name: "Aceitar o Nv 2" }));
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    cleanup(); // matou o app com a folha aberta

    montar();
    expect(await screen.findByText(`${DECLARAVEL.nome} subiu pro Nv 2`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`${DECLARAVEL.nome} subiu pro Nv 2`) }));
    await waitFor(async () => expect(await lerEstado(CHAVE_COMEMORAR_NIVEL, null)).toBeNull());
    cleanup();

    montar();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
  });

  it("falha ao salvar o aceite: avisa e o botão solta pra tentar de novo", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    const aviso = await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` });
    const put = vi.spyOn(db.estado, "put").mockRejectedValueOnce(new Error("cheio"));
    const aceitar = within(aviso).getByRole("button", { name: "Aceitar" });
    await userEvent.click(aceitar);
    expect(await screen.findByText(AVISO_FALHA_AO_SALVAR)).toBeInTheDocument();
    await waitFor(() => expect(aceitar).not.toBeDisabled());
    put.mockRestore();
    await espera(350); // a trava do toque duplo
    await userEvent.click(aceitar);
    await waitFor(async () => expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(2));
  });

  describe("critério que deixou de valer depois do aceite (decisão dela: pergunta se quer voltar)", () => {
    const PERGUNTA = `${DECLARAVEL.nome}: quer deixar mais leve?`;
    beforeEach(async () => {
      await gravarEstado(chaveNivelAceito(DECLARAVEL.id), 2); // aceito no 2, sem a declaração: o disponível é 1
    });

    it("pergunta sem descer sozinho; \"Voltar pro Nv 1\" desce um, sem comemorar, e o Desfazer devolve", async () => {
      montar();
      const aviso = await screen.findByRole("region", { name: PERGUNTA });
      expect(aviso).toHaveTextContent("quando der de novo, o app avisa");
      expect(aviso.textContent).not.toMatch(/falhou|culpa|perdeu|fracass/i);
      expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
      for (const b of within(aviso).getAllByRole("button")) expect(b.className).toMatch(/\bmin-h-toque\b/);

      await userEvent.click(within(aviso).getByRole("button", { name: "Voltar pro Nv 1" }));
      expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();
      expect(screen.getByText(`${DECLARAVEL.nome}: de volta ao Nv 1`)).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole("region", { name: PERGUNTA })).toBeNull());
      expect(screen.queryByText(/subiu pro Nv/)).toBeNull();

      await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
      expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
      expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(2);
    });

    it("\"Manter\" fica no 2 e silencia pelos dias do perfil; depois pergunta de novo", async () => {
      montar();
      await userEvent.click(within(await screen.findByRole("region", { name: PERGUNTA })).getByRole("button", { name: "Manter" }));
      await waitFor(() => expect(screen.queryByRole("region", { name: PERGUNTA })).toBeNull());
      expect(screen.getByText(`${DECLARAVEL.nome}: fica no nível de agora; a pergunta volta em ${PERFIL.metas.nivelAgoraNaoDias} dias`)).toBeInTheDocument();
      expect(await lerEstado(chaveManter(DECLARAVEL.id), null)).toBe("2026-12-16");
      expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
      cleanup();

      vi.setSystemTime(new Date(2026, 11, 16 + PERFIL.metas.nivelAgoraNaoDias - 1, 10, 0, 0));
      montar();
      expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
      await espera(100);
      expect(screen.queryByRole("region", { name: PERGUNTA })).toBeNull();
      cleanup();

      vi.setSystemTime(new Date(2026, 11, 16 + PERFIL.metas.nivelAgoraNaoDias, 10, 0, 0));
      montar();
      expect(await screen.findByRole("region", { name: PERGUNTA })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    });

    it("o Desfazer do \"Manter\" traz a pergunta de volta", async () => {
      montar();
      await userEvent.click(within(await screen.findByRole("region", { name: PERGUNTA })).getByRole("button", { name: "Manter" }));
      await waitFor(() => expect(screen.queryByRole("region", { name: PERGUNTA })).toBeNull());
      await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
      expect(await screen.findByRole("region", { name: PERGUNTA })).toBeInTheDocument();
    });
  });

  it("Desfazer do toast do aceite: o chip volta pro 1, a comemoração some e o aviso volta", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await userEvent.click(await within(f).findByRole("button", { name: "Aceitar o Nv 2" }));
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBe(1);
    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    expect(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
  });

  it("toque duplo nervoso no 'Confirmar' não cai no 'Desfazer' da linha", async () => {
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await userEvent.click(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` }));
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    await userEvent.click(within(f).getByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` }));
    await espera(50);
    expect(await db.declaracoes.get(`${DECLARAVEL.nivel2}`)).toBeTruthy();
    expect(within(f).getByText("declarado em 16/12")).toBeInTheDocument();

    await espera(300); // passou a trava: agora desfaz
    await userEvent.click(within(f).getByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` }));
    await waitFor(async () => expect(await db.declaracoes.count()).toBe(0));
  });

  it("Desfazer do toast tira a declaração: o Nv 2 deixa de estar pronto e nada comemora", async () => {
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`);
    await declararPelaFolha(f, `${DECLARAVEL.criterio}`);
    expect(await within(f).findByRole("button", { name: "Aceitar o Nv 2" })).toBeInTheDocument();
    // O toast fica por cima da folha aberta (e abaixo da grande): o "Desfazer" dele é alcançável.
    const desfazer = screen.getByRole("button", { name: "Desfazer" });
    expect(camada(desfazer)).toBeGreaterThan(camada(f));
    expect(camada(desfazer)).toBeLessThan(70);
    await userEvent.click(desfazer);
    await waitFor(async () => expect(await db.declaracoes.count()).toBe(0));
    expect(await within(f).findByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` })).toBeInTheDocument();
    expect(within(f).queryByRole("button", { name: /Aceitar o Nv/ })).toBeNull();

    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
    expect(screen.queryByRole("region", { name: /pronto$/ })).toBeNull();
  });

  it("o Desfazer da linha desdeclara direto, e o nível aceito não desce", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await gravarEstado(chaveNivelAceito(DECLARAVEL.id), 2);
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`, 2);
    expect(within(f).getByText("declarado em 10/12")).toBeInTheDocument();
    await userEvent.click(within(f).getByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` }));
    await waitFor(async () => expect(await db.declaracoes.count()).toBe(0));
    expect(await within(f).findByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    expect(within(f).getByText(`Nível 2 de ${DECLARAVEL.niveis}`)).toBeInTheDocument();
  });

  it("o Desfazer da linha tem volta: o toast devolve a declaração com a data original", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await gravarEstado(chaveNivelAceito(DECLARAVEL.id), 2);
    montar();
    const f = await abrirAtributo(`${DECLARAVEL.nome}`, 2);
    await userEvent.click(within(f).getByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` }));
    await waitFor(async () => expect(await db.declaracoes.count()).toBe(0));
    expect(await screen.findByText("Declaração desfeita")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.declaracoes.get(`${DECLARAVEL.nivel2}`)).toEqual({ criterioId: `${DECLARAVEL.nivel2}`, em: "2026-12-10" }));
    expect(await within(f).findByText("declarado em 10/12")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
  });

  it("com movimento reduzido o chip que subiu não pulsa (sem transform)", async () => {
    movimentoReduzido(true);
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    await userEvent.click(within(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).getByRole("button", { name: "Aceitar" }));
    expect(await screen.findByText(`${DECLARAVEL.nome} subiu pro Nv 2`)).toBeInTheDocument();
    const chip = (await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).closest("li") as HTMLElement;
    await espera(100); // no meio dos 300 ms do pulso
    expect(["", "none"]).toContain(chip.style.transform);
  });

  it("abrir com o nível 2 já alcançado e nada aceito: não sobe nem comemora sozinho; avisa", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    montar();
    expect(await screen.findByRole("region", { name: `${DECLARAVEL.nome}: Nv 2 pronto` })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
    expect(await lerEstado(chaveNivelAceito(DECLARAVEL.id), null)).toBeNull();
  });

  it("reabrir o app com o nível aceito não avisa nem comemora de novo", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await gravarEstado(chaveNivelAceito(DECLARAVEL.id), 2);
    montar();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
    expect(screen.queryByRole("region", { name: /pronto$/ })).toBeNull();
  });

  it("depois da atualização (marca de recalcular): o chip abre no nível que ela via, sem aviso nem comemoração", async () => {
    await declarar(`${DECLARAVEL.nivel2}`, "2026-12-10");
    await gravarEstado(CHAVE_RECALCULAR_NIVEIS, true);
    montar();
    expect(await screen.findByRole("button", { name: `${DECLARAVEL.nome}, nível 2` })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: `${DECLARAVEL.nome}, nível 1` })).toBeNull();
    await espera(100);
    expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
    expect(screen.queryByRole("region", { name: /pronto$/ })).toBeNull();
    expect(await lerEstado(CHAVE_RECALCULAR_NIVEIS, null)).toBeNull();
  });
});

describe("Folha da fase", () => {
  it("folha da fase inicial mostra os 3 critérios de saída, nenhum com 'Já cumpri', e não mostra 'Avançar'", async () => {
    montar();
    const f = await abrirFase(`${UM.nome}`);
    const criterios = UM.criteriosSaida.map((c) => c.descricao);
    expect(criterios).toHaveLength(3);
    for (const d of criterios) expect(within(f).getByText(d)).toBeInTheDocument();
    expect(within(f).getAllByText("calculado pelo app")).toHaveLength(criterios.length);
    expect(within(f).queryByRole("button", { name: /Já cumpri/ })).toBeNull();
    expect(within(f).queryByRole("button", { name: /Avançar/ })).toBeNull();
    expect(within(f).queryByRole("button", { name: /Voltar/ })).toBeNull(); // primeira fase: não há anterior
  });

  describe("Voltar de fase", () => {
    beforeEach(async () => {
      await gravarEstado("faseAtual", `${QUATRO.id}`);
      await gravarEstado("faseDesde", "2026-12-14");
    });

    it("'Voltar' pra fase da grande pede confirmação, volta com a semana de quando entrou nela, sem comemoração, e o Desfazer devolve", async () => {
      await gravarEstado(`faseDesde:${TRES.id}`, "2026-12-02");
      montar();
      expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();
      const f = await abrirFase(`${QUATRO.nome}`);
      await userEvent.click(within(f).getByRole("button", { name: `Voltar pra ${TRES.nome}` }));
      expect(within(f).getByText(`Voltar pra ${TRES.nome}? Os atributos e itens mudam.`)).toBeInTheDocument();
      await userEvent.click(within(f).getByRole("button", { name: "Cancelar" }));
      await espera(30);
      expect(await lerEstado("faseAtual", null)).toBe(`${QUATRO.id}`);

      await userEvent.click(within(f).getByRole("button", { name: `Voltar pra ${TRES.nome}` }));
      await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
      expect(await screen.findByText("Fase 3 · semana 3")).toBeInTheDocument();
      expect(await lerEstado("faseAtual", null)).toBe(`${TRES.id}`);
      expect(await lerEstado("faseDesde", null)).toBe("2026-12-02");
      expect(screen.getByText(`Voltou pra ${TRES.nome}`)).toBeInTheDocument();
      await espera(100);
      expect(screen.queryByText(new RegExp(`concluída|${PERFIL.textos.chegouLa}|subiu pro Nv`))).toBeNull();

      await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
      expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();
      expect(await lerEstado("faseAtual", null)).toBe(`${QUATRO.id}`);
      expect(await lerEstado("faseDesde", null)).toBe("2026-12-14");
    });

    it("sem a data guardada da fase anterior, conta a partir de hoje", async () => {
      montar();
      const f = await abrirFase(`${QUATRO.nome}`);
      await userEvent.click(within(f).getByRole("button", { name: `Voltar pra ${TRES.nome}` }));
      await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
      expect(await screen.findByText("Fase 3 · semana 1")).toBeInTheDocument();
      expect(await lerEstado("faseDesde", null)).toBe("2026-12-16");
    });
  });

  describe("na fase da grande", () => {
    beforeEach(async () => {
      await gravarEstado("faseAtual", `${TRES.id}`);
      await gravarEstado("faseDesde", "2026-12-02"); // semana 3
    });

    it("com todos os critérios de saída cumpridos, 'Avançar' pra fase seguinte pede confirmação e muda o topo pra 'Fase 4 · semana 1'", async () => {
      montar();
      expect(await screen.findByText("Fase 3 · semana 3")).toBeInTheDocument();
      const f = await abrirFase(`${TRES.nome}`);
      expect(within(f).queryByRole("button", { name: /Avançar/ })).toBeNull();
      await declararPelaFolha(f, `${CRITERIO_A.descricao}`);
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      // A10: declarar o último dispara a grande; fecha em "Continuar" antes de avançar.
      const g = await grande();
      await userEvent.click(within(g).getByRole("button", { name: "Continuar" }));
      await waitFor(() => expect(screen.queryByRole("dialog", { name: `${PERFIL.textos.chegouLa}` })).toBeNull());
      expect(screen.getByRole("dialog", { name: `${TRES.nome}` })).toBeInTheDocument(); // a folha continua aberta
      // O "Confirmar" que abriu a grande sumiu: o foco volta pro título da folha, não pro body.
      expect(within(f).getByRole("heading", { name: `${TRES.nome}` })).toHaveFocus();

      await userEvent.click(await within(f).findByRole("button", { name: `Avançar pra ${QUATRO.nome}` }));
      expect(within(f).getByText(`Avançar pra ${QUATRO.nome}? Os atributos e itens mudam.`)).toBeInTheDocument();
      expect(await lerEstado("faseAtual", null)).toBe(`${TRES.id}`);
      await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));

      expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();
      expect(await lerEstado("faseAtual", null)).toBe(`${QUATRO.id}`);
      expect(await lerEstado("faseDesde", null)).toBe("2026-12-16");
      expect(await lerEstado(`faseDesde:${TRES.id}`, null)).toBe("2026-12-02"); // pro "Voltar" achar a semana
      // A folha que sai congela a fase de quando abriu: nunca vira a fase seguinte no caminho.
      expect(screen.queryByRole("dialog", { name: `${QUATRO.nome}` })).toBeNull();
      await waitFor(() => expect(screen.queryByRole("dialog", { name: `${TRES.nome}` })).toBeNull());
    });

    it("Desfazer do avanço volta pra 'Fase 3' com a semana de antes", async () => {
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      await declarar(`${CRITERIO_B.id}`, "2026-12-10");
      await gravarEstado("comemorado:chegou-la", "2026-12-10");
      montar();
      const f = await abrirFase(`${TRES.nome}`);
      await userEvent.click(await within(f).findByRole("button", { name: `Avançar pra ${QUATRO.nome}` }));
      await userEvent.click(within(f).getByRole("button", { name: "Cancelar" }));
      expect(await lerEstado("faseAtual", null)).toBe(`${TRES.id}`);
      await userEvent.click(within(f).getByRole("button", { name: `Avançar pra ${QUATRO.nome}` }));
      await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
      expect(await screen.findByText("Fase 4 · semana 1")).toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
      expect(await screen.findByText("Fase 3 · semana 3")).toBeInTheDocument();
      expect(await lerEstado("faseAtual", null)).toBe(`${TRES.id}`);
      expect(await lerEstado("faseDesde", null)).toBe("2026-12-02");
    });

    it("declarar o último critério da fase da grande mostra a grande e grava comemorado:chegou-la", async () => {
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      montar();
      const f = await abrirFase(`${TRES.nome}`);
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      const g = await grande();
      expect(within(g).getByText(`Todos os critérios da ${TRES.nome} cumpridos.`)).toBeInTheDocument();
      // gravada ao mostrar, não ao fechar
      expect(await lerEstado("comemorado:chegou-la", null)).not.toBeNull();
    });

    it("Escape fecha só a grande; a folha embaixo continua aberta", async () => {
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      montar();
      const f = await abrirFase(`${TRES.nome}`);
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      await grande();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog", { name: `${PERFIL.textos.chegouLa}` })).toBeNull());
      await espera(50);
      expect(screen.getByRole("dialog", { name: `${TRES.nome}` })).toBeInTheDocument();
    });

    it("o voltar do Android com a grande por cima fecha só a grande", async () => {
      // Sem a saída animada da grande: sob a carga da suíte ela passava do 1 s do waitFor (o assunto é a camada).
      movimentoReduzido(true);
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      montar();
      const f = await abrirFase(`${TRES.nome}`);
      const daFolha = window.history.state?.folha;
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      await grande();
      // A grande aparece na tela um instante antes de empilhar a entrada dela no histórico (efeito passivo). O voltar
      // nesse instante tiraria a entrada da folha de baixo e fecharia a folha, não a grande. Ela (uma pessoa) não é tão rápida.
      await waitFor(() => expect(window.history.state?.folha).not.toBe(daFolha));
      window.history.back();
      await waitFor(() => expect(screen.queryByRole("dialog", { name: `${PERFIL.textos.chegouLa}` })).toBeNull(), { timeout: 3000 });
      await espera(50);
      expect(screen.getByRole("dialog", { name: `${TRES.nome}` })).toBeInTheDocument();
    });

    it("reabrir o app com a fase da grande já cumprida e a chave gravada não mostra a grande de novo", async () => {
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      await declarar(`${CRITERIO_B.id}`, "2026-12-10");
      await gravarEstado("comemorado:chegou-la", "2026-12-10");
      montar();
      expect(await screen.findByRole("progressbar", { name: "Progresso da fase" })).toHaveAttribute("aria-valuenow", "100");
      await espera(300);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.queryByText(`${PERFIL.textos.chegouLa}`)).toBeNull();
    });

    it("desfazer a declaração e declarar de novo não repete a grande", async () => {
      await declarar(`${CRITERIO_A.id}`, "2026-12-10");
      montar();
      const f = await abrirFase(`${TRES.nome}`);
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      await userEvent.click(within(await grande()).getByRole("button", { name: "Continuar" }));
      await waitFor(() => expect(screen.queryByRole("dialog", { name: `${PERFIL.textos.chegouLa}` })).toBeNull());
      await espera(300); // trava de toque duplo do Desfazer da linha

      await userEvent.click(await within(f).findByRole("button", { name: `Desfazer declaração: ${CRITERIO_B.descricao}` }));
      await waitFor(async () => expect(await db.declaracoes.get(`${CRITERIO_B.id}`)).toBeUndefined());
      await declararPelaFolha(f, `${CRITERIO_B.descricao}`);
      await waitFor(async () => expect(await db.declaracoes.get(`${CRITERIO_B.id}`)).toBeTruthy());
      await espera(300);
      expect(screen.queryByRole("dialog", { name: `${PERFIL.textos.chegouLa}` })).toBeNull();
    });
  });
});
