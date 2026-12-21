import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { declarar } from "@/dados/declaracoes";
import { gravarEstado } from "@/dados/estado";
import { marcar } from "@/dados/marcacoes";
import { Comemoracao } from "@/ui/Comemoracao";
import { POSICAO_TOAST_COM_FOLHA, RESERVA_TOAST, RESERVA_TOAST_FOLHA } from "@/ui/Desfazer";
import { CORES_FESTA } from "@/ui/particulas";
import { PERFIL } from "@perfil";
import { TEMA } from "@/ui/tema";
import { movimentoReduzido } from "../ui/ajuda";

// Caminho a partir deste arquivo (como no config.test.ts), não do diretório de onde o vitest rodou.
const fonteDe = (arq: string) => path.resolve(__dirname, "../../src", arq);

// Quarta e sábado; contagens vêm do catálogo.
const QUARTA = new Date(2026, 11, 16, 9, 0, 0);
const SABADO = new Date(2026, 11, 19, 10, 0, 0);
const [FASE_UM, , FASE_TRES] = PERFIL.catalogo.fases;
const [CEDO, , , NOITE] = PERFIL.periodos.ids;
const ROTULO = PERFIL.periodos.rotulos.util[CEDO];
const DECLARAVEL = { nome: "Ritmo", criterio: "Ritmo na semana toda", id: "ritmo-n2" }; // atributo de nível 1, com critério declarado no nível 2
const ALVOS = "button, a, [role=checkbox]";
const TOQUE = /(^|\s)min-h-toque(\s|$)/;

beforeEach(async () => {
  window.history.replaceState(null, "");
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(QUARTA);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.style.overflow = "";
});

function montar() {
  render(<RouterProvider router={createMemoryRouter(rotas, { initialEntries: ["/"] })} />);
}

async function pronto() {
  await screen.findByRole("region", { name: PERFIL.periodos.rotulos.util[NOITE] });
  await screen.findAllByRole("button", { name: /, nível \d+$/ });
}

function todosComToque(onde: string, raiz: ParentNode = document) {
  const alvos = Array.from(raiz.querySelectorAll<HTMLElement>(ALVOS));
  expect(alvos.length, onde).toBeGreaterThan(0);
  const sem = alvos.filter((el) => !TOQUE.test(el.className)).map((el) => el.getAttribute("aria-label") ?? el.textContent);
  expect(sem, onde).toEqual([]);
}

function semTransform(el: HTMLElement) {
  const t = el.style.transform;
  expect(t === "" || t === "none", `transform: ${t}`).toBe(true);
}

