import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GraficoPeso } from "@/ui/GraficoPeso";
import { PERFIL } from "@perfil";
import { movimentoReduzido } from "./ajuda";

const MASSA = PERFIL.medidas.pesoCorporal;
const PARTIDA = { data: PERFIL.partida.data, valor: PERFIL.partida.medidas[MASSA] };
const pesos = [
  { medida: MASSA, data: PARTIDA.data, valor: PARTIDA.valor },
  { medida: MASSA, data: "2026-12-23", valor: PARTIDA.valor - 0.4 },
];
const montar = () =>
  render(<GraficoPeso nome="Massa" unidade="kg" pesos={pesos} partida={PARTIDA} meta={null} perdaKgSemana={PERFIL.metas.perdaKgSemana} />);

afterEach(() => vi.restoreAllMocks());

describe("<GraficoPeso>", () => {
  it("a linha nasce invisível: o traço de comprimento zero não vira um pontinho no começo", () => {
    movimentoReduzido(false);
    const { container } = montar();
    const linha = container.querySelector("path[stroke-linecap]") as SVGPathElement;
    expect(linha).not.toBeNull();
    expect(Number(linha.style.opacity)).toBeLessThan(0.05);
  });

  it("com movimento reduzido, a linha já está pronta", () => {
    movimentoReduzido(true);
    const { container } = montar();
    const linha = container.querySelector("path[stroke-linecap]") as SVGPathElement;
    expect(linha.style.opacity).toBe("");
    expect(linha.getAttribute("stroke-dasharray")).toBeNull();
  });
});
