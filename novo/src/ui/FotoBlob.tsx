import { useEffect, useRef, useState } from "react";

interface Props {
  blob: Blob;
  alt: string;
  className?: string;
  /** Identidade estável da foto (o id no banco): o mesmo id com Blob novo não recria a URL. */
  chave?: string | number;
  /** Opcionais (E5, mural): "lazy"/"async" pra muitas imagens não travarem a rolagem. Sem eles, o padrão do navegador. */
  loading?: "lazy" | "eager";
  decoding?: "async" | "sync" | "auto";
}

/** Mostra um Blob guardado no aparelho: cria a URL ao montar e a revoga ao trocar ou desmontar. */
export function FotoBlob({ blob, alt, className, chave, loading, decoding }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const atual = useRef(blob);
  atual.current = blob;
  useEffect(() => {
    const nova = URL.createObjectURL(atual.current);
    setUrl(nova);
    return () => URL.revokeObjectURL(nova);
  }, [chave ?? blob]);
  return url === null ? null : <img src={url} alt={alt} className={className} loading={loading} decoding={decoding} />;
}
