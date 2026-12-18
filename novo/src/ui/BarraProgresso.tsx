import { motion } from "motion/react";
import { usaMovimentoReduzido } from "./movimento";

interface Props {
  valor: number; // 0..1 (fora disso, limita)
  cor?: string; // cor de atributo (COR_ATRIBUTO); sem ela, a cor de ação
  rotulo: string;
}

function limitar(v: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

// Enche animada (300 ms) e, com movimento reduzido, já nasce no lugar.
export function BarraProgresso({ valor, cor, rotulo }: Props) {
  const v = limitar(valor);
  // floor com folga de arredondamento: 0,29 vira 29 (não 28) e 0,999 não vira 100.
  const pct = Math.min(100, Math.floor(v * 100 + 1e-9));
  const largura = `${v * 100}%`;
  const reduzido = usaMovimentoReduzido();
  const classeCheio = `h-full rounded-full ${cor ? "" : "bg-acao"}`;
  const estilo = cor ? { backgroundColor: cor } : undefined;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={rotulo}
      className="h-2 w-full overflow-hidden rounded-full bg-trilho"
    >
      {reduzido ? (
        <div className={classeCheio} style={{ ...estilo, width: largura }} />
      ) : (
        <motion.div
          className={classeCheio}
          style={estilo}
          initial={{ width: "0%" }}
          animate={{ width: largura }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      )}
    </div>
  );
}
