import { useEffect, useState } from "react";
import { hojeISO } from "./data";

/**
 * A data de hoje, relida ao voltar do fundo, no foco da janela e a cada 60 s. `ler` troca o relógio
 * (o dia de medir usa `hojeDeMedir`, que vira às 4h).
 */
export function useHoje(ler: () => string = hojeISO): string {
  const [hoje, setHoje] = useState(ler);
  useEffect(() => {
    const reler = () => setHoje(ler());
    const aoVisivel = () => {
      if (document.visibilityState === "visible") reler();
    };
    document.addEventListener("visibilitychange", aoVisivel);
    window.addEventListener("focus", reler);
    const t = setInterval(reler, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", aoVisivel);
      window.removeEventListener("focus", reler);
      clearInterval(t);
    };
  }, [ler]);
  return hoje;
}
