import { PERFIL, type IdMedida } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { medidaDoCatalogo } from "../../catalogo/consultas";
import { ordemDaFita } from "../../medir/ordem";
import { despularMedida, despularPesagem, pularMedida, pularPesagem } from "../../medir/situacao";
import { CampoMedida, useGravar } from "./CampoMedida";
import { ComConfirmacao, Etapa } from "./Etapa";

const FITA = ordemDaFita(CATALOGO, PERFIL.medidas.pesoCorporal);

interface Props {
  medida: IdMedida;
  /** Dia da medição em aberto: onde fica guardado o que ela pulou. */
  inicio: string;
  /** Ciclo cuja pesagem dá pra pular ("Sem balança hoje"); só vem com o adiamento já gasto. */
  semBalanca?: string;
}

/** Uma medida: o como, o campo e o Salvar. Quem avança é a situação, depois de gravado. */
export function PassoMedida({ medida, inicio, semBalanca }: Props) {
  const { nome, instrucao, figura = "" } = medidaDoCatalogo(CATALOGO, medida);
  const gravar = useGravar();
  const naFita = FITA.indexOf(medida);

  const pular = () =>
    gravar(`${nome}: pulada`, async () => {
      await pularMedida(inicio, medida);
      return () => despularMedida(inicio, medida);
    });

  const pularPeso = (ciclo: string) =>
    gravar("Pesagem: pulada nesta semana", async () => {
      await pularPesagem(ciclo);
      return () => despularPesagem(ciclo);
    });

  return (
    <Etapa
      titulo={nome}
      contador={naFita < 0 ? undefined : `${naFita + 1} de ${FITA.length}`}
      figura={figura}
      tituloFigura={`Como medir: ${nome}`}
      instrucao={CATALOGO.instrucoes[instrucao]}
      campoPrimeiro={medida === PERFIL.medidas.pesoCorporal ? "Como pesar" : undefined}
    >
      <CampoMedida medida={medida} gravar={gravar} />
      {naFita >= 0 && (
        <ComConfirmacao
          texto="Não consegui medir esta"
          pergunta="Pular esta medida hoje? O app pede de novo na próxima medição completa."
          confirmar="Pular esta medida"
          onConfirmar={() => void pular()}
        />
      )}
      {semBalanca !== undefined && (
        <ComConfirmacao
          texto="Sem balança hoje"
          pergunta="Pular a pesagem desta semana?"
          confirmar="Pular a pesagem"
          onConfirmar={() => void pularPeso(semBalanca)}
        />
      )}
    </Etapa>
  );
}
