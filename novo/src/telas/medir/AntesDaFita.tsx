import { PERFIL } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { Toque } from "../../ui/Toque";
import { BOTAO_ACAO, Etapa } from "./Etapa";

/** As regras que valem pra toda medida de fita, uma vez antes da primeira. */
export function AntesDaFita({ onComecar }: { onComecar: () => void }) {
  const { instrucao, figura } = PERFIL.medir.fita;
  return (
    <Etapa titulo="Antes da fita" figura={figura} tituloFigura="Como medir: regras da fita" instrucao={CATALOGO.instrucoes[instrucao]}>
      <Toque onPress={onComecar} className={BOTAO_ACAO}>
        Entendi, começar
      </Toque>
    </Etapa>
  );
}
