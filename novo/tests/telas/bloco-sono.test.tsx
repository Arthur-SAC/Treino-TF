import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { PERFIL } from "@perfil";
import { rotas } from "@/rotas";
import { db } from "@/dados/banco";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { marcar } from "@/dados/marcacoes";
import { somarDias } from "@/rotina/data";
import { horaDeDormir, horaPcDesliga } from "@/rotina/sono";
import { BlocoSono } from "@/telas/blocos/BlocoSono";

// E6, Task 14c: o bloco da rampa do sono, com a `sonoRampa` do exemplo e o item de luz apagada do exemplo.
const rampa = PERFIL.metas.sonoRampa!;
const LUZ = PERFIL.sono!.itemLuz;
const CHAVE = "sono:inicioRampa";
const QUARTA = "2026-12-16";
const linhaHoje = (semanas: number) => {
  const deitar = horaDeDormir(rampa, semanas);
  return `Hoje: PC ${horaPcDesliga(deitar, rampa.leituraMin)} · deitar ${deitar}`;
};

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.estado.clear()]);
});
afterEach(() => vi.useRealTimers());

describe("<BlocoSono>", () => {
  it("sono:inicioRampa é gravado uma vez na primeira abertura do bloco e não muda depois", async () => {
    expect(await lerEstado<string | null>(CHAVE, null)).toBeNull();
    const { unmount } = render(<BlocoSono hoje={QUARTA} />);
    await waitFor(async () => expect(await lerEstado<string | null>(CHAVE, null)).toBe(QUARTA));
    await screen.findByText(linhaHoje(0));
    unmount();

    const depois = somarDias(QUARTA, 9);
    render(<BlocoSono hoje={depois} />);
    await screen.findByText(/^Hoje: PC/);
    await new Promise((r) => setTimeout(r, 50));
    expect(await lerEstado<string | null>(CHAVE, null)).toBe(QUARTA);
  });

  it("BlocoSono mostra 'Hoje: PC <hora> · deitar <hora>' e a semana da rampa; sem hora enquanto carrega", async () => {
    render(<BlocoSono hoje={QUARTA} />);
    // Antes do banco responder (início da rampa e noites feitas), nenhuma hora.
    expect(screen.queryByText(/Hoje: PC/)).toBeNull();
    expect(screen.queryByText(/\d\d:\d\d/)).toBeNull();
    const bloco = await screen.findByRole("region", { name: "Hora de deitar" });
    expect(within(bloco).getByText(linhaHoje(0))).toBeInTheDocument();
    expect(within(bloco).getByText(`Semana 1 da rampa: 0 de ${rampa.diasPraAvancar} noites pra adiantar ${rampa.passoMin} min.`)).toBeInTheDocument();
  });

  it("com uma semana cumprida, a hora adianta um passo e a semana conta a de agora", async () => {
    const inicio = "2026-12-07"; // segunda
    await gravarEstado(CHAVE, inicio);
    for (let k = 0; k < rampa.diasPraAvancar; k++) await marcar(LUZ, somarDias(inicio, k));
    await marcar(LUZ, "2026-12-14"); // uma noite já na 2ª semana
    render(<BlocoSono hoje={QUARTA} />);
    const bloco = await screen.findByRole("region", { name: "Hora de deitar" });
    expect(await within(bloco).findByText(linhaHoje(1))).toBeInTheDocument();
    expect(within(bloco).getByText(`Semana 2 da rampa: 1 de ${rampa.diasPraAvancar} noites pra adiantar ${rampa.passoMin} min.`)).toBeInTheDocument();
  });

  it("no alvo, diz que já está na hora final", async () => {
    const inicio = "2026-01-05"; // uma segunda, quase um ano antes
    await gravarEstado(CHAVE, inicio);
    for (let s = 0; s < 40; s++) for (let k = 0; k < rampa.diasPraAvancar; k++) await marcar(LUZ, somarDias(inicio, s * 7 + k));
    render(<BlocoSono hoje={QUARTA} />);
    const bloco = await screen.findByRole("region", { name: "Hora de deitar" });
    const deitar = rampa.alvo;
    expect(await within(bloco).findByText(`Hoje: PC ${horaPcDesliga(deitar, rampa.leituraMin)} · deitar ${deitar}`)).toBeInTheDocument();
    expect(within(bloco).getByText(/da rampa: na hora final\.$/)).toBeInTheDocument();
  });

  it("início gravado inválido não derruba o bloco: lê como ausente e regrava com hoje", async () => {
    await gravarEstado(CHAVE, "ontem");
    render(<BlocoSono hoje={QUARTA} />);
    expect(await screen.findByText(linhaHoje(0))).toBeInTheDocument();
    await waitFor(async () => expect(await lerEstado<string | null>(CHAVE, null)).toBe(QUARTA));
  });

  it("no item aberto com alvo sono, o bloco aparece às 00:30 com a noite anterior", async () => {
    await gravarEstado("faseAtual", "etapa-quatro"); // a fase do exemplo com os itens de bloco
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 15, 0, 30)); // terça 00:30: ainda a noite de segunda (e fora do dia de medir)
    const router = createMemoryRouter(rotas, { initialEntries: ["/item/deitar-cedo"] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("region", { name: "Hora de deitar" });
    await waitFor(async () => expect(await lerEstado<string | null>(CHAVE, null)).toBe("2026-12-14"));
  });
});
