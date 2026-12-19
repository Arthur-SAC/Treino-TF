import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { PERFIL } from "@perfil";
import { rotas } from "@/rotas";
import { CATALOGO } from "@/catalogo";
import { db } from "@/dados/banco";
import { gravarEstado } from "@/dados/estado";
import { salvarConfigLembrete } from "@/dados/lembretes";
import { posicaoDaVez } from "@/rotina/posicao";
import { rotaDoGuia } from "@/rotina/rota-guia";
import { BlocoPosicao } from "@/telas/blocos/BlocoPosicao";

// E6, Task 11c: o bloco da posição da vez no item aberto, com o exemplo.
const p = PERFIL.posicoes!;
const QUARTA = "2026-12-16";
const titulo = (id: string) => CATALOGO.instrucoes[id].titulo!;

describe("<BlocoPosicao>", () => {
  it("BlocoPosicao mostra 'Agora' e 'Depois' pelo título, com link /guia/:id de cada uma", async () => {
    const hora = "10:15";
    const { agora, depois } = posicaoDaVez(p, QUARTA, hora);
    expect(agora).not.toBe(depois);
    render(
      <MemoryRouter>
        <BlocoPosicao hoje={QUARTA} agora={hora} />
      </MemoryRouter>,
    );
    const bloco = await screen.findByRole("region", { name: "Na pausa" });
    const linhaAgora = within(bloco).getByText("Agora").closest("li")!;
    const linkAgora = within(linhaAgora).getByRole("link", { name: titulo(agora) });
    expect(linkAgora).toHaveAttribute("href", rotaDoGuia(agora));
    const linhaDepois = within(bloco).getByText("Depois").closest("li")!;
    const linkDepois = within(linhaDepois).getByRole("link", { name: titulo(depois) });
    expect(linkDepois).toHaveAttribute("href", rotaDoGuia(depois));
  });

  it("usa o intervalo do perfil: uma pausa depois, o 'Depois' vira o 'Agora'", async () => {
    const hora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    const antes = hora(p.inicioMin + 5);
    const { depois } = posicaoDaVez(p, QUARTA, antes);
    render(
      <MemoryRouter>
        <BlocoPosicao hoje={QUARTA} agora={hora(p.inicioMin + p.intervaloMin + 5)} />
      </MemoryRouter>,
    );
    const linhaAgora = (await screen.findByText("Agora")).closest("li")!;
    expect(within(linhaAgora).getByRole("link")).toHaveAccessibleName(titulo(depois));
  });
});

describe("<BlocoPosicao> com o intervalo configurado da pausa (G8)", () => {
  afterEach(async () => {
    await db.lembretes.clear();
  });

  it("BlocoPosicao usa o intervalo configurado da pausa e cai no do perfil sem config (G8)", async () => {
    const hora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    // Duas pausas e meia depois do início no intervalo do perfil; só uma e pouco no de 70 min.
    const agora = hora(p.inicioMin + 2 * p.intervaloMin + 5);
    const doPerfil = posicaoDaVez(p, QUARTA, agora).agora;
    const doConfigurado = posicaoDaVez({ ...p, intervaloMin: 70 }, QUARTA, agora).agora;
    expect(doPerfil).not.toBe(doConfigurado);

    await db.lembretes.clear();
    const { unmount } = render(
      <MemoryRouter>
        <BlocoPosicao hoje={QUARTA} agora={agora} />
      </MemoryRouter>,
    );
    const linha = () => screen.getByText("Agora").closest("li")!;
    await waitFor(() => expect(within(linha()).getByRole("link")).toHaveAccessibleName(titulo(doPerfil)));
    unmount();

    await salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 70 });
    render(
      <MemoryRouter>
        <BlocoPosicao hoje={QUARTA} agora={agora} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(within(linha()).getByRole("link")).toHaveAccessibleName(titulo(doConfigurado)));
  });

  it("enquanto a configuração carrega, não desenha nada (sem pisca do intervalo do perfil pro configurado)", async () => {
    const hora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    const agora = hora(p.inicioMin + 2 * p.intervaloMin + 5);
    await salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 70 });
    const vistos: string[] = [];
    const observar = () => {
      const l = screen.queryByText("Agora")?.closest("li");
      // O título (1º span do link; o "›" é decoração).
      if (l) vistos.push(within(l as HTMLElement).getByRole("link").querySelector("span")?.textContent ?? "");
    };
    render(
      <MemoryRouter>
        <BlocoPosicao hoje={QUARTA} agora={agora} />
      </MemoryRouter>,
    );
    // 1º quadro: a configuração ainda não chegou.
    expect(screen.queryByRole("region", { name: "Na pausa" })).toBeNull();
    const fim = titulo(posicaoDaVez({ ...p, intervaloMin: 70 }, QUARTA, agora).agora);
    await waitFor(() => {
      observar();
      expect(vistos.at(-1)).toBe(fim);
    });
    // Nunca apareceu a posição do intervalo do perfil.
    expect(new Set(vistos)).toEqual(new Set([fim]));
  });
});

describe("item aberto com alvo posição", () => {
  afterEach(() => vi.useRealTimers());

  it("mostra a posição da hora de agora no item aberto, e o link abre o guia", async () => {
    await Promise.all([db.marcacoes.clear(), db.estado.clear()]);
    await gravarEstado("faseAtual", "etapa-quatro"); // a fase do exemplo com os itens de bloco
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 10, 15));
    const { agora } = posicaoDaVez(p, QUARTA, "10:15");
    const router = createMemoryRouter(rotas, { initialEntries: ["/item/trocar-apoio"] });
    render(<RouterProvider router={router} />);
    const bloco = await screen.findByRole("region", { name: "Na pausa" });
    const linhaAgora = within(bloco).getByText("Agora").closest("li")!;
    await userEvent.click(within(linhaAgora).getByRole("link", { name: titulo(agora) }));
    expect(router.state.location.pathname).toBe(rotaDoGuia(agora));
    expect(await screen.findByRole("heading", { level: 1, name: titulo(agora) })).toBeInTheDocument();
  });
});
