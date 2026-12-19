import { act, renderHook, waitFor } from "@testing-library/react";
import { liveQuery } from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/dados/banco";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";
import { adiar, situacaoDoDia } from "@/medir/situacao";
import { useSituacaoDoDia } from "@/medir/useSituacaoDoDia";
import { PERFIL } from "@perfil";

const relogio = vi.hoisted(() => ({ hoje: "2026-12-22" }));
vi.mock("@/rotina/data", async (original) => ({
  ...(await original<typeof import("@/rotina/data")>()),
  hojeISO: () => relogio.hoje,
  hojeDeMedir: () => relogio.hoje,
  passouDaManha: () => false, // manhã: a abertura oferece o adiar
}));

beforeEach(async () => {
  relogio.hoje = "2026-12-22";
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});
afterEach(() => vi.restoreAllMocks());

const voltarPraFrente = () =>
  act(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

describe("useSituacaoDoDia", () => {
  it("começa undefined (carregando) e depois resolve", async () => {
    const { result } = renderHook(() => useSituacaoDoDia());
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-23" } }));
  });
  it("ao voltar pro primeiro plano num dia novo, recalcula sem mostrar a situação de ontem", async () => {
    const { result } = renderHook(() => useSituacaoDoDia());
    await waitFor(() => expect(result.current?.status).toBe("livre"));
    relogio.hoje = "2026-12-23";
    voltarPraFrente();
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current?.status).toBe("pendente"));
  });
  it("gravar a medida atualiza sozinho", async () => {
    relogio.hoje = "2026-12-23";
    const { result } = renderHook(() => useSituacaoDoDia());
    await waitFor(() => expect(result.current?.status).toBe("pendente"));
    await act(async () => { await gravarMedicao(PERFIL.medidas.pesoCorporal, 76.5, "2026-12-23"); });
    await waitFor(() => expect(result.current?.status).toBe("livre"));
  });
  it("a leitura não perde a transação dentro de uma liveQuery (senão o erro viraria 'livre' e soltaria a trava)", async () => {
    const saidas: string[] = [];
    const subs = [1, 2, 3].map(() =>
      liveQuery(() => situacaoDoDia("2026-12-23")).subscribe({ next: (s) => saidas.push(s.status), error: (e: Error) => saidas.push(e.name) }),
    );
    await waitFor(() => expect(saidas).toHaveLength(3));
    subs.forEach((s) => s.unsubscribe());
    expect(saidas).toEqual(["pendente", "pendente", "pendente"]);
  });
  it("trocar a opção não devolve a situação da opção anterior", async () => {
    relogio.hoje = "2026-12-23";
    await adiar("2026-12-23", "2026-12-23");
    const { result, rerender } = renderHook(({ ignorar }) => useSituacaoDoDia({ ignorarAdiamento: ignorar }), { initialProps: { ignorar: false } });
    await waitFor(() => expect(result.current?.status).toBe("livre"));
    rerender({ ignorar: true });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current?.status).toBe("pendente"));
  });
  it("banco que falha: livre com `falhou` e o erro no console, em vez de derrubar a tela", async () => {
    relogio.hoje = "2026-12-23";
    const erro = new Error("banco quebrou");
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(db, "transaction").mockRejectedValue(erro);
    const { result } = renderHook(() => useSituacaoDoDia());
    await waitFor(() => expect(result.current).toMatchObject({ status: "livre", falhou: true }));
    expect(registro).toHaveBeenCalledWith(expect.any(String), erro);
  });
});
