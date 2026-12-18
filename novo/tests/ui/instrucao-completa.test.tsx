import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import type { Instrucao } from "@/catalogo/tipos";
import { InstrucaoCompleta } from "@/ui/InstrucaoCompleta";

function instrucao(extra: Partial<Instrucao> = {}): Instrucao {
  return {
    praQueServe: "Abrir o quadril.",
    quanto: "5 a 8 minutos.",
    ajusteAparelho: "Banco na altura do joelho.",
    passos: ["Sente.", "Segure 2 minutos.", "Troque o lado."],
    praRenderMais: "Solte o ar devagar.",
    comoSaberSeEstaCerto: "Puxa na coxa.",
    errosComuns: ["Forçar o joelho."],
    adaptar: { maisFacil: "Almofada.", maisDificil: "Mais tempo." },
    ...extra,
  };
}

const ORDEM = [
  "Pra que serve",
  "Ajuste do aparelho",
  "Passo a passo",
  "Pra render mais",
  "Como saber se está certo",
  "Erros comuns",
  "Como adaptar",
];

describe("<InstrucaoCompleta>", () => {
  it("mostra as 7 seções na ordem da §5.3, sem seção 'Quanto'", () => {
    render(<InstrucaoCompleta instrucao={instrucao()} />);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual(ORDEM);
    expect(screen.queryByText("Quanto")).toBeNull();
    expect(screen.queryByText(/5 a 8 minutos/)).toBeNull(); // o quanto é a etiqueta, fora daqui
    expect(screen.getByText("Abrir o quadril.")).toBeInTheDocument();
    expect(screen.getByText("Banco na altura do joelho.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((l) => l.textContent)).toEqual(
      expect.arrayContaining(["Sente.", "Segure 2 minutos.", "Troque o lado.", "Forçar o joelho."]),
    );
    expect(screen.getByText("Almofada.")).toBeInTheDocument();
    expect(screen.getByText("Mais tempo.")).toBeInTheDocument();
  });

  it("'Pra render mais' tem o destaque verde com a barra interna, sem borda lateral", () => {
    render(<InstrucaoCompleta instrucao={instrucao()} />);
    const titulo = screen.getByRole("heading", { name: "Pra render mais" });
    const secao = titulo.closest("section") as HTMLElement;
    expect(within(secao).getByTestId("barra-destaque").className).toContain("bg-concluido");
    expect(titulo.className).toContain("text-concluido");
    expect(document.querySelectorAll("[class*='border-l-']")).toHaveLength(0);
  });

  it("sem ajusteAparelho e sem nota, a seção não aparece", () => {
    render(<InstrucaoCompleta instrucao={instrucao({ ajusteAparelho: undefined })} />);
    expect(screen.queryByRole("heading", { name: "Ajuste do aparelho" })).toBeNull();
    expect(screen.getAllByRole("heading")).toHaveLength(6);
  });

  it("nota da academia aparece como 'Na Sul: …' dentro de 'Ajuste do aparelho'", () => {
    render(
      <InstrucaoCompleta
        instrucao={instrucao({ ajusteAparelho: undefined })}
        nota={{ academia: "Sul", texto: "pino no 4." }}
      />,
    );
    const titulo = screen.getByRole("heading", { name: "Ajuste do aparelho" });
    const secao = titulo.closest("section") as HTMLElement;
    expect(secao).toHaveTextContent("Na Sul: pino no 4.");
  });

  it("evidenciaFraca mostra o selo 'evidência fraca'", () => {
    const { rerender } = render(<InstrucaoCompleta instrucao={instrucao()} />);
    expect(screen.queryByText("evidência fraca")).toBeNull();
    rerender(<InstrucaoCompleta instrucao={instrucao({ evidenciaFraca: true })} />);
    const secao = screen.getByRole("heading", { name: "Pra render mais" }).closest("section") as HTMLElement;
    expect(within(secao).getByText("evidência fraca")).toBeInTheDocument();
  });

  it("sem vídeo, não há player nem link", () => {
    render(
      <InstrucaoCompleta
        instrucao={instrucao({ video: { url: "https://youtu.be/x", mostra: "Variação", conferidoEm: "2026-12-16", conferidoPor: "ela" } })}
      />,
    );
    expect(document.querySelector("iframe, video, a")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("passo com espera mostra o botão '▶ 2:00' com aria-label 'Iniciar cronômetro de 2:00'; passo sem espera não mostra", () => {
    render(<InstrucaoCompleta instrucao={instrucao({ esperas: [{ passo: 1, segundos: 120 }] })} />);
    const passos = within(screen.getByRole("heading", { name: "Passo a passo" }).closest("section") as HTMLElement).getAllByRole("listitem");
    expect(within(passos[0]).queryByRole("button")).toBeNull();
    const botao = within(passos[1]).getByRole("button", { name: "Iniciar cronômetro de 2:00" });
    expect(botao).toHaveTextContent("▶ 2:00");
    expect(botao.className).toContain("min-h-toque");
    expect(within(passos[2]).queryByRole("button")).toBeNull();
  });

  it("recolhível: só o ajuste e os passos; 'Ver tudo' abre o resto na ordem e 'Ver menos' recolhe", async () => {
    render(<InstrucaoCompleta instrucao={instrucao()} recolhivel />);
    const titulos = () => screen.getAllByRole("heading").map((h) => h.textContent);
    expect(titulos()).toEqual(["Ajuste do aparelho", "Passo a passo"]);
    const botao = screen.getByRole("button", { name: "Ver tudo" });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(botao.className).toContain("min-h-toque");
    await userEvent.click(botao);
    expect(titulos()).toEqual(ORDEM);
    const menos = screen.getByRole("button", { name: "Ver menos" });
    expect(menos).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(menos);
    expect(titulos()).toEqual(["Ajuste do aparelho", "Passo a passo"]);
  });

  it("sem recolhivel, não há botão de ver tudo", () => {
    render(<InstrucaoCompleta instrucao={instrucao()} />);
    expect(screen.queryByRole("button", { name: /Ver (tudo|menos)/ })).toBeNull();
  });
});
