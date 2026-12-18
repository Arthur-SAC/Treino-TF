import { act, fireEvent, render, screen } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Folha, useFechaNoVoltar } from "@/ui/Folha";
import { movimentoReduzido } from "./ajuda";

function Tela({ onFechar = () => {} }: { onFechar?: () => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberta(true)}>Abrir detalhes</button>
      <Folha
        aberta={aberta}
        titulo="Detalhes"
        onFechar={() => {
          onFechar();
          setAberta(false);
        }}
      >
        <p>Conteúdo da folha</p>
      </Folha>
    </>
  );
}

/**
 * Voltar do navegador, determinístico: no happy-dom o `history.back()` dispara o `popstate` na
 * hora (síncrono), então basta rodar dentro do `act` pra o setState do `onFechar` já estar
 * renderizado na volta. Devolve quantos `popstate` chegaram (sempre 1: o voltar aconteceu).
 */
function voltar(): number {
  let pops = 0;
  const contar = () => pops++;
  window.addEventListener("popstate", contar);
  try {
    act(() => window.history.back());
  } finally {
    window.removeEventListener("popstate", contar);
  }
  return pops;
}

beforeEach(() => {
  movimentoReduzido(true); // sem animação de saída: o dialog some na hora
  window.history.replaceState(null, "", "/antes");
  window.history.pushState(null, "", "/tela");
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.style.overflow = "";
});

