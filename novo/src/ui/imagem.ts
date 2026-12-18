// Encolher imagem antes de guardar no aparelho. Dono único: fotos do corpo e mural usam este.

const QUALIDADE_JPEG = 0.85;

interface Deps { decodificar?: (b: Blob) => Promise<ImageBitmap> }

/**
 * JPEG com o lado maior até `ladoMax`, na proporção (nunca aumenta). Se o navegador não decodifica ou
 * não desenha a imagem, devolve o original: melhor guardar grande do que perder a foto.
 */
export async function comprimirImagem(arquivo: Blob, ladoMax: number, deps: Deps = {}): Promise<Blob> {
  const decodificar = deps.decodificar ?? ((b: Blob) => createImageBitmap(b));
  let imagem: ImageBitmap | undefined;
  try {
    imagem = await decodificar(arquivo);
    const escala = Math.min(1, ladoMax / Math.max(imagem.width, imagem.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imagem.width * escala);
    canvas.height = Math.round(imagem.height * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) return arquivo;
    ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", QUALIDADE_JPEG));
    return jpeg ?? arquivo;
  } catch {
    return arquivo;
  } finally {
    imagem?.close();
  }
}
