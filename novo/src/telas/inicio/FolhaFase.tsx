import { useEffect, useRef, useState } from "react";
import type { Fase } from "../../catalogo/tipos";
import { progressoFase, type ContextoAvaliacao } from "../../rotina/niveis";
import { BarraProgresso } from "../../ui/BarraProgresso";
import { SOMBRA_CARD } from "../../ui/estilos";
import { LinhaCriterio } from "./LinhaCriterio";
import { PERFIL } from "@perfil";

interface Props {
  fase: Fase;
  seguinte: Fase | null;
  anterior: Fase | null; // null na primeira fase
  ctx: ContextoAvaliacao | undefined;
  hoje: string;
  onAvancar: (proxima: Fase) => void; // só depois do "Confirmar"
  onVoltar: (anterior: Fase) => void; // só depois do "Confirmar"
}

const BOTAO = "min-h-toque touch-manipulation select-none rounded-full px-4 text-sm font-semibold [-webkit-tap-highlight-color:transparent]";

/** Pergunta + Cancelar/Confirmar no lugar do botão: um toque duplo cai no texto, não no "Confirmar". */
function Confirmacao({ texto, onCancelar, onConfirmar }: { texto: string; onCancelar: () => void; onConfirmar: () => void }) {
  const pergunta = useRef<HTMLParagraphElement>(null);
  useEffect(() => pergunta.current?.focus(), []);
  return (
    <div className={`mt-4 rounded-2xl bg-card p-3 ${SOMBRA_CARD}`}>
      <p ref={pergunta} tabIndex={-1} className="min-h-toque text-sm font-semibold outline-none">
        {texto}
      </p>
      <div className="mt-1 flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className={`${BOTAO} text-texto-secundario`}>
          Cancelar
        </button>
        <button type="button" onClick={onConfirmar} className={`${BOTAO} bg-acao text-card`}>
          Confirmar
        </button>
      </div>
    </div>
  );
}

/**
 * Conteúdo da folha da fase: critérios de saída; com todos cumpridos, o avanço; fora da primeira
 * fase, o caminho de volta. Os dois só mudam a fase depois do "Confirmar".
 */
export function FolhaFase({ fase, seguinte, anterior, ctx, hoje, onAvancar, onVoltar }: Props) {
  const [confirmando, setConfirmando] = useState<"avancar" | "voltar" | null>(null);

  if (!ctx) return <p className="py-4 text-sm text-texto-secundario">Carregando…</p>;
  const pronta = seguinte !== null && fase.criteriosSaida.length > 0 && progressoFase(fase, ctx) === 1;

  return (
    <div className="pb-2">
      <p className="text-sm text-texto-secundario">{fase.descricao}</p>
      {/* G20: fase marcada como estimativa: o aviso do perfil, sempre que a folha abre. */}
      {fase.revisarAoChegar && PERFIL.textos.revisarAoChegar && (
        <p className="mt-3 rounded-2xl bg-card px-3 py-2 text-sm font-semibold">{PERFIL.textos.revisarAoChegar}</p>
      )}
      {fase.criteriosSaida.length === 0 ? (
        <p className="mt-3 text-sm">Sem critério de saída: aqui é manter.</p>
      ) : (
        <>
          <div className="mt-3">
            <BarraProgresso valor={progressoFase(fase, ctx)} rotulo={`Progresso da ${fase.nome}`} />
          </div>
          <h3 className="mt-4 text-xs font-bold uppercase tracking-widest text-texto-secundario">Pra sair desta fase</h3>
          <ul className="divide-y divide-divisoria">
            {fase.criteriosSaida.map((c) => (
              <LinhaCriterio key={c.id} criterio={c} ctx={ctx} hoje={hoje} />
            ))}
          </ul>
        </>
      )}

      {pronta &&
        seguinte &&
        (confirmando === "avancar" ? (
          <Confirmacao
            texto={`Avançar pra ${seguinte.nome}? Os atributos e itens mudam.`}
            onCancelar={() => setConfirmando(null)}
            onConfirmar={() => {
              setConfirmando(null);
              onAvancar(seguinte);
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setConfirmando("avancar")}
            className={`${BOTAO} mt-4 w-full bg-acao py-3 text-base text-card shadow-lg`}
          >
            Avançar pra {seguinte.nome}
          </button>
        ))}

      {anterior &&
        (confirmando === "voltar" ? (
          <Confirmacao
            texto={`Voltar pra ${anterior.nome}? Os atributos e itens mudam.`}
            onCancelar={() => setConfirmando(null)}
            onConfirmar={() => {
              setConfirmando(null);
              onVoltar(anterior);
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setConfirmando("voltar")}
            className={`${BOTAO} mt-3 w-full text-texto-secundario underline underline-offset-4`}
          >
            Voltar pra {anterior.nome}
          </button>
        ))}
    </div>
  );
}
