import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { rotas } from "@/rotas";
import { CATALOGO, expoe } from "@/catalogo";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { Check } from "@/ui/Check";
import { Toque } from "@/ui/Toque";
import { ProvedorDesfazer, useDesfazer } from "@/ui/Desfazer";
import { TEMA } from "@/ui/tema";
import { semPontoFinal } from "@/ui/texto";
import tailwind from "../../tailwind.config";
import { textosParaDiscricao } from "../ui/ajuda";

// Segunda-feira; a contagem de cada período vem do catálogo (os itens da fase inicial).
const SEGUNDA = new Date(2026, 11, 14, 9, 0, 0);
const DA_FASE = new Set(CATALOGO.fases.find((f) => f.id === PERFIL.faseInicial)!.itens);
const NO_PERIODO = (p: string) => CATALOGO.itens.filter((i) => DA_FASE.has(i.id) && i.periodo === p && i.dias.includes(SEGUNDA.getDay())).length;
const ANTES = NO_PERIODO(PERFIL.periodos.ids[0]);
const ROTULO = PERFIL.periodos.rotulos.util[PERFIL.periodos.ids[0]];
const ROTULO_NOITE = PERFIL.periodos.rotulos.util[PERFIL.periodos.ids[3]];
const CAMINHOS = ["/", "/item/alongar-cedo", "/item/manha", "/lista", "/progresso", "/item/nao-existe"];

function movimentoReduzido(ligado: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (q: string) =>
      ({
        matches: ligado && q.includes("prefers-reduced-motion: reduce"),
        media: q,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

function montar(caminho = "/") {
  const router = createMemoryRouter(rotas, { initialEntries: [caminho] });
  render(<RouterProvider router={router} />);
  return router;
}

// O banco responde depois do primeiro render: espera a tela ficar pronta (cards, chips com nível, botão do item).
async function pronto(caminho: string) {
  if (caminho === "/") {
    await screen.findByRole("region", { name: ROTULO_NOITE });
    await screen.findAllByRole("button", { name: /, nível \d+$/ });
  } else if (caminho.startsWith("/item/") && caminho !== "/item/nao-existe") {
    await screen.findByRole("button", { name: /^Marcar como feito/ });
  } else {
    await screen.findByRole("navigation", { name: "Abas" }); // a trava responde antes da tela
  }
}

function semTransformDeAnimacao(el: HTMLElement) {
  const t = el.style.transform;
  expect(t === "" || t === "none", `transform: ${t}`).toBe(true);
}

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(SEGUNDA);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("polimento da casca (E1)", () => {
  it("todo botão, link e checkbox da casca tem min-h-toque (44 px, fonte única no tema)", async () => {
    for (const caminho of CAMINHOS) {
      montar(caminho);
      await pronto(caminho);
      const alvos = Array.from(document.querySelectorAll<HTMLElement>("button, a, [role=checkbox]"));
      expect(alvos.length, caminho).toBeGreaterThan(0);
      for (const el of alvos) expect(el.className, `${caminho}: ${el.textContent}`).toMatch(/(^|\s)min-h-toque(\s|$)/);
      cleanup();
    }
    // O token do Tailwind sai do tema: 44 px tem uma fonte só.
    expect(TEMA.toqueMinPx).toBe(44);
    expect(tailwind.theme?.extend?.minHeight).toEqual({ toque: "44px" });
    expect(tailwind.theme?.extend?.minWidth).toEqual({ toque: "44px" });
  });

  it("com movimento reduzido, o check e o Toque não recebem transform de animação", () => {
    movimentoReduzido(true);
    const onChange = vi.fn();
    const { rerender } = render(<Check feito={false} onChange={onChange} rotulo="Chá" />);
    const check = screen.getByRole("checkbox", { name: "Chá" });
    const bolinha = check.querySelector("span") as HTMLElement;
    fireEvent.click(check);
    rerender(<Check feito onChange={onChange} rotulo="Chá" />);
    expect(onChange).toHaveBeenCalledWith(true);
    semTransformDeAnimacao(bolinha);
    expect(bolinha.className).toContain("transition-none");
    cleanup();

    const onPress = vi.fn();
    render(<Toque onPress={onPress} aria-label="Abrir">x</Toque>);
    const botao = screen.getByRole("button", { name: "Abrir" });
    fireEvent.pointerDown(botao);
    semTransformDeAnimacao(botao);
    fireEvent.pointerUp(botao);
    fireEvent.click(botao);
    expect(onPress).toHaveBeenCalledTimes(1);
    semTransformDeAnimacao(botao);
  });

  it("com movimento reduzido, o toast aparece já no lugar (sem deslocamento nem transparência)", () => {
    movimentoReduzido(true);
    let avisar: ReturnType<typeof useDesfazer>["avisar"] = () => {};
    function Gancho() {
      avisar = useDesfazer().avisar;
      return null;
    }
    render(
      <ProvedorDesfazer>
        <Gancho />
      </ProvedorDesfazer>,
    );
    act(() => avisar("Chá da manhã: feito", () => {}));
    const caixa = screen.getByText("Chá da manhã: feito").parentElement as HTMLElement;
    semTransformDeAnimacao(caixa);
    expect(caixa.style.opacity === "" || caixa.style.opacity === "1").toBe(true);
  });

  it("o primeiro toque no check marca: um único click depois que a tela fica pronta já muda o contador, no mesmo frame", async () => {
    montar();
    const card = await screen.findByRole("region", { name: ROTULO });
    expect(within(card).getByText(`0 de ${ANTES}`)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("checkbox", { name: "Chá da manhã" }));
    expect(within(card).getByText(`1 de ${ANTES}`)).toBeInTheDocument(); // otimista: no mesmo frame
  });

  it("nenhum texto visível (nem nome acessível) da casca casa com EXPOE, também com o toast aberto", async () => {
    const conferir = (onde: string) => {
      for (const t of textosParaDiscricao()) expect(expoe(t), `${onde}: ${t}`).toBe(false);
    };
    for (const caminho of CAMINHOS) {
      montar(caminho);
      await pronto(caminho);
      conferir(caminho);
      cleanup();
    }
    montar();
    await pronto("/");
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    conferir("toast");
  });

  it("chips do item aberto não terminam com ponto, e a cor do atributo não vem de borda lateral", async () => {
    montar("/item/alongar-cedo");
    const resumo = await screen.findByRole("list", { name: "Resumo" });
    for (const chip of within(resumo).getAllByRole("listitem")) expect(chip.textContent?.trim()).not.toMatch(/\.$/);
    // borda lateral em card arredondado vira meia-lua: nenhuma
    expect(Array.from(document.querySelectorAll<HTMLElement>("[class*='border-l-']")).map((el) => el.className)).toHaveLength(0);
    expect(screen.getByTestId("chip-atributo").querySelector("svg")).not.toBeNull();
    expect(screen.getByTestId("barra-destaque")).toBeInTheDocument();
    cleanup();

    montar();
    await pronto("/");
    expect(document.querySelectorAll("[class*='border-l-']")).toHaveLength(0);
    for (const chip of screen.getAllByTestId("chip-atributo")) expect(chip.querySelector("svg")).not.toBeNull();
  });

  it("semPontoFinal tira só o ponto do fim", () => {
    expect(semPontoFinal("5 a 8 minutos.")).toBe("5 a 8 minutos");
    expect(semPontoFinal("3 x 10 ...  ")).toBe("3 x 10");
    expect(semPontoFinal("1,5 kg")).toBe("1,5 kg");
    expect(semPontoFinal("2.5 km")).toBe("2.5 km");
  });
});
