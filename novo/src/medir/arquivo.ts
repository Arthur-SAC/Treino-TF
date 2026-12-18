// Entrega um arquivo pra ela guardar, do jeito que ela escolheu: "share" abre a folha de compartilhar do celular
// (Drive, e-mail) quando o navegador aceita arquivo, senão baixa; "download" baixa direto com <a download>.
// O ramo nativo do APK (Capacitor) entra na E7: no WebView não há share e o <a download> de blob não salva.

export type ResultadoExportar = "compartilhado" | "baixado" | "cancelado";
export type ModoExportar = "share" | "download";

interface Deps {
  compartilhar?: (f: File) => Promise<void>;
  podeCompartilhar?: (f: File) => boolean;
}

/** Revogar logo depois do clique pode cortar um arquivo grande no meio do download. */
const REVOGAR_DEPOIS_MS = 60_000;

const podeCompartilharPadrao = (f: File) => typeof navigator.canShare === "function" && navigator.canShare({ files: [f] });
const compartilharPadrao = (f: File) => navigator.share({ files: [f] });

/**
 * `"cancelado"`: ela fechou a folha de compartilhar. Não conta como backup feito. Chame no toque dela (o share
 * pede ativação nova): gerar antes, entregar depois.
 */
export async function exportarArquivo(nome: string, blob: Blob, modo: ModoExportar, deps: Deps = {}): Promise<ResultadoExportar> {
  const { compartilhar = compartilharPadrao, podeCompartilhar = podeCompartilharPadrao } = deps;
  const arquivo = new File([blob], nome, { type: blob.type || "application/octet-stream" });
  if (modo === "share" && podeCompartilhar(arquivo)) {
    try {
      await compartilhar(arquivo);
      return "compartilhado";
    } catch (e) {
      if ((e as { name?: unknown } | null)?.name === "AbortError") return "cancelado";
      // NotAllowedError (o gesto expirou enquanto o arquivo era gerado) e outros: baixa.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOGAR_DEPOIS_MS);
  return "baixado";
}
