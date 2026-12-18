import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { usaMovimentoReduzido } from "./movimento";

interface ContextoDesfazer {
  /** Sem `desfazer`, é só um aviso (ex.: erro ao salvar), sem botão. */
  avisar(texto: string, desfazer?: () => void): void;
}

interface Aviso {
  id: number;
  texto: string;
  desfazer?: () => void;
}

const DURACAO_MS = 5000;

// Posição do toast (acima da barra de abas) e de quem precisa ficar logo acima dele.
// Literais inteiros pro Tailwind enxergar. Toast = 44 px do botão + 2 × 0,25rem = 3,25rem;
// a comemoração curta fica 0,5rem acima dele: 5 + 3,25 + 0,5 = 8,75rem. Nunca cobre o "Desfazer".
export const POSICAO_TOAST = "bottom-[calc(env(safe-area-inset-bottom)+5rem)]";
export const POSICAO_ACIMA_DO_TOAST = "bottom-[calc(env(safe-area-inset-bottom)+8.75rem)]";
// Folga no fim do que rola, pra o último item nunca ficar embaixo do toast.
// Tela: a casca já reserva 6rem (barra de 4rem + respiro); 6 + 3,5 = 9,5rem ≥ topo do toast (8,25rem).
export const RESERVA_TOAST = "pb-14";
// Com uma folha aberta (ela cobre a barra de abas), o toast desce pro pé da tela (1rem) e a folha
// reserva 1 + 3,25 + 0,5 = 4,75rem no fim do que rola. A classe `folha-aberta` vai no body, posta pela <Folha>.
export const POSICAO_TOAST_COM_FOLHA = "[body.folha-aberta_&]:bottom-[calc(env(safe-area-inset-bottom)+1rem)]";
export const RESERVA_TOAST_FOLHA = "pb-[calc(env(safe-area-inset-bottom)+4.75rem)]";
// z-[65]: acima da folha (z-[60]), pra o "Desfazer" valer com a folha aberta; abaixo da grande (z-[70]).
const Contexto = createContext<ContextoDesfazer | null>(null);

export function ProvedorDesfazer({ children }: { children?: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const limparTimer = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  // Um aviso por vez: o novo troca o anterior e reinicia os 5 s.
  const avisar = useCallback((texto: string, desfazer?: () => void) => {
    limparTimer();
    const id = ++seq.current;
    setAviso({ id, texto, desfazer });
    timer.current = setTimeout(() => {
      timer.current = null;
      setAviso((a) => (a?.id === id ? null : a));
    }, DURACAO_MS);
  }, []);

  useEffect(() => limparTimer, []);

  const usado = useRef<number | null>(null);
  function desfazerAgora() {
    if (!aviso?.desfazer || usado.current === aviso.id) return; // toque duplo não desfaz duas vezes
    usado.current = aviso.id;
    limparTimer();
    setAviso(null);
    aviso.desfazer();
  }

  const valor = useMemo(() => ({ avisar }), [avisar]);
  const reduzido = usaMovimentoReduzido();

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 ${POSICAO_TOAST} ${POSICAO_TOAST_COM_FOLHA} z-[65] flex justify-center px-4`}
      >
        {aviso && (
          <motion.div
            key={aviso.id}
            initial={reduzido ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduzido ? 0 : 0.2 }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-texto py-1 pl-4 pr-1 text-card shadow-lg"
          >
            <span className="min-w-0 flex-1 break-words py-2 text-sm leading-snug">
              {aviso.texto}
            </span>
            {aviso.desfazer && (
              <button
                type="button"
                onClick={desfazerAgora}
                className="min-h-toque min-w-toque touch-manipulation select-none rounded-lg px-3 text-sm font-semibold text-creme underline underline-offset-4 [-webkit-tap-highlight-color:transparent]"
              >
                Desfazer
              </button>
            )}
          </motion.div>
        )}
      </div>
    </Contexto.Provider>
  );
}

export function useDesfazer(): ContextoDesfazer {
  const c = useContext(Contexto);
  if (!c)
    throw new Error("useDesfazer precisa estar dentro de <ProvedorDesfazer>");
  return c;
}
