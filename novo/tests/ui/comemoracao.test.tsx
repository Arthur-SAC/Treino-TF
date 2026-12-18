import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { tocarSom } from "@/ui/som";
import { Comemoracao } from "@/ui/Comemoracao";
import { POSICAO_ACIMA_DO_TOAST } from "@/ui/Desfazer";
import { COR_ATRIBUTO } from "@/ui/tema";
import { PERFIL } from "@perfil";
import { espiarVibracao, movimentoReduzido } from "./ajuda";

const FESTA = [30, 60, 30, 60, 30, 120, 200];
const CHEGOU_LA = PERFIL.textos.chegouLa;

/** A grande vem por React.lazy: espera o módulo chegar. */
async function esperarGrande() {
  return screen.findByRole("dialog", {}, { timeout: 3000 });
}

let vibrar: ReturnType<typeof espiarVibracao>;
beforeEach(() => {
  vibrar = espiarVibracao();
  vi.mocked(tocarSom).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("<Comemoracao> curtas", () => {
  it("comemoração aparece como status com o texto e chama onFim depois de 1,5 s (fake timers)", () => {
    vi.useFakeTimers();
    const onFim = vi.fn();
    render(<Comemoracao tipo="periodo" texto="De manhã cedo: completo" onFim={onFim} />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveTextContent("De manhã cedo: completo");
    act(() => vi.advanceTimersByTime(1499));
    expect(onFim).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onFim).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  it("comemoração de período não intercepta toque: o botão embaixo continua clicável", () => {
    const clicou = vi.fn();
    render(
      <>
        <button type="button" onClick={clicou}>Desfazer</button>
        <Comemoracao tipo="periodo" texto="Completo" onFim={() => {}} />
      </>,
    );
    const status = screen.getByRole("status");
    expect(status.className).toContain("pointer-events-none");
    for (const el of Array.from(status.querySelectorAll<HTMLElement>("*"))) expect(el.className).not.toContain("pointer-events-auto");
    // fica acima do toast do Desfazer, sem cobri-lo (mesma constante do Desfazer)
    expect(status.className).toContain(POSICAO_ACIMA_DO_TOAST);
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(clicou).toHaveBeenCalledTimes(1);
  });

  it("comemoração de nível fecha ao tocar e vibra [10, 40, 10]", () => {
    vi.useFakeTimers();
    const onFim = vi.fn();
    render(<Comemoracao tipo="nivel" texto="Nível 2" subtexto="Começo" cor={COR_ATRIBUTO.musgo} onFim={onFim} />);
    expect(vibrar).toHaveBeenCalledWith([10, 40, 10]);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Nível 2");
    expect(status).toHaveTextContent("Começo");
    expect(status.className).toContain(POSICAO_ACIMA_DO_TOAST);
    fireEvent.click(screen.getByRole("button", { name: /Nível 2/ }));
    expect(onFim).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(2500));
    expect(onFim).toHaveBeenCalledTimes(1); // o timer não chama de novo
  });

  it("comemoração de nível some sozinha em 2,5 s", () => {
    vi.useFakeTimers();
    const onFim = vi.fn();
    render(<Comemoracao tipo="nivel" texto="Nível 2" onFim={onFim} />);
    act(() => vi.advanceTimersByTime(2499));
    expect(onFim).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  it("período vibra [10, 40, 10]", () => {
    render(<Comemoracao tipo="periodo" texto="Completo" onFim={() => {}} />);
    expect(vibrar).toHaveBeenCalledWith([10, 40, 10]);
  });

  it("com movimento reduzido a comemoração não anima (sem style de transform)", () => {
    movimentoReduzido(true);
    render(<Comemoracao tipo="nivel" texto="Nível 2" onFim={() => {}} />);
    const status = screen.getByRole("status");
    for (const el of [status, ...Array.from(status.querySelectorAll<HTMLElement>("*"))]) {
      const t = el.style.transform;
      expect(t === "" || t === "none", `transform: ${t}`).toBe(true);
      expect(el.style.opacity === "" || el.style.opacity === "1").toBe(true);
    }
  });
});

describe("<Comemoracao> fase", () => {
  it("comemoração de fase mostra texto e subtexto, some em 4 s e vibra [20, 60, 20, 60, 40]", () => {
    vi.useFakeTimers();
    const onFim = vi.fn();
    render(<Comemoracao tipo="fase" texto="Etapa um concluída" subtexto="Começa Etapa dois" onFim={onFim} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Etapa um concluída");
    expect(status).toHaveTextContent("Começa Etapa dois");
    expect(screen.getByText("Etapa um concluída").className).toContain("font-titulo");
    expect(vibrar).toHaveBeenCalledWith([20, 60, 20, 60, 40]);
    act(() => vi.advanceTimersByTime(3999));
    expect(onFim).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  it("comemoração de fase fecha ao tocar", () => {
    const onFim = vi.fn();
    render(<Comemoracao tipo="fase" texto="Etapa um concluída" subtexto="Começa Etapa dois" onFim={onFim} />);
    fireEvent.click(screen.getByRole("button", { name: /Etapa um concluída/ }));
    expect(onFim).toHaveBeenCalledTimes(1);
  });
});

describe("<Comemoracao> grande", () => {
  it("comemoração grande cobre a tela, só fecha em 'Continuar' (ou Escape) e vibra o padrão de festa", async () => {
    const onFim = vi.fn();
    render(<Comemoracao tipo="grande" texto={CHEGOU_LA} subtexto="Todas as fases" onFim={onFim} />);
    const dialog = await esperarGrande();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.className).toMatch(/(^|\s)fixed(\s|$)/);
    expect(dialog.className).toMatch(/(^|\s)inset-0(\s|$)/);
    expect(dialog.className).toContain("bg-creme");
    const titulo = document.getElementById(dialog.getAttribute("aria-labelledby") ?? "");
    expect(titulo).toHaveTextContent(CHEGOU_LA);
    expect(dialog).toHaveTextContent("Todas as fases");
    expect(vibrar).toHaveBeenCalledWith(FESTA);

    const continuar = screen.getByRole("button", { name: "Continuar" });
    expect(continuar).toHaveFocus();
    expect(continuar.className).toContain("min-h-toque");

    // tocar no fundo não fecha
    fireEvent.click(dialog);
    fireEvent.click(titulo!);
    expect(onFim).not.toHaveBeenCalled();

    fireEvent.click(continuar);
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  it("na grande o Tab não sai do 'Continuar' (nada atrás dela recebe foco)", async () => {
    render(
      <>
        <button type="button">Atrás</button>
        <Comemoracao tipo="grande" texto={CHEGOU_LA} onFim={() => {}} />
      </>,
    );
    await esperarGrande();
    const continuar = screen.getByRole("button", { name: "Continuar" });
    expect(continuar).toHaveFocus();
    // o happy-dom não anda o foco sozinho: o que trava é o Tab ter o padrão cancelado
    expect(fireEvent.keyDown(document, { key: "Tab" })).toBe(false);
    expect(continuar).toHaveFocus();
    expect(fireEvent.keyDown(document, { key: "Tab", shiftKey: true })).toBe(false);
    expect(continuar).toHaveFocus();
  });

  it("depois do 'Continuar' o foco volta pra quem estava com ele antes da grande (não cai no body)", async () => {
    render(<button type="button">Quem abriu</button>);
    const quem = screen.getByRole("button", { name: "Quem abriu" });
    quem.focus();
    render(<Comemoracao tipo="grande" texto={CHEGOU_LA} onFim={() => {}} />);
    await esperarGrande();
    expect(screen.getByRole("button", { name: "Continuar" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(quem).toHaveFocus();
  });

  it("o confete remede o canvas ao girar a tela e para de ouvir ao sair", async () => {
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const ouvir = vi.spyOn(window, "addEventListener");
    const parar = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<Comemoracao tipo="fase" texto="Etapa um concluída" onFim={() => {}} />);
    const resize = ouvir.mock.calls.find(([t]) => t === "resize");
    expect(resize).toBeDefined();
    unmount();
    expect(parar.mock.calls.some(([t, f]) => t === "resize" && f === resize![1])).toBe(true);
  });

  it("canvas e confete parado moram fora da Comemoracao (sem import circular com a grande)", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    // A partir deste arquivo, não do diretório de onde o vitest rodou.
    const grande = readFileSync(path.resolve(__dirname, "../../src/ui/ComemoracaoGrande.tsx"), "utf8");
    expect(grande).not.toMatch(/from "\.\/Comemoracao"/);
  });

  it("grande fecha com Escape e não agenda fim sozinha", async () => {
    const agendar = vi.spyOn(window, "setTimeout");
    const onFim = vi.fn();
    render(<Comemoracao tipo="grande" texto={CHEGOU_LA} onFim={onFim} />);
    await esperarGrande();
    expect(agendar.mock.calls.some(([, ms]) => [1500, 2500, 4000].includes(ms as number))).toBe(false); // nenhum dos tempos das outras
    expect(onFim).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onFim).toHaveBeenCalledTimes(1);
  });

  it("com movimento reduzido, fase e grande não criam canvas animado nem chamam requestAnimationFrame, e mostram o confete parado", async () => {
    movimentoReduzido(true);
    const raf = vi.spyOn(window, "requestAnimationFrame");
    render(<Comemoracao tipo="fase" texto="Etapa um concluída" subtexto="Começa Etapa dois" onFim={() => {}} />);
    expect(document.querySelector("canvas")).toBeNull();
    expect(screen.getByTestId("confete-parado")).toBeInTheDocument();
    expect(screen.getByText("Etapa um concluída")).toBeInTheDocument();
    expect(raf).not.toHaveBeenCalled();
    act(() => screen.getByText("Etapa um concluída").click()); // fecha; desmonta abaixo

    render(<Comemoracao tipo="grande" texto={CHEGOU_LA} subtexto="Todas as fases" onFim={() => {}} />);
    const dialog = await esperarGrande();
    expect(dialog.querySelector("canvas")).toBeNull();
    expect(dialog.querySelector("[data-testid='confete-parado']")).not.toBeNull();
    // título inteiro, sem letra entrando
    const titulo = document.getElementById(dialog.getAttribute("aria-labelledby") ?? "")!;
    expect(titulo).toHaveTextContent(CHEGOU_LA);
    for (const el of Array.from(titulo.querySelectorAll<HTMLElement>("*"))) {
      expect(el.style.transform === "" || el.style.transform === "none").toBe(true);
      expect(el.style.opacity === "" || el.style.opacity === "1").toBe(true);
    }
    expect(raf).not.toHaveBeenCalled();
    expect(vibrar).toHaveBeenCalledWith(FESTA); // vibrar não é movimento na tela
  });

  it("sem movimento reduzido, fase e grande desenham num canvas", async () => {
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    render(<Comemoracao tipo="fase" texto="Etapa um concluída" onFim={() => {}} />);
    expect(document.querySelector("canvas")).not.toBeNull();
    expect(screen.queryByTestId("confete-parado")).toBeNull();
  });

  it("desmontar a grande cancela o requestAnimationFrame", async () => {
    let n = 100;
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => ++n);
    const caf = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const { unmount } = render(<Comemoracao tipo="grande" texto={CHEGOU_LA} onFim={() => {}} />);
    const dialog = await esperarGrande();
    expect(dialog.querySelector("canvas")).not.toBeNull();
    // os quadros do canvas (o motion também usa rAF pras letras; aqui só interessa o do confete)
    const doCanvas = () => raf.mock.calls.flatMap(([cb], i) => (cb.name === "quadro" ? [raf.mock.results[i].value as number] : []));
    expect(doCanvas().length).toBeGreaterThan(0);
    // roda um quadro: ele se reagenda com um id novo, e é esse que tem que ser cancelado
    const primeiro = raf.mock.calls.find(([cb]) => cb.name === "quadro")![0];
    act(() => primeiro(16));
    const ultimo = doCanvas().at(-1)!;
    expect(doCanvas().length).toBeGreaterThan(1);
    unmount();
    expect(caf).toHaveBeenCalledWith(ultimo);
    expect(n).toBeGreaterThan(100);
  });
});

describe("som das comemorações", () => {
  it.each([false, true])(
    "cada comemoração chama tocarSom com o próprio tipo, uma vez só, também com movimento reduzido (reduzido=%s)",
    async (reduzido) => {
      movimentoReduzido(reduzido);
      vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
      vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
      for (const tipo of ["periodo", "nivel", "fase", "grande"] as const) {
        vi.mocked(tocarSom).mockClear();
        const { unmount, rerender } = render(<Comemoracao tipo={tipo} texto="Feito" onFim={() => {}} />);
        if (tipo === "grande") await esperarGrande();
        rerender(<Comemoracao tipo={tipo} texto="Feito" onFim={() => {}} />);
        expect(tocarSom).toHaveBeenCalledTimes(1);
        expect(tocarSom).toHaveBeenCalledWith(tipo);
        unmount();
      }
    },
  );
});
