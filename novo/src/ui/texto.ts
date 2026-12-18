// Chip é rótulo, não frase: sem ponto final.
export function semPontoFinal(texto: string): string {
  return texto.trim().replace(/\s*\.+$/, "");
}

/** Aviso honesto quando o banco do aparelho recusa uma gravação (o toque já voltou). */
export const AVISO_FALHA_AO_SALVAR = "Não deu pra salvar. Tenta de novo.";
