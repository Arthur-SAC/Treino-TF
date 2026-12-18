import { useId, useLayoutEffect, useRef } from "react";
import { motion } from "motion/react";
import { CanvasFesta, ConfeteParado } from "./Festa";
import { prenderTab } from "./foco";
import { useCamadaPorCima, useFechaNoVoltar, useTravaRolagem } from "./Folha";
import { usaMovimentoReduzido } from "./movimento";

interface Props {
  texto: string;
  subtexto?: string;
  onFim: () => void;
}

const LETRA_MS = 0.28; // cada letra entra em ≤ 300 ms; a sequência é decorativa (exceção do contrato)
const PASSO_LETRA_S = 0.045;

function TituloLetraALetra({ texto }: { texto: string }) {
  let i = 0;
  const palavras = texto.split(" ");
  return (
    <>
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">
        {palavras.map((palavra, p) => (
          <span key={p}>
            {/* palavra inteira numa linha: a quebra só acontece entre palavras */}
            <span className="inline-block whitespace-nowrap">
              {Array.from(palavra).map((letra) => {
                const atraso = 0.15 + i++ * PASSO_LETRA_S;
                return (
                  <motion.span
                    key={atraso}
                    className="inline-block"
                    initial={{ opacity: 0, y: 28, rotate: -10, scale: 0.6 }}
                    animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                    transition={{ delay: atraso, duration: LETRA_MS, ease: [0.34, 1.56, 0.64, 1] }}
                  >
                    {letra}
                  </motion.span>
                );
              })}
            </span>
            {p < palavras.length - 1 && " "}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * Pra onde o foco volta ao fechar: quem estava com ele antes da grande, se ainda está na tela;
 * senão o título da folha aberta embaixo (o "Confirmar" que disparou a grande já sumiu).
 */
function alvoDaVolta(antes: HTMLElement | null, propria: HTMLElement | null): HTMLElement | null {
  if (antes && antes !== document.body && antes.isConnected) return antes;
  const embaixo = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')).filter((d) => d !== propria);
  const id = embaixo[embaixo.length - 1]?.getAttribute("aria-labelledby");
  return id ? document.getElementById(id) : null;
}

// Tela cheia, modal: só fecha em "Continuar", Escape ou voltar do Android.
export default function ComemoracaoGrande({ texto, subtexto, onFim }: Props) {
  const quemTinhaFoco = useRef<HTMLElement | null>(null);
  const fechar = useFechaNoVoltar(true, () => {
    alvoDaVolta(quemTinhaFoco.current, caixa.current)?.focus();
    onFim();
  });
  useTravaRolagem(true);
  useCamadaPorCima();
  const idTitulo = useId();
  const continuar = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const reduzido = usaMovimentoReduzido();
  const atrasoFinal = 0.15 + Array.from(texto.replace(/ /g, "")).length * PASSO_LETRA_S + LETRA_MS;

  // Foco no "Continuar" e Escape já no commit (antes de pintar): vale desde o primeiro quadro.
  // O Escape é pego na captura da janela e para ali: uma folha aberta embaixo não fecha junto.
  useLayoutEffect(() => {
    // O efeito duplo do StrictMode roda com o foco já no "Continuar": esse não conta.
    const ativo = document.activeElement;
    if (ativo instanceof HTMLElement && !caixa.current?.contains(ativo)) quemTinhaFoco.current = ativo;
    continuar.current?.focus();
    // Tab também é dela: nada atrás (nem uma folha aberta embaixo) recebe foco.
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.stopPropagation();
        prenderTab(e, caixa.current);
        return;
      }
      if (e.key !== "Escape") return;
      e.stopPropagation();
      fechar();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [fechar]);

  const aparece = (atraso: number) =>
    reduzido ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: atraso, duration: 0.3 } };
  const Sub = reduzido ? "p" : motion.p;
  const Botao = reduzido ? "button" : motion.button;

  return (
    <div
      ref={caixa}
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-creme px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-center"
    >
      {reduzido ? <ConfeteParado /> : <CanvasFesta modo="continuo" ondas />}
      <h2 id={idTitulo} className="relative font-titulo text-5xl font-bold leading-tight text-acao">
        {reduzido ? texto : <TituloLetraALetra texto={texto} />}
      </h2>
      {subtexto && (
        <Sub {...aparece(atrasoFinal)} className="relative mt-3 max-w-xs text-base text-texto-secundario">
          {subtexto}
        </Sub>
      )}
      <Botao
        ref={continuar}
        type="button"
        {...aparece(atrasoFinal + 0.15)}
        onClick={fechar}
        className="relative mt-8 min-h-toque min-w-[12rem] touch-manipulation select-none rounded-full bg-acao px-8 text-base font-semibold text-card shadow-lg [-webkit-tap-highlight-color:transparent]"
      >
        Continuar
      </Botao>
    </div>
  );
}
