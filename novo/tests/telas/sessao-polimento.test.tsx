import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { BarraDescanso, POSICAO_DESCANSO, RESERVA_DESCANSO } from "@/treino/BarraDescanso";
import { GRADE_LINHA } from "@/treino/LinhaSerie";
import { POSICAO_TOAST, RESERVA_TOAST } from "@/ui/Desfazer";
import { TEMA } from "@/ui/tema";
import { movimentoReduzido, textosParaDiscricao } from "../ui/ajuda";

const QUARTA_17H = new Date("2026-12-16T17:00:00");
const PX = 16; // 1rem

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA_17H);
  window.history.replaceState(null, "");
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function montar(caminho = "/treino/pernas-seg") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  return render(<RouterProvider router={router} />);
}
async function carregada() {
  await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ })).toHaveLength(6));
}
const bloco = (p: string) => screen.getByTestId(`bloco-${p}`);
const linha = (p: string, o: number) => screen.getByTestId(`linha-${p}-${o}`);
const reps = (p: string, o: number) => within(linha(p, o)).getByLabelText(/^repetições/);
const check = (p: string, o: number) => within(linha(p, o)).getByRole("checkbox");

async function fazer(p: string, o: number, r = "10") {
  fireEvent.change(reps(p, o), { target: { value: r } });
  await waitFor(async () => expect((await db.series.toArray()).some((s) => s.prescricao === p && s.ordem === o && s.reps === Number(r))).toBe(true));
  fireEvent.click(check(p, o));
  await waitFor(() => expect(check(p, o)).toHaveAttribute("aria-checked", "true"));
}

/** "1.5rem" → 24, "44px" → 44. */
function emPx(v: string): number {
  const m = /^([\d.]+)(rem|px)$/.exec(v);
  if (!m) throw new Error(`medida inesperada: ${v}`);
  return m[2] === "rem" ? Number(m[1]) * PX : Number(m[1]);
}
/** Classe de espaçamento do Tailwind ("pb-14", "gap-x-1") → px (1 unidade = 0,25rem). */
const passoTailwind = (cls: string) => Number(/-(\d+(?:\.\d+)?)$/.exec(cls)![1]) * 0.25 * PX;
/** "bottom-[calc(env(safe-area-inset-bottom)+5rem)]" → 80. */
const offsetDoFundo = (cls: string) => Number(/\+([\d.]+)rem\)\]$/.exec(cls)![1]) * PX;

