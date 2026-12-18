import { useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { fotosDesde, VISTAS } from "../../dados/fotos";
import { despularFotos, pularFotos } from "../../medir/situacao";
import { useDesfazer } from "../../ui/Desfazer";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";
import { CartoesFotos, type FotosPorVista } from "./CartoesFotos";
import { BOTAO_ACAO, ComConfirmacao, Etapa } from "./Etapa";

interface Props {
  /** Dia da medição em aberto: conta foto tirada dele em diante. */
  inicio: string;
  onSeguir: () => void;
  /** O "Desfazer" do pular trouxe as fotos de volta. */
  onVoltar: () => void;
}

/** As 3 fotos. Só sai daqui no "Seguir" ou no "Sem fotos hoje", pra dar tempo de ver e trocar a última. */
export function EtapaFotos({ inicio, onSeguir, onVoltar }: Props) {
  const { avisar } = useDesfazer();
  const pulando = useRef(false);
  const { instrucao, figura } = PERFIL.medir.fotos;
  // Vem em data crescente: havendo duas da mesma vista, fica a mais nova.
  const fotos = useLiveQuery(
    async (): Promise<FotosPorVista> => Object.fromEntries((await fotosDesde(inicio)).map((f) => [f.vista, f])),
    [inicio],
  );
  const todas = fotos !== undefined && VISTAS.every((v) => fotos[v]);

  async function pular() {
    if (pulando.current) return;
    pulando.current = true;
    try {
      await pularFotos(inicio);
      avisar("Fotos: puladas hoje", () => {
        pulando.current = false;
        despularFotos(inicio).then(onVoltar, () => avisar(AVISO_FALHA_AO_SALVAR));
      });
      onSeguir();
    } catch {
      pulando.current = false;
      avisar(AVISO_FALHA_AO_SALVAR);
    }
  }

  return (
    <Etapa titulo="Fotos" figura={figura} tituloFigura="Como tirar as fotos" instrucao={CATALOGO.instrucoes[instrucao]}>
      {/* Antes de ler, um cartão "vazio" poderia ser de uma foto que já existe. */}
      {fotos && <CartoesFotos fotos={fotos} />}
      <Toque onPress={onSeguir} disabled={!todas} className={BOTAO_ACAO}>
        Seguir
      </Toque>
      {fotos && !todas && (
        <ComConfirmacao
          texto="Sem fotos hoje"
          pergunta="Seguir sem as fotos? O app pede de novo na próxima medição completa."
          confirmar="Pular as fotos"
          onConfirmar={() => void pular()}
        />
      )}
    </Etapa>
  );
}
