import { useEffect, useRef } from "react";
import { animarParticulas, confeteParado, type OpcoesParticulas } from "./particulas";

// Decoração das comemorações média e grande. Mora aqui (não em Comemoracao.tsx) pra a grande,
// que é carregada sob demanda, não importar de volta quem a importa.

/** Canvas de confete/ondas que cobre o pai; para e limpa ao desmontar. */
export function CanvasFesta(opcoes: OpcoesParticulas) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { modo, ondas } = opcoes;
  useEffect(() => {
    if (!ref.current) return;
    return animarParticulas(ref.current, { modo, ondas });
  }, [modo, ondas]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/** Composição parada do movimento reduzido: confete desenhado em volta do centro. */
export function ConfeteParado() {
  return (
    <svg data-testid="confete-parado" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      {confeteParado().map((p, i) => (
        <svg key={i} x={`${p.x}%`} y={`${p.y}%`} overflow="visible">
          <rect
            x={-p.w * 2.5}
            y={-p.h * 2.5}
            width={p.w * 5}
            height={p.h * 5}
            rx={1}
            fill={p.cor}
            transform={`rotate(${p.rot})`}
          />
        </svg>
      ))}
    </svg>
  );
}