describe("polimento do Início (E2)", () => {
  it("todo botão, link e checkbox do Início e das folhas tem min-h-toque (token da E1)", async () => {
    montar();
    await pronto();
    todosComToque("Início");

    // folha de atributo, inclusive a confirmação e o já declarado
    await userEvent.click(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` }));
    let f = await screen.findByRole("dialog", { name: DECLARAVEL.nome });
    todosComToque("folha de atributo", f);
    await userEvent.click(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` }));
    todosComToque("folha de atributo confirmando", f);
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    await within(f).findByRole("button", { name: `Desfazer declaração: ${DECLARAVEL.criterio}` });
    todosComToque("folha de atributo declarado", f);
    await userEvent.click(within(f).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    // folha da fase
    await userEvent.click(screen.getByRole("button", { name: `Abrir a fase ${FASE_UM.nome}` }));
    f = await screen.findByRole("dialog", { name: FASE_UM.nome });
    todosComToque("folha da fase", f);
    cleanup();

    // sábado: o seletor A/B
    vi.setSystemTime(SABADO);
    montar();
    await screen.findByRole("group", { name: "Qual fim de semana" });
    todosComToque("sábado");
  });

  it("rolando até o fim, o último check do Início fica acima do toast do Desfazer (A15: mesma reserva, importada)", async () => {
    montar();
    await pronto();
    const raiz = screen.getByRole("region", { name: ROTULO }).parentElement as HTMLElement;
    expect(raiz.className.split(/\s+/)).toContain(RESERVA_TOAST);
    // A regra é estrutural: o Início não tem padding-bottom solto, usa a constante do Desfazer.
    const fonte = readFileSync(fonteDe("telas/Inicio.tsx"), "utf8");
    expect(fonte).toMatch(/import \{[^}]*RESERVA_TOAST[^}]*\} from "\.\.\/ui\/Desfazer"/);
    expect(fonte).not.toMatch(/["'`\s]pb-\d/);
    // E a folha também reserva o lugar do toast no fim do que rola.
    await userEvent.click(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` }));
    const f = await screen.findByRole("dialog", { name: DECLARAVEL.nome });
    expect(f.className).toContain(RESERVA_TOAST_FOLHA);
    // ...e o toast desce pro pé da tela enquanto ela está aberta (a barra de abas fica atrás dela).
    expect(document.body.classList.contains("folha-aberta")).toBe(true);
    fireEvent.click(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` }));
    fireEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    const toast = await screen.findByText("Declarado");
    expect(toast.closest("[role=status]")!.className).toContain(POSICAO_TOAST_COM_FOLHA);
  });

  it("o carrossel de chips é a única coisa com overflow-x e a página não tem largura fixa > 320 px", async () => {
    montar();
    await pronto();
    const rolam = Array.from(document.querySelectorAll<HTMLElement>("[class*='overflow-x-']"));
    expect(rolam).toEqual([screen.getByRole("list", { name: "Atributos da fase" })]);
    expect(rolam[0].className).toContain("overflow-x-auto");
    const larguras = Array.from(document.querySelectorAll<HTMLElement>("*"))
      .flatMap((el) => (typeof el.className === "string" ? el.className.split(/\s+/) : []))
      .flatMap((c) => {
        const px = /^(?:min-)?w-\[(\d+(?:\.\d+)?)px\]$/.exec(c);
        const rem = /^(?:min-)?w-\[(\d+(?:\.\d+)?)rem\]$/.exec(c);
        return px ? [Number(px[1])] : rem ? [Number(rem[1]) * 16] : [];
      });
    for (const l of larguras) expect(l).toBeLessThanOrEqual(320);
  });

  it("nada que importa é cortado com reticências: meta, nome do item, resumo e texto do toast quebram linha", async () => {
    montar();
    await pronto();
    const meta = await screen.findByText(/^Meta: /);
    expect(meta.className).not.toMatch(/truncate|text-ellipsis|line-clamp/);
    const linha = screen.getByRole("button", { name: "Abrir Chá da manhã" });
    for (const s of Array.from(linha.querySelectorAll("span"))) expect(s.className).not.toMatch(/truncate|text-ellipsis|line-clamp/);
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    const toast = await screen.findByText("Chá da manhã: feito");
    expect(toast.className).not.toMatch(/truncate|text-ellipsis|line-clamp/);
  });

  it("com movimento reduzido, marcar o último item mostra a comemoração sem transform e o chip não pulsa", async () => {
    movimentoReduzido(true);
    const daFase = new Set(CATALOGO.fases.find((f) => f.id === PERFIL.faseInicial)!.itens);
    const antes = CATALOGO.itens.filter((i) => daFase.has(i.id) && i.periodo === CEDO && i.dias.includes(3));
    for (const i of antes.slice(0, -1)) await marcar(i.id, "2026-12-16");
    montar();
    await pronto();
    const card = screen.getByRole("region", { name: ROTULO });
    await within(card).findByText(`${antes.length - 1} de ${antes.length}`);
    fireEvent.click(within(card).getByRole("checkbox", { name: antes.at(-1)!.nome }));
    const festa = await screen.findByText(`${ROTULO} fechado`);
    for (let el: HTMLElement | null = festa; el && el !== document.body; el = el.parentElement) semTransform(el);
    for (const chip of screen.getAllByTestId("chip-atributo")) semTransform(chip);
  });

  it("com movimento reduzido, o chip que subiu não pulsa", async () => {
    movimentoReduzido(true);
    montar();
    await pronto();
    await userEvent.click(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 1` }));
    const f = await screen.findByRole("dialog", { name: DECLARAVEL.nome });
    await userEvent.click(within(f).getByRole("button", { name: `Já cumpri: ${DECLARAVEL.criterio}` }));
    await userEvent.click(within(f).getByRole("button", { name: "Confirmar" }));
    await userEvent.click(await within(f).findByRole("button", { name: "Aceitar o Nv 2" }));
    await userEvent.click(await within(f).findByRole("button", { name: "Fechar" }));
    await screen.findByText(`${DECLARAVEL.nome} subiu pro Nv 2`);
    await new Promise((r) => setTimeout(r, 120)); // meio dos 300 ms do pulso
    semTransform(screen.getByRole("button", { name: `${DECLARAVEL.nome}, nível 2` }).closest("li") as HTMLElement);
  });

  it("com movimento reduzido, a grande aparece estática e o botão 'Continuar' tem 44 px", async () => {
    movimentoReduzido(true);
    const raf = vi.spyOn(window, "requestAnimationFrame");
    render(<Comemoracao tipo="grande" texto={PERFIL.textos.chegouLa} subtexto={`Todos os critérios da ${FASE_TRES.nome} cumpridos.`} onFim={() => {}} />);
    const d = await screen.findByRole("dialog", {}, { timeout: 3000 });
    expect(d.querySelector("canvas")).toBeNull();
    expect(within(d).getByTestId("confete-parado")).toBeInTheDocument();
    for (const el of Array.from(d.querySelectorAll<HTMLElement>("*"))) {
      semTransform(el);
      expect(el.style.opacity === "" || el.style.opacity === "1").toBe(true);
    }
    const continuar = within(d).getByRole("button", { name: "Continuar" });
    expect(continuar.className).toMatch(TOQUE);
    expect(TEMA.toqueMinPx).toBe(44);
    expect(raf.mock.calls.filter(([cb]) => cb.name === "quadro")).toHaveLength(0);
  });

  it("o primeiro toque no check marca (sem precisar de foco antes): um único click após o render já grava no banco", async () => {
    montar();
    await pronto();
    expect(document.activeElement).toBe(document.body);
    const check = within(screen.getByRole("region", { name: ROTULO })).getByRole("checkbox", { name: "Chá da manhã" });
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-checked", "true");
    await waitFor(async () => expect(await db.marcacoes.get("manha@2026-12-16")).toBeDefined());
    expect(await db.marcacoes.count()).toBe(1);
  });

  it("a festa nunca vira rosa: cores sólidas do tema e a onda em cobre (vermelho translúcido sobre creme dá rosa)", () => {
    expect(CORES_FESTA).toEqual(PERFIL.marca.festa.cores);
    const fonte = readFileSync(fonteDe("ui/particulas.ts"), "utf8");
    // nada de transparência aplicada às peças: elas encolhem ao sumir
    expect(fonte).not.toMatch(/globalAlpha\s*=\s*alfa/);
    expect(fonte).toMatch(/strokeStyle\s*=\s*COR_ONDA/);
  });
});

describe("estados que dependem do banco", () => {
  it("na terceira fase com um critério declarado, a folha da fase também tem alvos de 44 px", async () => {
    await gravarEstado("faseAtual", FASE_TRES.id);
    await gravarEstado("faseDesde", "2026-12-02");
    await declarar("saida-tres-a", "2026-12-10");
    montar();
    await userEvent.click(await screen.findByRole("button", { name: `Abrir a fase ${FASE_TRES.nome}` }));
    const f = await screen.findByRole("dialog", { name: FASE_TRES.nome });
    await within(f).findByRole("button", { name: /^Desfazer declaração/ });
    todosComToque("folha da terceira fase", f);
  });
});
