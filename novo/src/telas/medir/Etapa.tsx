import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PERFIL } from "@perfil";
import type { Instrucao } from "../../catalogo/tipos";
import { Desenho } from "../../ui/Desenho";
import { EtiquetaQuanto } from "../../ui/EtiquetaQuanto";
import { PRESSIONA } from "../../ui/estilos";
import { InstrucaoCompleta } from "../../ui/InstrucaoCompleta";
import { Toque } from "../../ui/Toque";

const BOTAO = "w-full rounded-2xl px-4 py-3 text-center text-base font-bold";
// Desabilitado vira neutro: o vermelho a 60% sobre o creme lia como rosa.
export const BOTAO_ACAO = `${BOTAO} bg-acao text-card disabled:bg-trilho disabled:text-texto-secundario`;
export const BOTAO_SOBRE_ACAO = `${BOTAO} bg-card text-acao`;
export const BOTAO_NEUTRO = `${BOTAO} bg-creme text-texto`;

/** Título que recebe o foco ao abrir: etapa nova começa no topo, e o leitor de tela diz onde ela está. */
export function TituloDaEtapa({ children, rotulo }: { children: ReactNode; rotulo?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} aria-label={rotulo} className="font-titulo text-3xl leading-tight outline-none">
      {children}
    </h1>
  );
}

interface Props {
  titulo: string;
  /** "2 de 11" */
  contador?: string;
  figura: string;
  tituloFigura: string;
  instrucao: Instrucao;
  /**
   * O campo vem primeiro, e o desenho e o como ficam recolhidos atrás deste rótulo ("Como pesar"). É o peso:
   * ela faz toda semana, e o campo precisa aparecer acima da dobra.
   */
  campoPrimeiro?: string;
  children: ReactNode;
}

/** A forma comum das etapas: nome, quanto, desenho, como fazer e, embaixo, o que ela preenche. */
export function Etapa({ titulo, contador, figura, tituloFigura, instrucao, campoPrimeiro, children }: Props) {
  const como = (
    <>
      <Desenho svg={figura} titulo={tituloFigura} />
      <InstrucaoCompleta instrucao={instrucao} recolhivel />
    </>
  );
  return (
    <article className="space-y-3">
      <header className="space-y-2">
        {/* O contador visível fica em cima; pro leitor de tela ele vai dentro do título, que recebe o foco. */}
        {contador && (
          <p aria-hidden="true" className="text-sm font-semibold text-texto-secundario">
            {contador}
          </p>
        )}
        <TituloDaEtapa rotulo={contador && `${titulo}, ${contador}`}>{titulo}</TituloDaEtapa>
        <ul className="flex flex-wrap gap-1.5" aria-label="Resumo">
          <EtiquetaQuanto texto={instrucao.quanto} />
        </ul>
      </header>
      {campoPrimeiro === undefined ? (
        <>
          {como}
          {children}
        </>
      ) : (
        <>
          {children}
          <Recolhido rotulo={campoPrimeiro}>{como}</Recolhido>
        </>
      )}
    </article>
  );
}

/** Um botão que abre e fecha o que vem embaixo (aberto, o conteúdo entra logo abaixo dele). */
function Recolhido({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto(!aberto)}
        className={`${PRESSIONA} flex w-full items-center justify-between rounded-2xl bg-card px-4 text-left font-semibold ${PERFIL.marca.classes.rotulo}`}
      >
        {rotulo}
        <span aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${aberto ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div id={id} hidden={!aberto} className="space-y-3">
        {aberto && children}
      </div>
    </div>
  );
}

interface PropsConfirmacao {
  texto: string;
  pergunta: string;
  confirmar: string;
  onConfirmar: () => void;
  /** Em cima do vermelho de ação: texto e contorno claros. */
  sobreAcao?: boolean;
}

/** Saída de lado ("não deu"): um link que pede confirmação no próprio lugar. */
export function ComConfirmacao({ texto, pergunta, confirmar, onConfirmar, sobreAcao = false }: PropsConfirmacao) {
  const [perguntando, setPerguntando] = useState(false);
  if (!perguntando) {
    return (
      <Toque
        onPress={() => setPerguntando(true)}
        className={`w-full rounded-2xl px-4 text-center text-sm font-semibold underline underline-offset-4 ${sobreAcao ? "" : "text-texto-secundario"}`}
      >
        {texto}
      </Toque>
    );
  }
  return (
    <div role="group" aria-label={texto} className={`space-y-2 rounded-2xl p-4 ${sobreAcao ? "border-2 border-card" : "bg-card"}`}>
      <p role="alert">{pergunta}</p>
      <Toque onPress={onConfirmar} className={sobreAcao ? BOTAO_SOBRE_ACAO : BOTAO_ACAO}>
        {confirmar}
      </Toque>
      <Toque onPress={() => setPerguntando(false)} className={sobreAcao ? `${BOTAO} text-card underline underline-offset-4` : BOTAO_NEUTRO}>
        Cancelar
      </Toque>
    </div>
  );
}
