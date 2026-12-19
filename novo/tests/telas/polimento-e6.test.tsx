// Polimento da entrega 6 (Task 26), no padrão da E4 e da E5: discrição, alvo de toque ≥ 44 px, escada de camadas,
// movimento (≤ 300 ms e nada com movimento reduzido) nas telas novas: o guia (/guia/:id), o bloco da refeição, o do
// sono, o da posição, o medidor de tom e a seção de lembretes de /ajustes. A área Planos é do conteúdo dela: a mesma
// varredura com o perfil dela mora em tests/perfil/telas.test.tsx.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", async (original) => ({ ...(await original<typeof import("@/ui/som")>()), tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { expoe } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { arquivosDe, conferirEscadaESemHas, movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const ALVOS = "a, button, [role=switch], input";
// O toque de 44 px: no próprio alvo ou na área invisível do TOQUE_INVISIVEL (Task 26).
const TOQUE = /(^|\s)(before:)?min-h-toque(\s|$)/;

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear(), db.lembretes.clear()]);
  await gravarEstado("faseAtual", "etapa-quatro"); // a fase do exemplo com os itens de bloco e o cardápio completo
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
  movimentoReduzido(true);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function abrir(caminho: string) {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: [caminho] })} />);
}
const regiao = (nome: string) => screen.findByRole("region", { name: nome });

/** Cada tela nova até ficar pronta: o bloco de verdade, não a reserva. */
const TELAS: [string, () => Promise<unknown>][] = [
  ["/guia/guia-folego", async () => (abrir("/guia/guia-folego"), screen.findByRole("heading", { level: 1, name: "Fôlego em quatro tempos" }))],
  ["/item/almoco-marmita (refeição)", async () => (abrir("/item/almoco-marmita"), regiao("Almoço de hoje"))],
  ["/item/deitar-cedo (sono)", async () => (abrir("/item/deitar-cedo"), regiao("Hora de deitar"))],
  ["/item/trocar-apoio (posição)", async () => (abrir("/item/trocar-apoio"), regiao("Na pausa"))],
  ["/item/cantarolar (tom)", async () => (abrir("/item/cantarolar"), regiao("Medidor de tom"))],
  ["/ajustes (lembretes)", async () => (abrir("/ajustes"), screen.findByRole("switch", { name: "Pausas" }))],
];

describe("polimento da entrega 6", () => {
  it.each(TELAS)("botões, links, chaves e campos de %s têm 44 px de toque e respondem ao primeiro toque", async (nome, pronto) => {
    await pronto();
    // Fora a barra de abas (E1) e o campo de arquivo escondido do backup (aberto pelo botão).
    const alvos = Array.from(document.querySelectorAll<HTMLElement>(ALVOS)).filter((el) => !el.closest("nav") && !el.hidden);
    expect(alvos.length, nome).toBeGreaterThan(0);
    const semToque = alvos.filter((el) => !TOQUE.test(el.className)).map((el) => el.getAttribute("aria-label") || el.textContent || el.outerHTML);
    expect(semToque, nome).toEqual([]);
    // Campo de digitar não leva touch-manipulation; o resto, sim (sem a espera do toque duplo).
    const semManipulation = alvos
      .filter((el) => el.tagName !== "INPUT" && !/\btouch-manipulation\b/.test(el.className))
      .map((el) => el.getAttribute("aria-label") || el.textContent || el.outerHTML);
    expect(semManipulation, nome).toEqual([]);
  });

  it.each(TELAS)("nenhum texto visível nem nome acessível de %s expõe (exemplo)", async (_nome, pronto) => {
    await pronto();
    for (const t of textosParaDiscricao()) expect(expoe(t), t).toBe(false);
  });

  it.each(TELAS)("nenhuma borda lateral colorida (border-l-) em %s", async (_nome, pronto) => {
    await pronto();
    expect(document.querySelectorAll("[class*='border-l-'], [class*='border-r-']")).toHaveLength(0);
  });
});

const SRC = path.resolve(__dirname, "../../src");
// A pasta do medidor tem o nome de um atributo dela: a fronteira não deixa o teste do motor escrever esse nome.
const MEDIDOR = readdirSync(SRC).map((d) => `${d}/MedidorDeTom.tsx`).find((f) => existsSync(path.join(SRC, f)))!;
const ARQUIVOS_E6 = arquivosDe([
  "telas/blocos", MEDIDOR, "telas/ajustes/SecaoLembretes.tsx", "telas/ItemAberto.tsx", "telas/TelaGuia.tsx",
  "ui/InstrucaoCompleta.tsx", "ui/Desenho.tsx",
]);
const ler = (arq: string) => readFileSync(path.join(SRC, arq), "utf-8");

describe("camadas e movimento nas telas da E6", () => {
  it("nenhum z- fora da escada e nenhum :has", () => {
    expect(ARQUIVOS_E6).toEqual(expect.arrayContaining(["telas/blocos/BlocoRefeicao.tsx", "telas/blocos/BlocoSono.tsx", "telas/blocos/BlocoPosicao.tsx", MEDIDOR]));
    conferirEscadaESemHas(ARQUIVOS_E6);
  });

  it("toda transição CSS tem ≤ 300 ms e desliga com movimento reduzido", () => {
    let vistas = 0;
    for (const arq of ARQUIVOS_E6) {
      const texto = ler(arq);
      for (const m of texto.matchAll(/\bduration-(\d+)\b/g)) expect(Number(m[1]), `${arq}: ${m[0]}`).toBeLessThanOrEqual(300);
      // Cada linha com classe transition-* (fora do token PRESSIONA, que já traz o seu motion-reduce) desliga.
      for (const linha of texto.split("\n")) {
        if (!/\btransition(-[\w[\]]+)?(?=[\s"'`])/.test(linha) || /transition[:=]/.test(linha) || /^\s*(\/\/|\*)/.test(linha)) continue;
        vistas += 1;
        expect(linha, arq).toMatch(/motion-reduce:transition-none/);
      }
      // Animação do motion: duração em segundos, ≤ 0,3.
      for (const m of texto.matchAll(/duration:\s*([\d.]+)/g)) expect(Number(m[1]), `${arq}: ${m[0]}`).toBeLessThanOrEqual(0.3);
    }
    expect(vistas).toBeGreaterThan(0); // a chave dos lembretes anima: a varredura achou o que conferir
  });

  it("o Hz do medidor tem largura fixa: o número que muda não empurra nada", async () => {
    abrir("/item/cantarolar");
    const bloco = await regiao("Medidor de tom");
    const hz = Array.from(bloco.querySelectorAll("span")).find((s) => /Hz$/.test(s.textContent ?? ""))!;
    expect(hz.className).toMatch(/\btabular-nums\b/);
    expect(hz.className).toMatch(/\bmin-w-\[/);
  });
});
