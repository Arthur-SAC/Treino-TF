import { useRef } from "react";
import type { IdMedida } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { medidaDoCatalogo } from "../../catalogo/consultas";
import { Folha } from "../../ui/Folha";
import { CampoMedida, useGravar } from "./CampoMedida";

interface Props {
  medida: IdMedida;
  /** A data da medição corrigida: o valor novo fica nela, não em hoje. */
  data: string;
  valor: number;
  aberta: boolean;
  onFechar: () => void;
}

/** Corrige um número já salvo. Precisa de um <ProvedorDesfazer> em volta. */
export function CorrigirMedida({ medida, data, valor, aberta, onFechar }: Props) {
  // Cada abertura é um formulário novo, mesmo reabrindo antes de a folha terminar de descer.
  const vez = useRef({ aberta: false, n: 0 });
  if (aberta && !vez.current.aberta) vez.current.n++;
  vez.current.aberta = aberta;
  return (
    <Folha aberta={aberta} titulo={`Corrigir ${medidaDoCatalogo(CATALOGO, medida).nome}`} onFechar={onFechar}>
      <Correcao key={vez.current.n} medida={medida} data={data} valor={valor} onFechar={onFechar} />
    </Folha>
  );
}

function Correcao({ medida, data, valor, onFechar }: Omit<Props, "aberta">) {
  const gravar = useGravar();
  return <CampoMedida medida={medida} gravar={gravar} corrigindo={{ data, valor }} onSalvou={onFechar} />;
}
