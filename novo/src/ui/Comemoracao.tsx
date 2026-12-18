import { lazy, Suspense, useCallback, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { POSICAO_ACIMA_DO_TOAST } from "./Desfazer";
import { usaMovimentoReduzido } from "./movimento";
import { CanvasFesta, ConfeteParado } from "./Festa";
import { tocarSom } from "./som";

// A grande fica fora do JS inicial: só baixa quando ela chega lá.
const ComemoracaoGrande = lazy(() => import("./ComemoracaoGrande"));

export type TipoComemoracao = "periodo" | "nivel" | "fase" | "grande";

export interface PropsComemoracao {
  tipo: TipoComemoracao;
  texto: string;
  subtexto?: string;
  cor?: string; // faixa do nível (COR_ATRIBUTO do atributo)
  onFim: () => void;
}

const VIBRACAO: Record<TipoComemoracao, number[]> = {
  periodo: [10, 40, 10],
  nivel: [10, 40, 10],
  fase: [20, 60, 20, 60, 40],
  grande: [30, 60, 30, 60, 30, 120, 200], // festa
};

// A grande não some sozinha: só "Continuar", Escape ou voltar.
const DURACAO_MS: Record<TipoComemoracao, number | null> = { periodo: 1500, nivel: 2500, fase: 4000, grande: null };

// Entrada curta (≤ 300 ms) com um quiquezinho de jogo; nada disso com movimento reduzido.
const ENTRADA = {
  initial: { opacity: 0, scale: 0.85, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96 },
  transition: { duration: 0.26, ease: [0.34, 1.56, 0.64, 1] as const },
};

function vibrar(padrao: number[]) {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    // sem vibração, segue
  }
}

function Curta({ tipo, texto, subtexto, cor, fim }: Omit<PropsComemoracao, "onFim"> & { fim: () => void }) {
  const reduzido = usaMovimentoReduzido();
  const anima = reduzido ? {} : ENTRADA;

  if (tipo === "periodo") {
    // Nunca bloqueia: nada aqui recebe toque.
    const Caixa = reduzido ? "div" : motion.div;
    return (
      <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 ${POSICAO_ACIMA_DO_TOAST} z-[55] flex justify-center px-4`}>
        <Caixa {...anima} className="flex items-center gap-2 rounded-full bg-concluido py-2 pl-2 pr-4 text-sm font-semibold text-card shadow-lg">
          <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-card text-xs font-bold text-concluido">
            ✓
          </span>
          {texto}
        </Caixa>
      </div>
    );
  }

  const Botao = reduzido ? "button" : motion.button;
  return (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 ${POSICAO_ACIMA_DO_TOAST} z-[55] flex justify-center px-4`}>
      <Botao
        type="button"
        {...anima}
        onClick={fim}
        className="relative flex min-h-toque w-full max-w-xs touch-manipulation select-none flex-col justify-center rounded-2xl bg-card py-2.5 pl-6 pr-4 text-left shadow-lg [-webkit-tap-highlight-color:transparent] pointer-events-auto"
      >
        {/* Faixa na cor do atributo, por dentro do card (nunca borda lateral). */}
        <span
          aria-hidden="true"
          className={`absolute bottom-2.5 left-2.5 top-2.5 w-1.5 rounded-full ${cor ? "" : "bg-concluido"}`}
          style={cor ? { backgroundColor: cor } : undefined}
        />
        <span className="font-titulo text-lg font-bold leading-tight">{texto}</span>
        {subtexto && <span className="text-sm text-texto-secundario">{subtexto}</span>}
      </Botao>
    </div>
  );
}

function Fase({ texto, subtexto, fim }: { texto: string; subtexto?: string; fim: () => void }) {
  const reduzido = usaMovimentoReduzido();
  const Cartao = reduzido ? "button" : motion.button;
  const anima = reduzido
    ? {}
    : { initial: { opacity: 0, scale: 0.8 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, transition: ENTRADA.transition };
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center px-6">
      {reduzido ? <ConfeteParado /> : <CanvasFesta modo="rajada" ondas />}
      <Cartao
        type="button"
        {...anima}
        onClick={fim}
        className="relative min-h-toque w-full max-w-xs touch-manipulation select-none rounded-3xl bg-card px-6 py-6 text-center shadow-2xl [-webkit-tap-highlight-color:transparent] pointer-events-auto"
      >
        <span className="block font-titulo text-3xl leading-tight">{texto}</span>
        {subtexto && <span className="mt-1.5 block text-sm font-semibold text-concluido">{subtexto}</span>}
      </Cartao>
    </div>
  );
}

/**
 * Comemoração de jogo: curta (período, nível), média (fase) e grande (tela cheia, sob demanda).
 * Ao aparecer: vibra e toca o som do tipo, uma vez. Com movimento reduzido nada se mexe, mas
 * vibração e som continuam. Envolva em <AnimatePresence> no pai pra ter a saída animada.
 */
export function Comemoracao({ tipo, texto, subtexto, cor, onFim }: PropsComemoracao) {
  const chamou = useRef(false);
  const aoFim = useRef(onFim);
  aoFim.current = onFim;
  const fim = useCallback(() => {
    if (chamou.current) return;
    chamou.current = true;
    aoFim.current();
  }, []);

  const apareceu = useRef(false);
  useEffect(() => {
    if (apareceu.current) return; // StrictMode e rerender não repetem
    apareceu.current = true;
    vibrar(VIBRACAO[tipo]);
    tocarSom(tipo);
  }, [tipo]);

  useEffect(() => {
    const ms = DURACAO_MS[tipo];
    if (ms === null) return;
    const t = setTimeout(fim, ms);
    return () => clearTimeout(t);
  }, [tipo, fim]);

  if (tipo === "grande") {
    return (
      <Suspense fallback={null}>
        <ComemoracaoGrande texto={texto} subtexto={subtexto} onFim={fim} />
      </Suspense>
    );
  }
  if (tipo === "fase") return <Fase texto={texto} subtexto={subtexto} fim={fim} />;
  return <Curta tipo={tipo} texto={texto} subtexto={subtexto} cor={cor} fim={fim} />;
}
