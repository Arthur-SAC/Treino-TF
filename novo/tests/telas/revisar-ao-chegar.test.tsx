import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));

import { CATALOGO } from "@/catalogo";
import type { Fase } from "@/catalogo/tipos";
import { db } from "@/dados/banco";
import { PERFIL } from "@perfil";
import type { ContextoAvaliacao } from "@/rotina/niveis";
import { useConquistas } from "@/rotina/useConquistas";
import { FolhaFase } from "@/telas/inicio/FolhaFase";
import { Comemoracao } from "@/ui/Comemoracao";
import { ProvedorDesfazer } from "@/ui/Desfazer";

// G20: no exemplo, as duas últimas fases têm a marca de revisar ao chegar; as três primeiras, não.
const [UM, DOIS, , QUATRO, CINCO] = PERFIL.catalogo.fases;
const TEXTO = PERFIL.textos.revisarAoChegar!;

const ctx: ContextoAvaliacao = {
  hoje: "2026-12-16",
  medidas: { ...PERFIL.partida.medidas },
  cargas: {},
  treinosPorSemana: {},
  diasFeitos: {},
  declaracoes: {},
};

function folha(fase: Fase) {
  const i = CATALOGO.fases.indexOf(fase);
  return render(
    <ProvedorDesfazer>
      <FolhaFase
      fase={fase}
      seguinte={CATALOGO.fases[i + 1] ?? null}
      anterior={CATALOGO.fases[i - 1] ?? null}
      ctx={ctx}
      hoje="2026-12-16"
      onAvancar={() => {}}
      onVoltar={() => {}}
      />
    </ProvedorDesfazer>,
  );
}

beforeEach(async () => {
  await db.estado.clear();
});

describe("revisar ao chegar", () => {
  it("as fases do exemplo: a marca só nas duas últimas", () => {
    expect(PERFIL.catalogo.fases.map((f) => f.revisarAoChegar === true)).toEqual([false, false, false, true, true]);
  });

  it("folha da fase com revisarAoChegar mostra o texto do perfil; fase sem a marca não mostra", () => {
    const { unmount } = folha(QUATRO);
    expect(screen.getByText(TEXTO)).toBeInTheDocument();
    unmount();

    folha(UM);
    expect(screen.queryByText(TEXTO)).toBeNull();
  });

  it("fora da saída da grande, a média ao chegar numa fase com revisarAoChegar diz '<fase> concluída' e traz o texto como subtexto", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, QUATRO.id, ctx));
    act(() => result.current.comemorarFase(QUATRO, CINCO));
    await waitFor(() => expect(result.current.mostrar).not.toBeNull());
    expect(result.current.mostrar).toMatchObject({ tipo: "fase", texto: `${QUATRO.nome} concluída` });
    expect(result.current.mostrar!.subtexto).toContain(`Começa ${CINCO.nome}`);
    expect(result.current.mostrar!.subtexto).toContain(TEXTO);

    // E a média mostra o subtexto na tela.
    render(<Comemoracao tipo="fase" texto={result.current.mostrar!.texto} subtexto={result.current.mostrar!.subtexto} onFim={() => {}} />);
    expect(screen.getByRole("status")).toHaveTextContent(TEXTO);
  });

  it("saindo da fase da grande pra uma fase com a marca: um aviso só, com o texto, sem 'concluída'", async () => {
    const TRES = PERFIL.catalogo.fases[2];
    expect(TRES.id).toBe(PERFIL.faseDaGrande);
    const { result } = renderHook(() => useConquistas(CATALOGO, TRES.id, ctx));
    act(() => result.current.comemorarFase(TRES, QUATRO));
    await waitFor(() => expect(result.current.mostrar).not.toBeNull());
    expect(result.current.mostrar).toEqual({ tipo: "fase", texto: `Começa ${QUATRO.nome}`, subtexto: TEXTO });

    // Uma vez só: visto, um novo avanço (voltou e avançou) não repete.
    act(() => result.current.visto());
    act(() => result.current.comemorarFase(TRES, QUATRO));
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.mostrar).toBeNull();
  });

  it("desfazer o avanço da fase da grande tira o aviso antes de ele aparecer", async () => {
    const TRES = PERFIL.catalogo.fases[2];
    const { result } = renderHook(() => useConquistas(CATALOGO, TRES.id, ctx));
    act(() => {
      result.current.comemorarFase(TRES, QUATRO);
      result.current.desfazerFase(TRES);
    });
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.mostrar).toBeNull();
  });

  it("chegar numa fase sem a marca não traz o texto", async () => {
    const { result } = renderHook(() => useConquistas(CATALOGO, UM.id, ctx));
    act(() => result.current.comemorarFase(UM, DOIS));
    await waitFor(() => expect(result.current.mostrar).not.toBeNull());
    expect(result.current.mostrar!.subtexto).toBe(`Começa ${DOIS.nome}`);
  });
});
