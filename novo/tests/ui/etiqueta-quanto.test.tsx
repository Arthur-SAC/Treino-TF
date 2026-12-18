import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EtiquetaQuanto } from "@/ui/EtiquetaQuanto";

function montar(texto: string) {
  render(
    <ul aria-label="Resumo">
      <EtiquetaQuanto texto={texto} />
    </ul>,
  );
  return screen.getByRole("listitem");
}

describe("<EtiquetaQuanto>", () => {
  it("tira o ponto final (semPontoFinal)", () => {
    expect(montar("5 a 8 minutos.").textContent).toBe("5 a 8 minutos");
  });

  it("etiqueta com texto longo quebra linha, sem reticências", () => {
    const longo = "3 séries de 12 a 15 repetições com 90 segundos de descanso entre elas, nas segundas, quartas e sextas.";
    const li = montar(longo);
    expect(li.textContent).toBe(longo.slice(0, -1));
    expect(li.textContent).not.toContain("…");
    expect(li.className).not.toMatch(/truncate|text-ellipsis|whitespace-nowrap|line-clamp/);
    expect(li.className).toMatch(/whitespace-normal|break-words/);
  });
});
