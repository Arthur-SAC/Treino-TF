import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { medidaDoCatalogo } from "../../catalogo/consultas";
import { VISTAS } from "../../dados/fotos";
import { ordemDaFita } from "../../medir/ordem";
import { acabouDeRestaurar, esquecerRestaurado } from "../../medir/restaurado";
import { Link } from "react-router-dom";
import { adiar, medirAmanhaCedo, type FeitoMedir, type SituacaoMedir } from "../../medir/situacao";
import { diaSemana, hojeDeMedir, NOME_DIA_SEMANA, passouDaManha } from "../../rotina/data";
import { useDesfazer } from "../../ui/Desfazer";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";
import { BOTAO_SOBRE_ACAO, ComConfirmacao, TituloDaEtapa } from "./Etapa";

type Pendente = Extract<SituacaoMedir, { status: "pendente" }>;

const FITA = ordemDaFita(CATALOGO, PERFIL.medidas.pesoCorporal);

function etapas(tipo: Pendente["tipo"], f: FeitoMedir): { nome: string; feito: boolean }[] {
  const pesagem = { nome: medidaDoCatalogo(CATALOGO, PERFIL.medidas.pesoCorporal).nome, feito: f.pesagem || f.pesagemPulada };
  if (tipo === "pesagem") return [pesagem];
  return [
    pesagem,
    { nome: `${VISTAS.length} fotos · mesma marca no chão`, feito: f.fotosPuladas || f.fotos.length === VISTAS.length },
    { nome: `Fita · ${FITA.length} medidas, cada uma com o como`, feito: FITA.every((id) => f.fita.includes(id) || f.pulados.includes(id)) },
  ];
}

const jaComecou = (f: FeitoMedir) => f.pesagem || f.pesagemPulada || f.fotosPuladas || f.fotos.length + f.fita.length + f.pulados.length > 0;

/** A tela que cobre o app no dia de medir. */
export function Abertura({ situacao, onComecar }: { situacao: Pendente; onComecar: () => void }) {
  const navigate = useNavigate();
  const { avisar } = useDesfazer();
  const { ciclo, tipo, atrasado, podeAdiar, adiadoAte, feito } = situacao;
  // Já adiada, ela entrou aqui porque quis: o app está aberto e dá pra voltar pra ele.
  const porEscolha = adiadoAte !== undefined;
  const atraso = atrasado ? `A medição de ${NOME_DIA_SEMANA[diaSemana(ciclo)].toLowerCase()} ficou pra trás` : "Hoje é dia de medir";
  const kicker = porEscolha ? "Adiada pra amanhã" : atraso;
  const titulo = `Antes de tudo, ${PERFIL.medir.minutos[tipo]} minutos`;
  const irProApp = () => navigate("/", { replace: true });
  // Depois da manhã não tem mais jejum: sai sem gastar o adiamento, e a trava volta amanhã cedo.
  const [tarde] = useState(passouDaManha);
  const soltarAteAmanha = tarde && !porEscolha;
  // Restaurar um backup pode trazer a trava de volta na hora: o aviso de Ajustes vem junto pra cá, uma vez.
  const [restaurado] = useState(acabouDeRestaurar);
  useEffect(() => {
    if (restaurado) esquecerRestaurado();
  }, [restaurado]);

  async function adiarPraAmanha() {
    try {
      await adiar(ciclo, hojeDeMedir());
      irProApp();
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
    }
  }

  async function deixarPraAmanhaCedo() {
    try {
      await medirAmanhaCedo(hojeDeMedir());
      irProApp();
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
    }
  }

  return (
    <div className="min-h-screen bg-acao font-corpo text-card">
      <main className="mx-auto max-w-md space-y-3 px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)]">
        {restaurado && (
          <p role="status" className="rounded-2xl bg-card/15 px-3 py-2 text-sm font-semibold">
            Backup restaurado.
          </p>
        )}
        {/* O aviso de cima vai junto no nome do título, que é o que recebe o foco. */}
        <p aria-hidden="true" className="text-xs font-bold uppercase tracking-wider">
          {kicker}
        </p>
        <TituloDaEtapa rotulo={`${kicker}. ${titulo}`}>{titulo}</TituloDaEtapa>
        <p>
          {porEscolha
            ? "Dá pra medir hoje mesmo. Em jejum, depois do banheiro."
            : soltarAteAmanha
              ? "Já passou da manhã. O número certo sai em jejum, então o melhor é amanhã cedo."
              : "O app abre depois disso. Em jejum, depois do banheiro."}
        </p>
        <ul aria-label="Etapas" className="space-y-2 py-1">
          {etapas(tipo, feito).map((e) => (
            <li key={e.nome} className="flex min-h-toque items-center gap-3 rounded-2xl bg-card/15 px-3 py-2.5">
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-card ${e.feito ? "bg-card text-acao" : "text-transparent"}`}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span>{e.nome}</span>
              <span className="sr-only">{e.feito ? " (feito)" : " (falta)"}</span>
            </li>
          ))}
        </ul>
        <Toque onPress={onComecar} className={BOTAO_SOBRE_ACAO}>
          {jaComecou(feito) ? "Continuar medindo" : "Começar"}
        </Toque>
        {porEscolha && (
          <Toque onPress={irProApp} className="w-full rounded-2xl px-4 text-center text-sm font-semibold underline underline-offset-4">
            Voltar pro app
          </Toque>
        )}
        {soltarAteAmanha && (
          <Toque onPress={() => void deixarPraAmanhaCedo()} className="w-full rounded-2xl border-2 border-card px-4 py-3 text-center text-base font-bold">
            Medir amanhã cedo
          </Toque>
        )}
        {podeAdiar && !soltarAteAmanha && (
          <ComConfirmacao
            sobreAcao
            texto="Não deu hoje? Adiar pra amanhã (1 vez)"
            pergunta="Adiar pra amanhã? Só dá 1 vez por medição."
            confirmar="Adiar"
            onConfirmar={() => void adiarPraAmanha()}
          />
        )}
        {!podeAdiar && !porEscolha && !soltarAteAmanha && <p className="px-4 py-2 text-center text-sm">Você já adiou esta medição uma vez.</p>}
        {!porEscolha && !jaComecou(feito) && (
          // Celular novo: a trava cobre Ajustes, e restaurar é por lá.
          <Link to="/ajustes" className="flex min-h-toque w-full items-center justify-center text-center text-sm font-semibold underline underline-offset-4">
            Celular novo? Restaurar backup
          </Link>
        )}
      </main>
    </div>
  );
}
