import { useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { motion } from "motion/react";
import { Navigate } from "react-router-dom";
import { PERFIL } from "@perfil";
import type { SituacaoMedir } from "../medir/situacao";
import { useSituacaoDoDia } from "../medir/useSituacaoDoDia";
import { RESERVA_TOAST } from "../ui/Desfazer";
import { usaMovimentoReduzido } from "../ui/movimento";
import { Toque } from "../ui/Toque";
import { Abertura } from "./medir/Abertura";
import { AntesDaFita } from "./medir/AntesDaFita";
import { Conclusao } from "./medir/Conclusao";
import { BOTAO_ACAO, TituloDaEtapa } from "./medir/Etapa";
import { EtapaFotos } from "./medir/EtapaFotos";
import { PassoMedida } from "./medir/PassoMedida";

type Pendente = Extract<SituacaoMedir, { status: "pendente" }>;

/** A medição que ela começou nesta tela. O que falta nunca mora aqui: vem de `situacao.proxima`. */
interface Rodada {
  ciclo: string;
  inicio: string;
  /** "dentro" segura a etapa das fotos até o "Seguir", mesmo com as 3 já salvas. */
  fotos: "fora" | "dentro" | "seguiu";
  leuRegras: boolean;
}

// Dia de medir: abertura, pesagem, fotos, fita e conclusão. Fica fora da casca (sem barra de abas).
export function Medir() {
  // Quem adiou de manhã e abriu esta tela de propósito ainda pode medir no mesmo dia.
  const atual = useSituacaoDoDia({ ignorarAdiamento: true });
  // Virou o dia com a tela aberta: até a resposta nova, a etapa e o que ela digitou seguem na tela.
  const ultima = useRef<SituacaoMedir | undefined>(undefined);
  if (atual) ultima.current = atual;
  const situacao = atual ?? ultima.current;
  if (!situacao) return <div className="min-h-screen bg-creme" />;

  // A situação velha serve só pra mostrar: nesse instante nenhum toque chega nos botões.
  const barrar = atual
    ? undefined
    : (e: SyntheticEvent) => {
        e.preventDefault();
        e.stopPropagation();
      };
  return (
    <div data-testid="medir" aria-busy={!atual} onClickCapture={barrar} onSubmitCapture={barrar}>
      <Medicao situacao={situacao} />
    </div>
  );
}

function Medicao({ situacao }: { situacao: SituacaoMedir }) {
  const [rodada, setRodada] = useState<Rodada | null>(null);
  const pendente = situacao.status === "pendente" ? situacao : null;

  // Tela esquecida aberta até o ciclo seguinte é outra medição: volta pra abertura.
  if (pendente && rodada?.ciclo !== pendente.ciclo) {
    const { ciclo, inicio } = pendente;
    return <Abertura situacao={pendente} onComecar={() => setRodada({ ciclo, inicio, fotos: "fora", leuRegras: false })} />;
  }
  if (!rodada) return <Navigate to="/" replace />;

  const mudar = (m: Partial<Rodada>) => setRodada((r) => r && { ...r, ...m });
  if (pendente?.proxima.etapa === "fotos" && rodada.fotos === "fora") mudar({ fotos: "dentro" });
  // Sem saber o que foi salvo, `livre` não quer dizer que terminou.
  const falhou = situacao.status === "livre" && situacao.falhou;
  const { chave, tela } = falhou ? { chave: "falhou", tela: <NaoDeuPraLer /> } : etapaAtual(pendente, rodada, mudar);

  return (
    <div className="min-h-screen overflow-x-clip bg-creme font-corpo text-texto">
      <main className="mx-auto max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
        <Entrada key={chave}>{tela}</Entrada>
        <div aria-hidden="true" className={RESERVA_TOAST} />
      </main>
    </div>
  );
}

function etapaAtual(pendente: Pendente | null, rodada: Rodada, mudar: (m: Partial<Rodada>) => void): { chave: string; tela: ReactNode } {
  const { ciclo, inicio } = rodada;
  const proxima = pendente?.proxima;
  if (proxima?.etapa === "fotos" || (rodada.fotos === "dentro" && proxima?.etapa !== "pesagem")) {
    const tela = <EtapaFotos inicio={inicio} onSeguir={() => mudar({ fotos: "seguiu" })} onVoltar={() => mudar({ fotos: "dentro" })} />;
    return { chave: "fotos", tela };
  }
  if (!pendente || !proxima) return { chave: "fim", tela: <Conclusao ciclo={ciclo} inicio={inicio} /> };

  const { fita, pulados } = pendente.feito;
  if (proxima.etapa === "fita" && !rodada.leuRegras && fita.length + pulados.length === 0) {
    return { chave: "regras", tela: <AntesDaFita onComecar={() => mudar({ leuRegras: true })} /> };
  }
  const medida = proxima.etapa === "fita" ? proxima.medida : PERFIL.medidas.pesoCorporal;
  // "Sem balança hoje" só depois de gastar o adiamento: antes, a saída é adiar.
  const semBalanca = proxima.etapa === "pesagem" && !pendente.podeAdiar ? ciclo : undefined;
  return { chave: `medida:${medida}`, tela: <PassoMedida medida={medida} inicio={inicio} semBalanca={semBalanca} /> };
}

function NaoDeuPraLer() {
  return (
    <article className="space-y-4">
      <TituloDaEtapa>Não deu pra ler o que já foi salvo.</TituloDaEtapa>
      <Toque onPress={() => window.location.reload()} className={BOTAO_ACAO}>
        Tentar de novo
      </Toque>
    </article>
  );
}

/** Etapa nova entra deslizando 24 px com fade; com movimento reduzido, troca seca. */
function Entrada({ children }: { children: ReactNode }) {
  return (
    <motion.div
      data-testid="etapa"
      initial={usaMovimentoReduzido() ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}
