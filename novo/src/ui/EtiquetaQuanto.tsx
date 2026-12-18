import { semPontoFinal } from "./texto";

// O "quanto" do item: etiqueta no topo (não seção), tempo e quantidade juntos.
// É um `li` pra morar no `ul[aria-label="Resumo"]` ao lado do chip do atributo.
// Texto longo quebra linha: nunca corta com reticências.
export function EtiquetaQuanto({ texto }: { texto: string }) {
  return (
    <li className="whitespace-normal break-words rounded-2xl bg-card px-2.5 py-1 text-xs font-semibold leading-snug">
      {semPontoFinal(texto)}
    </li>
  );
}
