import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { db } from "@/dados/banco";
import { LADO_FOTO, pedirArmazenamentoPersistente, salvarFoto } from "@/medir/foto";
import { comprimirImagem } from "@/ui/imagem";

vi.mock("@/ui/imagem", () => ({ comprimirImagem: vi.fn(async (b: Blob) => b) }));

const comStorage = (valor: unknown) => Object.defineProperty(navigator, "storage", { value: valor, configurable: true });

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});
afterEach(() => comStorage(undefined));

it("salvar comprime com o lado das fotos do corpo, grava e pede armazenamento persistente", async () => {
  const persist = vi.fn(async () => true);
  comStorage({ persist });
  const f = new Blob(["x"]);
  await salvarFoto("2027-01-06", "lado", f);
  expect(LADO_FOTO).toBe(1600);
  expect(comprimirImagem).toHaveBeenCalledWith(f, 1600);
  expect(await db.fotos.toArray()).toMatchObject([{ data: "2027-01-06", vista: "lado" }]);
  expect(persist).toHaveBeenCalledTimes(1);
});
it("sem a API, ou com ela falhando, não quebra", async () => {
  comStorage(undefined);
  await expect(pedirArmazenamentoPersistente()).resolves.toBeUndefined();
  comStorage({ persist: () => Promise.reject(new Error("não")) });
  await expect(pedirArmazenamentoPersistente()).resolves.toBeUndefined();
});
it("já persistente, não pede de novo", async () => {
  const persist = vi.fn(async () => true);
  comStorage({ persisted: async () => true, persist });
  await pedirArmazenamentoPersistente();
  expect(persist).not.toHaveBeenCalled();
});
