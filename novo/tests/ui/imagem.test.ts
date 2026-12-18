import { afterEach, describe, expect, it, vi } from "vitest";
import { comprimirImagem } from "@/ui/imagem";

afterEach(() => vi.restoreAllMocks());

/** Canvas de mentira: guarda o que foi desenhado e devolve um JPEG fixo. */
function canvasDeMentira(saida: Blob | null = new Blob(["jpeg"], { type: "image/jpeg" })) {
  const drawImage = vi.fn();
  const toBlob = vi.fn((cb: (b: Blob | null) => void, _tipo?: string, _qualidade?: number) => cb(saida));
  const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob };
  vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLElement);
  return { canvas, drawImage, toBlob };
}
const imagem = (width: number, height: number) => {
  const close = vi.fn();
  return { close, deps: { decodificar: () => Promise.resolve({ width, height, close } as unknown as ImageBitmap) } };
};

describe("comprimirImagem", () => {
  it("se o navegador não decodifica a imagem, guarda o original", async () => {
    const f = new Blob(["x"]);
    expect(await comprimirImagem(f, 1600, { decodificar: () => Promise.reject(new Error()) })).toBe(f);
  });
  it.each([
    ["deitada", 4000, 3000, 1600, 1200],
    ["em pé", 3000, 4000, 1200, 1600],
    ["menor que o limite não cresce", 800, 600, 800, 600],
  ])("%s: lado maior até o limite, na proporção, em JPEG 0,85", async (_nome, w, h, wEsperado, hEsperado) => {
    const { canvas, drawImage, toBlob } = canvasDeMentira();
    const { close, deps } = imagem(w, h);
    const r = await comprimirImagem(new Blob(["x"]), 1600, deps);
    expect([canvas.width, canvas.height]).toEqual([wEsperado, hEsperado]);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, wEsperado, hEsperado);
    expect(toBlob.mock.calls[0].slice(1)).toEqual(["image/jpeg", 0.85]);
    expect(r.type).toBe("image/jpeg");
    expect(close).toHaveBeenCalled();
  });
  it("se o canvas não devolve a imagem, guarda o original", async () => {
    canvasDeMentira(null);
    const f = new Blob(["x"]);
    expect(await comprimirImagem(f, 1600, imagem(4000, 3000).deps)).toBe(f);
  });
});
