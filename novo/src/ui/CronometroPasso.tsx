import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { agoraMs } from "../rotina/data";
import { avisoDoFim, formatarTempo, iniciarContagem, pausarContagem, restanteMs, retomarContagem, type Contagem } from "../rotina/contagem";
import { usaMovimentoReduzido } from "./movimento";
import { tocarSom } from "./som";

const TICK_MS = 250;
const VIBRACAO_FIM = [200, 100, 200];

const BOTAO =
  "inline-flex min-h-toque min-w-toque touch-manipulation select-none items-center justify-center rounded-xl font-semibold [-webkit-tap-highlight-color:transparent]";

function vibrar(padrao: number[]) {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    // sem vibração, segue
  }
}

// Cronômetro de um passo da instrução. Só conta: nunca marca nada, e vive só em memória
// (sair da tela zera). O instante vem só de agoraMs().
export function CronometroPasso({ segundos }: { segundos: number }) {
  const [contagem, setContagem] = useState<Contagem | null>(null);
  const [agora, setAgora] = useState(0);
  const atual = useRef<Contagem | null>(null);
  const avisou = useRef(false);
  const reduzido = usaMovimentoReduzido();

  const definir = (c: Contagem | null) => {
    atual.current = c;
    avisou.current = false;
    setContagem(c);
    setAgora(agoraMs());
  };

  const atualizar = useCallback(() => {
    const t = agoraMs();
    setAgora(t);
    const c = atual.current;
    if (!c || avisou.current) return;
    const aviso = avisoDoFim(c, t);
    if (aviso === null) return;
    // No fundo o aviso espera a volta (o som nem toca com a tela escondida).
    if (document.visibilityState === "hidden") return;
    avisou.current = true;
    if (aviso === "avisar") {
      vibrar(VIBRACAO_FIM);
      tocarSom("descanso-fim");
    }
  }, []);

  const correndo = contagem !== null && contagem.fimEm !== null;
  const restante = contagem ? restanteMs(contagem, agora) : segundos * 1000;
  const acabou = contagem !== null && restante === 0;

  useEffect(() => {
    if (!correndo || acabou) return;
    const id = setInterval(atualizar, TICK_MS);
    return () => clearInterval(id);
  }, [correndo, acabou, atualizar]);

  useEffect(() => {
    if (!correndo) return;
    document.addEventListener("visibilitychange", atualizar);
    return () => document.removeEventListener("visibilitychange", atualizar);
  }, [correndo, atualizar]);

  const total = formatarTempo(segundos * 1000);

  if (!contagem) {
    return (
      <button
        type="button"
        aria-label={`Iniciar cronômetro de ${total}`}
        onClick={() => definir(iniciarContagem(agoraMs(), segundos))}
        className={`${BOTAO} mt-1 gap-1 bg-concluido/10 px-3 text-sm tabular-nums text-concluido`}
      >
        ▶ {total}
      </button>
    );
  }

  const zerar = (
    <button type="button" aria-label="Zerar cronômetro" onClick={() => definir(null)} className={`${BOTAO} text-lg text-concluido`}>
      ↺
    </button>
  );

  if (acabou) {
    const pronto = <span className="px-3 text-sm font-bold text-card">Pronto</span>;
    return (
      <div className="mt-1 inline-flex items-center gap-1 rounded-xl bg-concluido pr-0.5">
        {reduzido ? (
          pronto
        ) : (
          <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }}>
            {pronto}
          </motion.span>
        )}
        <button type="button" aria-label="Zerar cronômetro" onClick={() => definir(null)} className={`${BOTAO} text-lg text-card`}>
          ↺
        </button>
      </div>
    );
  }

  return (
    <div className="mt-1 inline-flex items-center gap-1 rounded-xl bg-concluido/10 pl-3 pr-0.5">
      <span role="timer" aria-live="off" className="min-w-[3.5ch] text-sm font-bold tabular-nums text-concluido">
        {formatarTempo(restante)}
      </span>
      {correndo ? (
        <button
          type="button"
          aria-label="Pausar cronômetro"
          onClick={() => definir(pausarContagem(contagem, agoraMs()))}
          className={`${BOTAO} text-lg text-concluido`}
        >
          ⏸
        </button>
      ) : (
        <button
          type="button"
          aria-label="Retomar cronômetro"
          onClick={() => definir(retomarContagem(contagem, agoraMs()))}
          className={`${BOTAO} text-lg text-concluido`}
        >
          ▶
        </button>
      )}
      {zerar}
    </div>
  );
}
