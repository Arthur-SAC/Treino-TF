import type { Vista } from "../catalogo/tipos";
import { gravarFoto } from "../dados/fotos";
import { comprimirImagem } from "../ui/imagem";
import { pedirArmazenamentoPersistente } from "../dados/armazenamento";

export { pedirArmazenamentoPersistente };

/** Lado maior das fotos do corpo, em px. */
export const LADO_FOTO = 1600;

/** Encolhe e guarda a foto, só no aparelho. Rejeita se o banco recusar a gravação. */
export async function salvarFoto(data: string, vista: Vista, arquivo: Blob): Promise<void> {
  await gravarFoto(data, vista, await comprimirImagem(arquivo, LADO_FOTO));
  void pedirArmazenamentoPersistente();
}
