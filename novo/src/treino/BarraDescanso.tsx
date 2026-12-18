import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { agoraMs } from "../rotina/data";
import { avisoDoFim, formatarTempo, restanteMs } from "../rotina/contagem";
import { POSICAO_TOAST, RESERVA_TOAST } from "../ui/Desfazer";
import { usaMovimentoReduzido } from "../ui/movimento";
import { tocarSom } from "../ui/som";
import type { Descanso } from "./descanso";

const TICK_MS = 250;
const VIBRACAO_FIM = [200, 100, 200];

// Posição: no mesmo lugar do toast (logo acima da barra de abas, nunca em cima dela). O toast
// "Trocado por…"/"Desfazer" fica por cima (z-[65]) e a cobre pelos 5 s dele.
export const POSICAO_DESCANSO = POSICAO_TOAST;
// Folga no fim do que rola na sessão: a mesma do toast. A barra ocupa o lugar dele (mesma posição,
// mesma altura: 44 px + 2 × 0,25rem = 3,25rem) e o toast a cobre quando aparece, então o que fica
// livre acima de um serve pro outro: casca 6rem + 3,5rem = 9,5rem ≥ topo da barra (5 + 3,25 = 8,25rem).
export const RESERVA_DESCANSO = RESERVA_TOAST;

const BOTAO =
  "inline-flex min-h-toque min-w-toque touch-manipulation select-none items-center justify-center rounded-lg font-semibold text-card [-webkit-tap-highlight-color:transparent]";

function vibrar(padrao: number[]) {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    // sem vibração, segue
  }
}

interface Props {
  descanso: Descanso | null;
  onPausar(): void;
  onRetomar(): void;
  onPular(): void;
  /** Uma vez por descanso, no fim: com vibração e som se ainda está em cima da hora, sem nada se voltou do fundo tarde. */
  onAcabou(): void;
}

// Barra do descanso entre séries, fixa no rodapé da sessão. Conta pelo horário de fim (nunca por
// ticks): recalcula a cada 250 ms e ao voltar do fundo. O instante vem só de agoraMs().
export function BarraDescanso({ descanso, onPausar, onRetomar, onPular, onAcabou }: Props) {
  const [agora, setAgora] = useState(() => agoraMs());
  const atual = useRef(descanso);
  const aoAcabar = useRef(onAcabou);
  const avisado = useRef<string | null>(null); // o fim já avisado (origem + horário de fim)
  const reduzido = usaMovimentoReduzido();

  useLayoutEffect(() => {
    aoAcabar.current = onAcabou;
  });

  const atualizar = useCallback(() => {
    const t = agoraMs();
    setAgora(t);
    const d = atual.current;
    if (!d) return;
    const aviso = avisoDoFim(d, t);
    if (aviso === null) return;
    // No fundo o aviso espera a volta (com a tela apagada o Web Audio pode estar suspenso).
    if (document.visibilityState === "hidden") return;
    const chave = `${d.origem.prescricao}|${d.origem.ordem}|${d.fimEm}`;
    if (avisado.current === chave) return;
    avisado.current = chave;
    if (aviso === "avisar") {
      vibrar(VIBRACAO_FIM);
      tocarSom("descanso-fim");
    }
    aoAcabar.current();
  }, []);

  // Descanso novo, pausado ou retomado: o número já sai certo, sem esperar o próximo tick.
  useLayoutEffect(() => {
    atual.current = descanso;
    atualizar();
  }, [descanso, atualizar]);

  const correndo = descanso !== null && descanso.fimEm !== null;
  const restante = descanso ? restanteMs(descanso, agora) : 0;
  const acabou = descanso !== null && restante === 0;

  useEffect(() => {
    if (!correndo || acabou) return;
    const id = setInterval(atualizar, TICK_MS);
    return () => clearInterval(id);
  }, [correndo, acabou, atualizar]);

  const existe = descanso !== null;
  useEffect(() => {
    if (!existe) return;
    document.addEventListener("visibilitychange", atualizar);
    return () => document.removeEventListener("visibilitychange", atualizar);
  }, [existe, atualizar]);

  // ⏸ nos ≤ 250 ms entre o fim real e o tick: a contagem não pausa (pausarContagem) e o aviso sai já.
  const pausar = () => {
    onPausar();
    atualizar();
  };

  if (!descanso) return null;

  const feito = descanso.totalMs > 0 ? Math.min(1, 1 - restante / descanso.totalMs) : 1;

  return (
    <div className={`pointer-events-none fixed inset-x-0 ${POSICAO_DESCANSO} z-[45] flex justify-center px-4`}>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto relative flex w-full max-w-md items-center gap-1 overflow-hidden rounded-xl bg-concluido py-1 pl-4 pr-1 text-card shadow-lg"
      >
        {acabou ? (
          <span className="min-w-0 flex-1 py-2 text-sm font-bold">Descanso acabou</span>
        ) : (
          <span className="min-w-0 flex-1 py-2 text-sm font-semibold">
            Descanso{" "}
            <span role="timer" aria-live="off" className="inline-block min-w-[3.5ch] font-bold tabular-nums">
              {formatarTempo(restante)}
            </span>
          </span>
        )}
        {!acabou &&
          (correndo ? (
            <button type="button" aria-label="Pausar descanso" onClick={pausar} className={`${BOTAO} text-lg`}>
              ⏸
            </button>
          ) : (
            <button type="button" aria-label="Retomar descanso" onClick={onRetomar} className={`${BOTAO} text-lg`}>
              ▶
            </button>
          ))}
        <button type="button" aria-label={acabou ? "Fechar descanso" : "Pular descanso"} onClick={onPular} className={`${BOTAO} px-3 text-sm`}>
          {acabou ? "Fechar" : "Pular"}
        </button>
        <div
          role="progressbar"
          aria-label="Descanso feito"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(feito * 100)}
          className={`absolute inset-x-0 bottom-0 h-1 origin-left bg-card/40 ${reduzido ? "" : "transition-[width] duration-200 ease-linear"}`}
          style={{ width: `${feito * 100}%` }}
        />
      </div>
    </div>
  );
}
