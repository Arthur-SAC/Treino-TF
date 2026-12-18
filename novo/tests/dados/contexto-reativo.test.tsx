import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { db } from "@/dados/banco";
import { useContextoAvaliacao } from "@/dados/contexto";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});

it("salvar uma medida atualiza o contexto de avaliação sem recarregar", async () => {
  const { result } = renderHook(() => useContextoAvaliacao("2026-12-23"));
  await waitFor(() => expect(result.current?.medidas["volta-cintura"]).toBe(93));
  await act(async () => { await gravarMedicao("volta-cintura", 91, "2026-12-23"); });
  await waitFor(() => expect(result.current?.medidas["volta-cintura"]).toBe(91));
});
