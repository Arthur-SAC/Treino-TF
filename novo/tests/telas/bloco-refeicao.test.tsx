import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { BlocoRefeicao } from "@/telas/blocos/BlocoRefeicao";

// Exemplo: a etapa quatro tem o cardápio completo. Almoço = sopa de lentilha (rende 2, ela come 1):
// lentilha 160 g crua na panela (fator 2,5, "cozida") → 80 g crua na porção → 200 g cozida no prato;
// aveia 40 g na panela → 20 g no prato (não muda no preparo). Por porção: 330 kcal, 21 g de proteína.
// O dia da segunda: café (panqueca 230/8) + almoço (330/21) + jantar (330/21).
const SEGUNDA = "2026-12-14";
const SEXTA = "2026-12-18";

beforeEach(async () => {
  await db.estado.clear();
  await gravarEstado("faseAtual", "etapa-quatro");
});

describe("<BlocoRefeicao>", () => {
  it("BlocoRefeicao mostra cada ingrediente com 'na panela' e 'no prato' em gramas (pronto do produto pelas porções) e o total de kcal e proteína", async () => {
    render(<BlocoRefeicao momento="almoco" hoje={SEGUNDA} />);
    // Nada de prato enquanto a fase e a âncora carregam, mas o lugar já existe (Task 26): o resto do item aberto não pula.
    expect(screen.queryByText(/ g /)).toBeNull();
    const reserva = screen.getByTestId("bloco-refeicao-reserva");
    expect(reserva).toHaveAttribute("aria-hidden", "true");
    expect(reserva.className).toMatch(/\bmin-h-\[/);

    const bloco = await screen.findByRole("region", { name: "Almoço de hoje" });
    expect(screen.queryByTestId("bloco-refeicao-reserva")).toBeNull();
    expect(within(bloco).getByText("Sopa de lentilha")).toBeInTheDocument();
    expect(within(bloco).getByText("1 porção")).toBeInTheDocument();

    const lentilha = within(bloco).getByText("Lentilha").closest("li")!;
    expect(lentilha).toHaveTextContent("200 g cozida no prato");
    expect(lentilha).toHaveTextContent("160 g cru na panela");
    const aveia = within(bloco).getByText("Aveia em flocos").closest("li")!;
    expect(aveia).toHaveTextContent("20 g no prato");
    expect(aveia).toHaveTextContent("40 g na panela");

    expect(within(bloco).getByText("Nesta refeição: 330 kcal · 21 g de proteína")).toBeInTheDocument();
    expect(within(bloco).getByText(`No dia: ${(890).toLocaleString("pt-BR")} kcal · 50 g de proteína`)).toBeInTheDocument();
  });

  it("BlocoRefeicao na sexta à noite mostra 'Noite livre' e nenhuma grama", async () => {
    render(<BlocoRefeicao momento="jantar" hoje={SEXTA} />);
    const bloco = await screen.findByRole("region", { name: "Noite livre" });
    expect(bloco).not.toHaveTextContent(/\d g\b/);
    expect(bloco).not.toHaveTextContent(/kcal/);
    expect(within(bloco).queryByRole("list")).toBeNull();
  });

  it("momento sem prato no cardápio do dia diz isso, sem inventar grama", async () => {
    render(<BlocoRefeicao momento="lanche" hoje={SEGUNDA} />);
    const bloco = await screen.findByRole("region", { name: "Lanche de hoje" });
    expect(bloco).toHaveTextContent("O cardápio desta fase não tem prato pra este momento hoje.");
    expect(bloco).not.toHaveTextContent(/\d g\b/);
  });
});