describe("sessão: polimento (320 a 360 px, movimento reduzido, toque, camadas)", () => {
  it("em 320 px a grade da linha cabe e a 'última vez' fica legível (quebra em duas linhas, nunca corta)", async () => {
    const colunas = /grid-cols-\[([^\]]+)\]/.exec(GRADE_LINHA)![1].split("_");
    expect(colunas).toHaveLength(5); // # | última vez | kg | reps | ✓
    expect(colunas[1]).toBe("minmax(0,1fr)"); // só a "última vez" é flexível
    const fixas = [colunas[0], colunas[2], colunas[3], colunas[4]].map(emPx);
    expect(fixas[3]).toBeGreaterThanOrEqual(TEMA.toqueMinPx); // a coluna do check comporta 44 px
    const vaos = 4 * passoTailwind(/gap-x-(\S+)/.exec(GRADE_LINHA)![0]);
    // 320 − casca (px-4) − card do bloco (px-3) − linha (px-1)
    const util = 320 - 2 * 16 - 2 * 12 - 2 * 4;
    const sobra = util - fixas.reduce((a, b) => a + b, 0) - vaos;
    // "62,5" em text-sm com algarismos tabulares ≈ 5 × 0,6em × 14 px = 42 px
    expect(sobra).toBeGreaterThanOrEqual(44);

    montar();
    await carregada();
    const ultima = within(linha("elevacao-maquina", 0)).getByTestId("ultima-vez");
    expect(ultima.className).toContain("flex-wrap");
    expect(ultima.className).toContain("min-w-0");
    for (const el of [ultima, ...Array.from(ultima.querySelectorAll("*"))]) expect(el.className).not.toMatch(/truncate|text-ellipsis|overflow-hidden/);
  });

  it("com prefers-reduced-motion, check da série, linha feita e barra de descanso sem transição", async () => {
    movimentoReduzido(true);
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    expect(linha("dobra-sentada", 0).className).not.toMatch(/transition/);
    const bolinha = check("dobra-sentada", 0).firstElementChild as HTMLElement;
    expect(bolinha.className).toContain("transition-none");
    expect(bolinha.style.transform === "" || bolinha.style.transform === "none").toBe(true); // sem "estalo"
    await waitFor(() => expect(screen.getByRole("progressbar", { name: "Descanso feito" })).toBeInTheDocument());
    expect(screen.getByRole("progressbar", { name: "Descanso feito" }).className).not.toMatch(/transition/);
  });

  it("focar um campo chama scrollIntoView({ block: 'center' })", async () => {
    const rolar = vi.fn();
    const antes = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { value: rolar, configurable: true, writable: true });
    onTestFinished(() => {
      if (antes) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", antes);
      else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    });
    montar();
    await carregada();
    const kg = within(linha("prensa", 1)).getByLabelText(/^kg/);
    act(() => kg.focus());
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: "center" }));
    expect(rolar.mock.contexts.at(-1)).toBe(kg);
    rolar.mockClear();
    act(() => reps("prensa", 1).focus());
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: "center" }));
  });

  it("todo botão da sessão (ⓘ, Trocar, academia, ⏸, Pular, Terminar, ⋯) tem min-h-toque (e min-w-toque se é ícone)", async () => {
    montar();
    await carregada();
    await fazer("dobra-sentada", 0);
    await waitFor(() => expect(screen.getByRole("button", { name: "Pausar descanso" })).toBeInTheDocument());

    const nomes = [/como fazer/, /^Trocar/, /^Norte$/, /^Sul$/, /^Pausar descanso$/, /^Pular descanso$/, /^Terminar treino$/, /^Mais opções$/];
    for (const nome of nomes) {
      const botoes = screen.getAllByRole("button", { name: nome });
      expect(botoes.length, String(nome)).toBeGreaterThan(0);
      for (const b of botoes) expect(b.className, String(nome)).toMatch(/(^|\s)min-h-toque(\s|$)/);
    }
    // Ícones (sem texto além de um símbolo): também 44 de largura.
    for (const nome of [/^Pausar descanso$/, /^Mais opções$/]) expect(screen.getByRole("button", { name: nome }).className).toMatch(/(^|\s)min-w-toque(\s|$)/);
    for (const c of screen.getAllByRole("checkbox")) {
      expect(c.className).toMatch(/(^|\s)min-h-toque(\s|$)/);
      expect(c.className).toMatch(/(^|\s)min-w-toque(\s|$)/);
    }
    // E tudo que é tocável na sessão (inclusive os campos) tem pelo menos a altura do toque.
    for (const b of screen.getAllByRole("button")) expect(b.className, b.textContent ?? "").toMatch(/(^|\s)min-h-toque(\s|$)/);
    for (const i of screen.getAllByRole("textbox")) expect(i.className).toMatch(/(^|\s)min-h-toque(\s|$)/);
  });

  it("a barra de descanso está na escada de camadas (z abaixo de 55) e a posição dela e a reserva do fim vêm das constantes exportadas, não de pb-* solto", async () => {
    const { container } = render(
      <BarraDescanso descanso={{ totalMs: 90_000, fimEm: Date.now() + 90_000, restantePausadoMs: null, origem: { prescricao: "p", ordem: 0 } }} onPausar={() => {}} onRetomar={() => {}} onPular={() => {}} onAcabou={() => {}} />,
    );
    const barra = container.firstElementChild as HTMLElement;
    const z = Number(/(?:^|\s)z-\[?(\d+)\]?(?:\s|$)/.exec(barra.className)![1]);
    expect(z).toBeGreaterThan(40); // acima da barra de abas
    expect(z).toBeLessThan(55); // abaixo da comemoração curta, da folha e do toast
    expect(barra.className).toContain(POSICAO_DESCANSO);

    // A barra mora no lugar do toast: mesma posição, mesma altura (44 px + py-1).
    expect(POSICAO_DESCANSO).toBe(POSICAO_TOAST);
    const caixa = barra.firstElementChild as HTMLElement;
    expect(caixa.className).toMatch(/(^|\s)py-1(\s|$)/);
    const topoDaBarra = offsetDoFundo(POSICAO_DESCANSO) + TEMA.toqueMinPx + 2 * 0.25 * PX; // 8,25rem
    // A casca já reserva 6rem; com a reserva da sessão, o fim do que rola fica acima da barra (e do toast)…
    const fimDoConteudo = 6 * PX + passoTailwind(RESERVA_DESCANSO);
    expect(fimDoConteudo).toBeGreaterThanOrEqual(topoDaBarra);
    // …e não mais que isso: a barra divide o lugar com o toast, então a folga é a mesma do toast.
    expect(RESERVA_DESCANSO).toBe(RESERVA_TOAST);
    expect(fimDoConteudo - topoDaBarra).toBeLessThanOrEqual(1.5 * PX);

    // Na tela: a reserva é a constante (uma classe pb-* só, a dela).
    container.remove();
    montar();
    await carregada();
    const artigo = screen.getByRole("heading", { level: 1 }).closest("article")!;
    expect(artigo.className.split(/\s+/).filter((c) => c.startsWith("pb-"))).toEqual([RESERVA_DESCANSO]);
  });

  it("em 320 px, a linha feita com o nome de outro exercício não estoura a grade", async () => {
    montar();
    await carregada();
    await fazer("elevacao-maquina", 0);
    fireEvent.click(within(bloco("elevacao-maquina")).getByRole("button", { name: "Trocar exercício" }));
    const folha = await screen.findByRole("dialog", { name: "Trocar exercício" });
    fireEvent.click(within(folha).getAllByRole("button").find((b) => /barra/i.test(b.textContent ?? ""))!);
    await waitFor(() => expect(within(linha("elevacao-maquina", 0)).getByText("Elevação de quadril na máquina")).toBeInTheDocument());

    const l = linha("elevacao-maquina", 0);
    const grade = l.firstElementChild as HTMLElement;
    expect(grade.className).toBe(GRADE_LINHA);
    expect(grade.children).toHaveLength(5); // o nome não entrou na grade
    const nome = within(l).getByText("Elevação de quadril na máquina");
    expect(grade.contains(nome)).toBe(false);
    expect(nome.className).toContain("break-words"); // nome comprido quebra, não alarga
    expect(within(grade).getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  });

  it("nenhum rótulo visível da sessão (nem nome acessível) é exposto pelo filtro do perfil", async () => {
    for (const t of PERFIL.catalogo.treinos.map((x) => x.id)) {
      const r = montar(`/treino/${t}`);
      await waitFor(() => expect(screen.getAllByRole("button", { name: /como fazer/ }).length).toBeGreaterThan(0));
      expect(textosParaDiscricao().some((t) => PERFIL.expoe(t))).toBe(false);
      for (const el of screen.getAllByRole("button")) expect(PERFIL.expoe(el.getAttribute("aria-label") ?? "")).toBe(false);
      r.unmount();
    }
  });
});
