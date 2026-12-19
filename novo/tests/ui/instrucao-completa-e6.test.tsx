import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import type { Instrucao } from "@/catalogo/tipos";
import { InstrucaoCompleta } from "@/ui/InstrucaoCompleta";
import { PERFIL } from "@perfil";

function instrucao(extra: Partial<Instrucao> = {}): Instrucao {
  return {
    praQueServe: "Abrir o quadril.",
    quanto: "5 a 8 minutos.",
    passos: ["Sente.", "Troque o lado."],
    praRenderMais: "Solte o ar devagar.",
    comoSaberSeEstaCerto: "Puxa na coxa.",
    errosComuns: ["Forçar o joelho."],
    adaptar: { maisFacil: "Almofada.", maisDificil: "Mais tempo." },
    ...extra,
  };
}

const titulos = () => screen.getAllByRole("heading").map((h) => h.textContent);

describe("<InstrucaoCompleta> na E6", () => {
  it("InstrucaoCompleta mostra a seção de praVoces com o título do perfil só quando há praVoces, depois de 'Pra render mais'", () => {
    const titulo = PERFIL.textos.praVoces!;
    const { unmount } = render(<InstrucaoCompleta instrucao={instrucao({ praVoces: "Uma segura, a outra conta." })} />);
    const t = titulos();
    expect(t[t.indexOf("Pra render mais") + 1]).toBe(titulo);
    expect(screen.getByRole("heading", { name: titulo }).tagName).toBe("H2");
    expect(screen.getByText("Uma segura, a outra conta.")).toBeInTheDocument();
    unmount();

    render(<InstrucaoCompleta instrucao={instrucao()} />);
    expect(titulos()).not.toContain(titulo);
  });

  it("recolhida, a seção de praVoces fica atrás do 'Ver tudo' com as outras", async () => {
    render(<InstrucaoCompleta instrucao={instrucao({ praVoces: "Juntas." })} recolhivel />);
    expect(titulos()).not.toContain(PERFIL.textos.praVoces);
    await userEvent.click(screen.getByRole("button", { name: "Ver tudo" }));
    expect(titulos()).toContain(PERFIL.textos.praVoces);
  });

  it("a figura (SVG do perfil) aparece no passo a passo, antes dos passos, com o título como nome; recolhida também (Task 26)", async () => {
    const figura = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path data-teste="" d="M0 0H10"/></svg>';
    const { unmount } = render(<InstrucaoCompleta instrucao={instrucao({ titulo: "Teste do quadril", figura })} recolhivel />);
    const desenho = screen.getByRole("img", { name: "Desenho: Teste do quadril" });
    const secao = screen.getByRole("heading", { name: "Passo a passo" }).closest("section")!;
    expect(secao).toContainElement(desenho);
    expect(desenho.querySelector("[data-teste]")).not.toBeNull();
    // Antes da lista de passos: ela olha o desenho e depois lê.
    expect(desenho.compareDocumentPosition(secao.querySelector("ol")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Dentro do texto da instrução: as varreduras de discrição pulam, como o resto do texto.
    expect(desenho.closest("[data-texto-instrucao]")).not.toBeNull();
    unmount();

    render(<InstrucaoCompleta instrucao={instrucao()} />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("sem título, a figura se chama 'Desenho: como fazer'", () => {
    render(<InstrucaoCompleta instrucao={instrucao({ figura: '<svg viewBox="0 0 1 1"></svg>' })} />);
    expect(screen.getByRole("img", { name: "Desenho: como fazer" })).toBeInTheDocument();
  });

  it("o bloco entra logo depois de 'Pra que serve', antes do passo a passo", () => {
    render(<InstrucaoCompleta instrucao={instrucao()} bloco={<section aria-labelledby="b"><h2 id="b">Bloco do alvo</h2></section>} />);
    expect(titulos().slice(0, 3)).toEqual(["Pra que serve", "Bloco do alvo", "Passo a passo"]);
  });
});
