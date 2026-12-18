import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/dados/banco";
import { lerAncoraFimDeSemana } from "@/dados/fim-de-semana";
import { varianteFimDeSemana } from "@/rotina/fim-de-semana";
import { ProvedorDesfazer } from "@/ui/Desfazer";
import { SeletorFimDeSemana } from "@/ui/SeletorFimDeSemana";

// O seletor A/B que o Início e a Compras mostram: os mesmos rótulos e a mesma troca pontual da semana.
const SEMANA = "2026-W51"; // A no calendário

beforeEach(async () => {
  await db.estado.clear();
});

const montar = (variante: "A" | "B") =>
  render(
    <ProvedorDesfazer>
      <SeletorFimDeSemana semana={SEMANA} variante={variante} />
    </ProvedorDesfazer>,
  );

describe("SeletorFimDeSemana", () => {
  it("um grupo 'Qual fim de semana' com 'Fim de semana A' e 'Fim de semana B', a variante da semana pressionada", () => {
    montar("A");
    const grupo = screen.getByRole("group", { name: "Qual fim de semana" });
    expect(grupo).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fim de semana A" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Fim de semana B" })).toHaveAttribute("aria-pressed", "false");
    for (const b of screen.getAllByRole("button")) expect(b).toHaveClass("min-h-toque");
  });

  it("com movimento reduzido a troca de cor não anima (motion-reduce:transition-none)", () => {
    montar("A");
    for (const b of screen.getAllByRole("button")) expect(b).toHaveClass("transition-colors", "motion-reduce:transition-none");
  });

  it("tocar na outra grava a troca pontual da semana; tocar na que já vale não grava nada", async () => {
    montar("A");
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana A" }));
    expect(await db.estado.count()).toBe(0);
    await userEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    await waitFor(async () => expect(varianteFimDeSemana(SEMANA, await lerAncoraFimDeSemana())).toBe("B"));
  });

  it("se a troca não grava, avisa 'Não deu pra salvar. Tenta de novo.'", async () => {
    montar("A");
    vi.spyOn(db.estado, "put").mockRejectedValueOnce(new Error("disco cheio"));
    fireEvent.click(screen.getByRole("button", { name: "Fim de semana B" }));
    expect(await screen.findByText("Não deu pra salvar. Tenta de novo.")).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
