import { useRef } from "react";
import { motion } from "motion/react";
import { usaMovimentoReduzido } from "./movimento";
import { tocarSom, type TipoSom } from "./som";

interface Props {
  feito: boolean;
  onChange: (feito: boolean) => void;
  rotulo: string;
  som?: TipoSom | null;
  // "botao": botão largo com texto (ex.: o "Marcar como feito" do item aberto). Mesma trava, som e vibração.
  aparencia?: "circulo" | "botao";
  textos?: { marcar: string; desmarcar: string };
}

// Toque duplo nervoso: mudança a menos disso da última aceita é ignorada (sem som, sem vibração).
const TRAVA_MS = 300;

function agoraMonotonico(): number {
  return typeof performance !== "undefined" ? performance.now() : 0;
}

function vibrar() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(15);
  } catch {
    // sem vibração, segue
  }
}

// O único controle que marca alguma coisa no app.
export function Check({ feito, onChange, rotulo, som = "check", aparencia = "circulo", textos }: Props) {
  const ultima = useRef(-Infinity);
  const reduzido = usaMovimentoReduzido();

  function tocar() {
    const agora = agoraMonotonico();
    if (agora - ultima.current < TRAVA_MS) return;
    ultima.current = agora;
    const novo = !feito;
    if (novo) {
      vibrar();
      if (som !== null) tocarSom(som);
    }
    onChange(novo);
  }

  if (aparencia === "botao") {
    const texto = feito ? (textos?.desmarcar ?? "Desfazer") : (textos?.marcar ?? "Marcar como feito");
    return (
      <button
        type="button"
        aria-pressed={feito}
        // Nome acessível fixo (diz a ação e o item); o estado vem do aria-pressed. Só o texto visível muda.
        aria-label={`${textos?.marcar ?? "Marcar como feito"}: ${rotulo}`}
        onClick={tocar}
        className={`min-h-toque w-full touch-manipulation select-none rounded-2xl px-4 py-3 text-center text-base font-bold shadow-lg [-webkit-tap-highlight-color:transparent] ${
          feito ? "border-2 border-concluido bg-card text-concluido" : "bg-acao text-card"
        }`}
      >
        {texto}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={feito}
      aria-label={rotulo}
      onClick={tocar}
      className="flex min-h-toque min-w-toque shrink-0 touch-manipulation select-none items-center justify-center [-webkit-tap-highlight-color:transparent]"
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={feito && !reduzido ? { scale: [1, 1.2, 1] } : { scale: 1 }}
        transition={{ duration: reduzido ? 0 : 0.2 }}
        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${
          feito ? "border-concluido bg-concluido text-card" : "border-texto-secundario bg-card text-transparent"
        } ${reduzido ? "transition-none" : "duration-200"}`}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </motion.span>
    </button>
  );
}
