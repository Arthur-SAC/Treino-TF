import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { db } from "../../src/dados/banco";
import { declarar, desdeclarar } from "../../src/dados/declaracoes";
import { gravarEstado, lerEstado, useEstado, useEstadoOuCarregando } from "../../src/dados/estado";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
});

describe("declarações", () => {
  it("declarar e desdeclarar", async () => {
    await declarar("c1", "2026-12-16");
    expect(await db.declaracoes.get("c1")).toEqual({ criterioId: "c1", em: "2026-12-16" });
    await declarar("c1", "2026-12-17");
    expect(await db.declaracoes.count()).toBe(1);
    await desdeclarar("c1");
    expect(await db.declaracoes.count()).toBe(0);
    await expect(desdeclarar("c1")).resolves.toBeUndefined();
  });
});

describe("estado", () => {
  it("lerEstado devolve o padrão sem registro e o valor depois de gravarEstado", async () => {
    expect(await lerEstado("faseAtual", "etapa-um")).toBe("etapa-um");
    await gravarEstado("faseAtual", "etapa-dois");
    expect(await lerEstado("faseAtual", "etapa-um")).toBe("etapa-dois");
  });

  it("useEstado devolve o padrão e reage à gravação", async () => {
    const { result } = renderHook(() => useEstado("faseAtual", "etapa-um"));
    expect(result.current).toBe("etapa-um");
    await act(async () => {
      await gravarEstado("faseAtual", "etapa-dois");
    });
    await waitFor(() => expect(result.current).toBe("etapa-dois"));
  });

  it("useEstadoOuCarregando é undefined enquanto carrega, depois o valor (ou o padrão sem registro)", async () => {
    await gravarEstado("faseAtual", "etapa-dois");
    const { result } = renderHook(() => useEstadoOuCarregando("faseAtual", "etapa-um"));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe("etapa-dois"));
    const sem = renderHook(() => useEstadoOuCarregando("faseDesde", "2026-12-16"));
    expect(sem.result.current).toBeUndefined();
    await waitFor(() => expect(sem.result.current).toBe("2026-12-16"));
  });
});
