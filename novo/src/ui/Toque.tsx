import type { ReactNode } from "react";
import { motion } from "motion/react";
import { usaMovimentoReduzido } from "./movimento";

interface Props {
  onPress: () => void;
  className?: string;
  "aria-label"?: string;
  "aria-pressed"?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

// Botão nativo: responde a toque, clique e teclado do mesmo jeito.
// touch-manipulation tira o atraso de toque duplo do navegador.
export function Toque({ onPress, className, "aria-label": ariaLabel, "aria-pressed": ariaPressed, disabled, children }: Props) {
  const reduzido = usaMovimentoReduzido();
  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      disabled={disabled}
      onClick={() => onPress()}
      whileTap={reduzido || disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`min-h-toque min-w-toque touch-manipulation select-none text-left disabled:opacity-60 [-webkit-tap-highlight-color:transparent] ${className ?? ""}`}
    >
      {children}
    </motion.button>
  );
}
