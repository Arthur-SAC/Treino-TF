import type { ItemRotina } from "../../catalogo/tipos";
import { agoraMs } from "../../rotina/data";
import { hhmmDe } from "../../rotina/posicao";
import { useHoje } from "../../rotina/useHoje";
import { BlocoPosicao } from "./BlocoPosicao";
import { BlocoRefeicao } from "./BlocoRefeicao";
import { BlocoSono } from "./BlocoSono";
import { MedidorDeTom } from "../../voz/MedidorDeTom";
import { PERFIL } from "@perfil";

/** A hora de agora ("HH:MM"), relida como o dia: ao voltar do fundo, no foco e a cada 60 s. */
const lerHora = () => hhmmDe(agoraMs());

function PosicaoDeAgora({ hoje }: { hoje: string }) {
  const agora = useHoje(lerHora);
  return <BlocoPosicao hoje={hoje} agora={agora} />;
}

/**
 * O bloco que o alvo do item encaixa no item aberto, logo depois de "Pra que serve". Só os alvos de bloco: treino e
 * medir navegam (ver `ItemAberto`) e não chegam aqui. `hoje` é a data em que o item marca (a da noite, pros itens de
 * antes de dormir depois da meia-noite). `tom` (Task 21c) mostra o medidor com a faixa do perfil (`metas.vozHz`);
 * sem faixa, nada. A `key` do item garante que ir de um item de voz pra outro desmonta o medidor (e desliga o
 * microfone) em vez de reaproveitar o estado.
 */
export function BlocoDoAlvo({ item, hoje }: { item: ItemRotina; hoje: string }) {
  const alvo = item.alvo;
  if (alvo?.tipo === "refeicao") return <BlocoRefeicao momento={alvo.momento} hoje={hoje} />;
  if (alvo?.tipo === "posicao") return <PosicaoDeAgora hoje={hoje} />;
  if (alvo?.tipo === "sono") return <BlocoSono hoje={hoje} />;
  if (alvo?.tipo === "tom") {
    const faixa = PERFIL.metas.vozHz;
    return faixa ? <MedidorDeTom key={item.id} faixaHz={faixa} /> : null;
  }
  return null;
}
