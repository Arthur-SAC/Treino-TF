import { useEffect, useRef, useState } from "react";
import type { Criterio } from "../../catalogo/tipos";
import { declarar, desdeclarar } from "../../dados/declaracoes";
import { progressoCriterio, type ContextoAvaliacao } from "../../rotina/niveis";
import { BarraProgresso } from "../../ui/BarraProgresso";
import { useDesfazer } from "../../ui/Desfazer";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";

interface Props {
  criterio: Criterio;
  ctx: ContextoAvaliacao;
  hoje: string;
  cor?: string; // cor do atributo na barra (COR_ATRIBUTO); sem ela, a cor de ação
}

// Mesma janela do <Check>: um toque duplo nervoso no "Confirmar" não cai no "Desfazer" que nasce ali.
const TRAVA_MS = 300;
const agoraMonotonico = () => (typeof performance !== "undefined" ? performance.now() : 0);

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const BOTAO = "min-h-toque touch-manipulation select-none rounded-full px-4 text-sm font-semibold [-webkit-tap-highlight-color:transparent]";

/**
 * Um critério de nível ou de saída de fase.
 * Calculado: barra e "calculado pelo app", sem botão (quem decide é a conta).
 * Declarado: "Já cumpri" só abre a confirmação; "Confirmar" grava e oferece desfazer no toast;
 * já cumprido mostra a data e um "Desfazer" que desdeclara direto (o toast devolve com a data original).
 */
export function LinhaCriterio({ criterio, ctx, hoje, cor }: Props) {
  const { avisar } = useDesfazer();
  const [confirmando, setConfirmando] = useState(false);
  // O toque aparece na hora; sai da frente quando o banco confirma (ou quando falha).
  const [otimista, setOtimista] = useState<{ em: string } | null | "desfeito">(null);
  const pergunta = useRef<HTMLParagraphElement>(null);
  const jaCumpri = useRef<HTMLButtonElement>(null);
  const voltarFoco = useRef(false);
  const confirmouEm = useRef(-Infinity);

  const doBanco = ctx.declaracoes[criterio.id];
  useEffect(() => setOtimista(null), [doBanco]);

  useEffect(() => {
    if (confirmando) pergunta.current?.focus();
    else if (voltarFoco.current) {
      voltarFoco.current = false;
      jaCumpri.current?.focus();
    }
  }, [confirmando]);

  if (criterio.tipo === "calculado") {
    return (
      <li className="py-2.5">
        <p className="text-sm">{criterio.descricao}</p>
        <div className="mt-1.5">
          <BarraProgresso valor={progressoCriterio(criterio, ctx)} cor={cor} rotulo={criterio.descricao} />
        </div>
        <p className="mt-1 text-xs text-texto-secundario">calculado pelo app</p>
      </li>
    );
  }

  const em = otimista === "desfeito" ? undefined : (otimista?.em ?? doBanco);
  const id = criterio.id;

  function confirmar() {
    confirmouEm.current = agoraMonotonico();
    setConfirmando(false);
    setOtimista({ em: hoje });
    declarar(id, hoje).then(
      () => avisar("Declarado", () => void desdeclarar(id).catch(() => avisar(AVISO_FALHA_AO_SALVAR))),
      () => {
        setOtimista(null);
        avisar(AVISO_FALHA_AO_SALVAR);
      },
    );
  }

  function desfazer(emOriginal: string) {
    if (agoraMonotonico() - confirmouEm.current < TRAVA_MS) return;
    setOtimista("desfeito");
    desdeclarar(id).then(
      // Um toque só apaga uma declaração de dias atrás: o toast devolve ela com a data original.
      () => avisar("Declaração desfeita", () => void declarar(id, emOriginal).catch(() => avisar(AVISO_FALHA_AO_SALVAR))),
      () => {
        setOtimista(null);
        avisar(AVISO_FALHA_AO_SALVAR);
      },
    );
  }

  if (em) {
    return (
      <li className="flex items-center gap-3 py-2">
        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-concluido text-sm font-bold text-card">
          ✓
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm">{criterio.descricao}</span>
          <span className="block whitespace-nowrap text-xs text-concluido">declarado em {ddmm(em)}</span>
        </span>
        <button type="button" aria-label={`Desfazer declaração: ${criterio.descricao}`} onClick={() => desfazer(em)} className={`${BOTAO} -mr-2 shrink-0 px-3 text-texto-secundario underline underline-offset-4`}>
          Desfazer
        </button>
      </li>
    );
  }

  if (confirmando) {
    // A pergunta ocupa o lugar do "Já cumpri" e os botões ficam embaixo: um toque duplo nervoso
    // cai no texto, nunca no "Confirmar".
    return (
      <li className="py-2.5">
        <p ref={pergunta} tabIndex={-1} className="text-sm font-semibold outline-none">
          Confirmar que já cumpriu: {criterio.descricao}?
        </p>
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              voltarFoco.current = true;
              setConfirmando(false);
            }}
            className={`${BOTAO} text-texto-secundario`}
          >
            Cancelar
          </button>
          <button type="button" onClick={confirmar} className={`${BOTAO} bg-acao text-card`}>
            Confirmar
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 py-2">
      <span className="min-w-0 flex-1 text-sm">{criterio.descricao}</span>
      <button
        ref={jaCumpri}
        type="button"
        aria-label={`Já cumpri: ${criterio.descricao}`}
        onClick={() => setConfirmando(true)}
        className={`${BOTAO} shrink-0 border-2 border-acao text-acao`}
      >
        Já cumpri
      </button>
    </li>
  );
}
