import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ItemRotina } from "@/catalogo/tipos";
import { CardPeriodo } from "@/telas/inicio/CardPeriodo";

// E6, Task 12: o item opcional aparece e marca, mas não entra no "x de y" nem segura o "feito" do período.
const base = { resumo: "", periodo: "cedo" as ItemRotina["periodo"], dias: [1], instrucao: "i", atributo: "a" };
const ITENS: ItemRotina[] = [
  { ...base, id: "um", nome: "Um" },
  { ...base, id: "dois", nome: "Dois" },
  { ...base, id: "solta", nome: "Solta", opcional: true },
];
const card = (marcadas: string[], itens = ITENS) =>
  render(<CardPeriodo periodo="cedo" rotulo="Cedo" itens={itens} marcadas={new Set(marcadas)} onMarcar={() => {}} onAbrir={() => {}} />);

describe("CardPeriodo com item opcional", () => {
  it("conta só os obrigatórios", () => {
    card(["um"]);
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Solta" })).toBeInTheDocument();
  });

  it("fica feito com o opcional desmarcado", () => {
    card(["um", "dois"]);
    expect(screen.getByText("feito")).toBeInTheDocument();
  });

  it("com o opcional marcado também, continua feito (não vira '3 de 2')", () => {
    card(["um", "dois", "solta"]);
    expect(screen.getByText("feito")).toBeInTheDocument();
    expect(screen.queryByText(/de \d/)).toBeNull();
  });

  it("período só com opcional não mostra conta nem feito", () => {
    card(["solta"], [ITENS[2]]);
    expect(screen.queryByText("feito")).toBeNull();
    expect(screen.queryByText(/de \d/)).toBeNull();
  });
});
