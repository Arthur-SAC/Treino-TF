import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useNavigate } from "react-router-dom";
import { PERFIL } from "@perfil";
import { NOME_ACADEMIA, salvarAcademia, useAcademia } from "../dados/academia";
import { useEstadoOuCarregando } from "../dados/estado";
import { DIA_DE_MEDIR_PADRAO, type TipoMedir } from "../medir/calendario";
import { gravarDiaDeMedir, proximaMedicao } from "../medir/situacao";
import { useSituacaoDoDia } from "../medir/useSituacaoDoDia";
import { diaMes, diaSemana, hojeDeMedir, NOME_DIA_SEMANA } from "../rotina/data";
import { useHoje } from "../rotina/useHoje";
import { RESERVA_TOAST, useDesfazer } from "../ui/Desfazer";
import { LINK } from "../ui/estilos";
import { AVISO_FALHA_AO_SALVAR } from "../ui/texto";
import { Toque } from "../ui/Toque";
import { Secao, segmento } from "./ajustes/Secao";
import { SecaoBackup } from "./ajustes/SecaoBackup";
import { SecaoLembretes } from "./ajustes/SecaoLembretes";
import { SecaoSons } from "./ajustes/SecaoSons";

const SIGLA_DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;
const O_QUE_MEDE: Record<TipoMedir, string> = { pesagem: "só peso", completo: "peso, fotos e fita" };

const nomeDoDia = (data: string) => NOME_DIA_SEMANA[diaSemana(data)].toLowerCase();

function SecaoDiaDeMedir() {
  const hoje = useHoje(hojeDeMedir); // o mesmo dia da trava: de madrugada, ainda o anterior
  const navigate = useNavigate();
  const { avisar } = useDesfazer();
  const dia = useEstadoOuCarregando<number>("diaDeMedir", DIA_DE_MEDIR_PADRAO);
  // Carimbada com o dia: nunca mostra a próxima calculada pra ontem.
  // Banco que falha deixa a linha vazia, em vez de derrubar a tela.
  const r = useLiveQuery(async () => ({ hoje, proxima: await proximaMedicao(hoje).catch(() => undefined) }), [hoje]);
  const proxima = r && r.hoje === hoje ? r.proxima : undefined;
  const situacao = useSituacaoDoDia();
  const adiada = situacao?.status === "livre" && situacao.adiadoAte !== undefined;

  function escolher(d: number) {
    gravarDiaDeMedir(d, hoje).then(
      () => avisar(`Dia de medir: ${NOME_DIA_SEMANA[d].toLowerCase()}.`),
      () => avisar(AVISO_FALHA_AO_SALVAR),
    );
  }

  return (
    <Secao titulo="Dia de medir">
      <div className="grid grid-cols-4 gap-1">
        {SIGLA_DIA.map((sigla, d) => (
          <Toque key={sigla} onPress={() => escolher(d)} aria-pressed={dia === d} className={segmento(dia === d)}>
            {sigla}
          </Toque>
        ))}
      </div>
      <p className="text-sm font-semibold">
        {proxima ? `Próxima: ${nomeDoDia(proxima.data)}, ${diaMes(proxima.data)} (${O_QUE_MEDE[proxima.tipo]})` : "\u00a0"}
      </p>
      <p className="text-xs text-texto-secundario">Se você ainda não se pesou nesta semana e o dia novo já passou, o app pede hoje.</p>
      {adiada && (
        <Toque onPress={() => navigate("/medir")} className="w-full rounded-xl bg-acao px-4 text-center font-bold text-card">
          Medir hoje
        </Toque>
      )}
    </Secao>
  );
}

function SecaoAcademia() {
  const atual = useAcademia();
  const { avisar } = useDesfazer();
  return (
    <Secao titulo="Academia">
      <div className="grid grid-cols-2 gap-1">
        {PERFIL.academias.ids.map((a) => (
          <Toque
            key={a}
            onPress={() => salvarAcademia(a).catch(() => avisar(AVISO_FALHA_AO_SALVAR))}
            aria-pressed={atual === a}
            className={segmento(atual === a)}
          >
            {NOME_ACADEMIA[a]}
          </Toque>
        ))}
      </div>
    </Secao>
  );
}

/**
 * Dia de medir, academia, sons, lembretes (E6) e backup. Aberta pelo Progresso; o lembrete de backup traz direto pra `#backup`
 * (quem rola até a âncora é o `ScrollRestoration` da casca: a seção existe desde o primeiro quadro).
 */
export function Ajustes() {
  // Depois de restaurar, os sons remontam: o volume da tela é o do backup.
  const [restauracoes, setRestauracoes] = useState(0);

  return (
    <section className={`space-y-3 pt-2 ${RESERVA_TOAST}`}>
      <Link to="/progresso" className={`${LINK} -ml-1 ${PERFIL.marca.classes.rotulo}`}>
        ‹ Progresso
      </Link>
      <h1 className="font-titulo text-3xl leading-tight">Ajustes</h1>
      <SecaoDiaDeMedir />
      <SecaoAcademia />
      <SecaoSons key={restauracoes} />
      <SecaoLembretes />
      <SecaoBackup onRestaurado={() => setRestauracoes((n) => n + 1)} />
    </section>
  );
}