describe("<Folha>", () => {
  it("folha abre como dialog, fecha com Escape e devolve o foco a quem abriu", () => {
    const onFechar = vi.fn();
    render(<Tela onFechar={onFechar} />);
    const abrir = screen.getByRole("button", { name: "Abrir detalhes" });
    abrir.focus();
    fireEvent.click(abrir);

    const dialog = screen.getByRole("dialog", { name: "Detalhes" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", { name: "Detalhes" })).toHaveFocus();
    expect(screen.getByText("Conteúdo da folha")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden"); // a página atrás não rola

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onFechar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(abrir).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
    expect(window.location.pathname).toBe("/tela"); // a entrada da folha saiu, a tela ficou
    expect(window.history.state?.folha).toBeUndefined();
    expect(onFechar).toHaveBeenCalledTimes(1);
  });

  it("fecha no ✕ (alvo ≥ 44 px) e no fundo escurecido", () => {
    const onFechar = vi.fn();
    render(<Tela onFechar={onFechar} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    const fechar = screen.getByRole("button", { name: "Fechar" });
    expect(fechar.className).toContain("min-h-toque");
    expect(fechar.className).toContain("min-w-toque");
    fireEvent.click(fechar);
    expect(onFechar).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    // tocar dentro do painel não fecha
    fireEvent.click(screen.getByText("Conteúdo da folha"));
    expect(onFechar).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("folha-fundo"));
    expect(onFechar).toHaveBeenCalledTimes(2);
  });

  it("Tab fica preso dentro da folha (aria-modal de verdade): do último volta pro primeiro, e Shift+Tab do título vai pro último", () => {
    function ComDois() {
      const [aberta, setAberta] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setAberta(true)}>Abrir detalhes</button>
          <button type="button">Atrás da folha</button>
          <Folha aberta={aberta} titulo="Detalhes" onFechar={() => setAberta(false)}>
            <button type="button">Confirmar</button>
          </Folha>
        </>
      );
    }
    render(<ComDois />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    const fecharBtn = screen.getByRole("button", { name: "Fechar" });
    const confirmar = screen.getByRole("button", { name: "Confirmar" });
    expect(screen.getByRole("heading", { name: "Detalhes" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(confirmar).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(fecharBtn).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(confirmar).toHaveFocus();
    // foco que escapou pra trás da folha volta pra dentro no próximo Tab
    screen.getByRole("button", { name: "Atrás da folha", hidden: true }).focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(fecharBtn).toHaveFocus();
  });

  it("o painel rola sozinho", () => {
    render(<Tela />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("overflow-y-auto");
    expect(dialog.className).toContain("overscroll-contain");
  });

  it("voltar do navegador fecha a folha e não sai da tela", () => {
    const onFechar = vi.fn();
    render(<Tela onFechar={onFechar} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    expect(voltar()).toBe(1);
    expect(onFechar).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe("/tela");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.history.state?.folha).toBeUndefined();
  });

  it("fechar pelo ✕ não deixa entrada sobrando: um voltar depois sai da tela", () => {
    render(<Tela />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(window.location.pathname).toBe("/tela");
    expect(window.history.state?.folha).toBeUndefined();

    expect(voltar()).toBe(1);
    expect(window.location.pathname).toBe("/antes");
  });

  it("desmontada aberta (o Desfazer tirou a linha dela) leva a própria entrada: o voltar depois sai da tela", () => {
    const onFechar = vi.fn();
    function ComLinha() {
      const [linha, setLinha] = useState(true);
      const [aberta, setAberta] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setAberta(true)}>Abrir detalhes</button>
          <button type="button" onClick={() => setLinha(false)}>Desfazer</button>
          {linha && <Folha aberta={aberta} titulo="Detalhes" onFechar={onFechar}><p>Conteúdo da folha</p></Folha>}
        </>
      );
    }
    render(<ComLinha />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    expect(window.history.state?.folha).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Desfazer", hidden: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.history.state?.folha).toBeUndefined();
    expect(window.location.pathname).toBe("/tela");
    expect(onFechar).not.toHaveBeenCalled(); // quem desmontou já sabe

    expect(voltar()).toBe(1);
    expect(window.location.pathname).toBe("/antes");
  });

  it("abrir preserva o estado do roteador no histórico", () => {
    window.history.replaceState({ idx: 3, key: "k" }, "");
    render(<Tela />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    expect(window.history.state).toMatchObject({ idx: 3, key: "k" });
  });

  it("fechar antes do efeito rodar ainda chama onFechar uma vez e não empilha entrada", () => {
    const onFechar = vi.fn();
    const antes = window.history.length;
    function FechaNaHora() {
      const fechar = useFechaNoVoltar(true, onFechar);
      // layout effect roda antes do efeito que empilha: é o toque rápido logo depois de montar
      useLayoutEffect(() => fechar(), [fechar]);
      return null;
    }
    render(<FechaNaHora />);
    expect(onFechar).toHaveBeenCalledTimes(1);
    expect(window.history.length).toBe(antes);
    expect(window.history.state?.folha).toBeUndefined();
    expect(window.location.pathname).toBe("/tela");
  });

  describe("fechar e reabrir no mesmo instante (o history.back() do navegador é assíncrono)", () => {
    /** Segura os history.back() como o navegador: o popstate só chega quando `soltar()` roda. */
    function backAssincrono() {
      const real = window.history.back.bind(window.history);
      let pendentes = 0;
      vi.spyOn(window.history, "back").mockImplementation(() => {
        pendentes++;
      });
      return () =>
        act(() => {
          for (; pendentes > 0; pendentes--) real();
        });
    }

    it("pelo ✕: a folha reaberta não fecha sozinha com o popstate atrasado, e o voltar ainda fecha ela", () => {
      const soltar = backAssincrono();
      const onFechar = vi.fn();
      render(<Tela onFechar={onFechar} />);
      fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
      fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
      fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" })); // antes do popstate chegar
      soltar();
      expect(screen.getByRole("dialog", { name: "Detalhes" })).toBeInTheDocument();
      expect(onFechar).toHaveBeenCalledTimes(1);
      expect(window.history.state?.folha).toBeDefined(); // a reaberta tem a entrada dela

      vi.mocked(window.history.back).mockRestore();
      expect(voltar()).toBe(1);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(onFechar).toHaveBeenCalledTimes(2);
      expect(window.location.pathname).toBe("/tela");
      expect(window.history.state?.folha).toBeUndefined();
    });

    it("se o popstate da volta nunca chega, a folha reaberta empilha a entrada dela mesmo assim (até 1,5 s depois)", () => {
      vi.useFakeTimers();
      try {
        vi.spyOn(window.history, "back").mockImplementation(() => {}); // a volta se perdeu
        const onFechar = vi.fn();
        render(<Tela onFechar={onFechar} />);
        fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
        fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
        fireEvent.click(screen.getByRole("button", { name: "Abrir detalhes" }));
        const marcaVelha = window.history.state?.folha;
        act(() => vi.advanceTimersByTime(1500));
        expect(window.history.state?.folha).toBeDefined();
        expect(window.history.state?.folha).not.toBe(marcaVelha);
        expect(screen.getByRole("dialog", { name: "Detalhes" })).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    it("pela prop (fechou por fora e reabriu): idem", () => {
      const soltar = backAssincrono();
      const onFechar = vi.fn();
      const { rerender } = render(<Folha aberta titulo="Detalhes" onFechar={onFechar} />);
      rerender(<Folha aberta={false} titulo="Detalhes" onFechar={onFechar} />);
      rerender(<Folha aberta titulo="Detalhes" onFechar={onFechar} />);
      soltar();
      expect(screen.getByRole("dialog", { name: "Detalhes" })).toBeInTheDocument();
      expect(onFechar).not.toHaveBeenCalled();
      expect(window.history.state?.folha).toBeDefined();

      vi.mocked(window.history.back).mockRestore();
      expect(voltar()).toBe(1);
      expect(onFechar).toHaveBeenCalledTimes(1);
      expect(window.location.pathname).toBe("/tela");
    });
  });

  it("marca o body com folha-aberta enquanto houver alguma aberta (conta as empilhadas) e tira ao fechar e ao desmontar", () => {
    function Duas({ a, b }: { a: boolean; b: boolean }) {
      return (
        <>
          <Folha aberta={a} titulo="Uma" onFechar={() => {}} />
          <Folha aberta={b} titulo="Outra" onFechar={() => {}} />
        </>
      );
    }
    const marcado = () => document.body.classList.contains("folha-aberta");
    const { rerender, unmount } = render(<Duas a={false} b={false} />);
    expect(marcado()).toBe(false);
    rerender(<Duas a b={false} />);
    expect(marcado()).toBe(true);
    rerender(<Duas a b />);
    expect(marcado()).toBe(true);
    rerender(<Duas a={false} b />); // a de baixo fechou, a de cima segue
    expect(marcado()).toBe(true);
    rerender(<Duas a={false} b={false} />);
    expect(marcado()).toBe(false);
    rerender(<Duas a b />);
    expect(marcado()).toBe(true);
    unmount(); // desmontou aberta
    expect(marcado()).toBe(false);
  });
});
