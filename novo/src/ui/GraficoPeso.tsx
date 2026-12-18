import { motion } from "motion/react";
import type { Medicao } from "../dados/medicoes";
import { geometriaGrafico } from "../medir/grafico";
import { formatar } from "../medir/valor";
import { diaMes } from "../rotina/data";
import { usaMovimentoReduzido } from "./movimento";
import { TEMA } from "./tema";

// Medidas do viewBox: o SVG escala com a largura do card (320 px de tela cabe sem cortar).
const LARGURA = 320;
const ALTURA = 120;

interface Props {
  /** Nome da medida no catálogo: abre o resumo em texto. */
  nome: string;
  unidade: "kg" | "cm";
  pesos: readonly Medicao[];
  partida: { data: string; valor: number };
  meta: number | null;
  perdaKgSemana: readonly [number, number];
}

/** "Massa de 77 kg em 02/03 a 76,3 kg em 09/03. Meta da fase: 75 kg." Sem meta, nada de meta. */
export function resumoDoGrafico(
  nome: string,
  pontos: readonly { data: string; valor: number }[],
  meta: number | null,
  unidade: "kg" | "cm",
): string {
  const primeiro = pontos[0];
  const ultimo = pontos.at(-1)!;
  const em = (p: { data: string; valor: number }) => `${formatar(p.valor, unidade)} em ${diaMes(p.data)}`;
  const trecho = pontos.length > 1 ? `${nome} de ${em(primeiro)} a ${em(ultimo)}.` : `${nome}: ${em(primeiro)}.`;
  return meta !== null ? `${trecho} Meta da fase: ${formatar(meta, unidade)}.` : trecho;
}

/** Linha do peso semanal, meta tracejada e faixa do ritmo esperado. Entra em 300 ms; com movimento reduzido, pronta. */
export function GraficoPeso({ nome, unidade, pesos, partida, meta, perdaKgSemana }: Props) {
  const g = geometriaGrafico({ pesos, partida, meta, perdaKgSemana, largura: LARGURA, altura: ALTURA });
  const reduzido = usaMovimentoReduzido();
  const { acao, concluido } = TEMA.cores;
  const traco = { fill: "none", stroke: acao, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg
      role="img"
      aria-label={resumoDoGrafico(nome, g.pontos, meta, unidade)}
      viewBox={`0 0 ${LARGURA} ${ALTURA}`}
      className="block h-auto w-full"
    >
      {g.faixa && <path d={g.faixa} fill={concluido} fillOpacity={0.12} stroke="none" />}
      {g.metaY !== null && (
        <line x1={0} x2={LARGURA} y1={g.metaY} y2={g.metaY} stroke={concluido} strokeWidth={1.5} strokeDasharray="4 4" />
      )}
      {g.pontos.length > 1 &&
        (reduzido ? (
          <path d={g.linha} {...traco} />
        ) : (
          <motion.path
            d={g.linha}
            {...traco}
            // Com comprimento zero, a ponta redonda vira um pontinho: a linha nasce invisível e aparece já crescendo.
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut", opacity: { duration: 0.08 } }}
          />
        ))}
      {g.pontos.map((p) => (
        <circle key={p.data} cx={p.x} cy={p.y} r={3.5} fill={acao} />
      ))}
    </svg>
  );
}
