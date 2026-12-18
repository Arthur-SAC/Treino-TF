import { useId, type ReactNode } from "react";
import { CARD } from "../../ui/estilos";

/** Botão de segmentado: o escolhido em vermelho cheio, os outros no creme. */
export const segmento = (marcado: boolean) =>
  `rounded-xl px-2 text-center text-sm font-bold ${marcado ? "bg-acao text-card" : "bg-creme text-texto"}`;

/** Seção de `/ajustes`, com título visível que também a nomeia (`region`). */
export function Secao({ titulo, id, children }: { titulo: string; id?: string; children: ReactNode }) {
  const idTitulo = useId();
  return (
    <section id={id} aria-labelledby={idTitulo} className={`${CARD} scroll-mt-4 space-y-3 p-4`}>
      <h2 id={idTitulo} className="text-base font-bold">
        {titulo}
      </h2>
      {children}
    </section>
  );
}
