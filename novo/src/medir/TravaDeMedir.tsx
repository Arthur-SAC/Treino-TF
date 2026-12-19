import { useEffect, useRef, useState, type ReactNode } from "react";
import { matchPath, Navigate, useLocation } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import { sessoesAbertas } from "../dados/sessoes";
import { agoraMs } from "../rotina/data";
import { DURACAO_MAX_MIN } from "../treino/resumo";
import { useSituacaoDoDia } from "./useSituacaoDoDia";

/** Banco que não responde em 3 s: o app abre assim mesmo. */
const TETO_MS = 3000;

/** O que a rota mostra de um treino: a sessão dele, ou um exercício dele aberto de dentro dela. */
function usaOTreino(caminho: string, treinoId: string): boolean {
  if (matchPath("/treino/:id", caminho)?.params.id === treinoId) return true;
  const exercicio = matchPath("/exercicio/:id", caminho)?.params.id;
  const treino = CATALOGO.treinos.find((t) => t.id === treinoId);
  return exercicio !== undefined && !!treino?.exercicios.some((p) => p.exercicio === exercicio || p.alternativas.includes(exercicio));
}

async function treinoEmAndamento(caminho: string): Promise<boolean> {
  const agora = agoraMs();
  return (await sessoesAbertas()).some((s) => agora - s.inicioEm < DURACAO_MAX_MIN * 60_000 && usaOTreino(caminho, s.treino));
}

/**
 * Treino começado antes da virada do dia não cai no meio: pergunta uma vez por caminho, e a resposta vale
 * até ela sair da rota (terminar o treino não derruba o resumo). `undefined` enquanto pergunta.
 */
function usePasseDoTreino(caminho: string, perguntar: boolean): boolean | undefined {
  const rotaDeTreino = caminho.startsWith("/treino/") || caminho.startsWith("/exercicio/");
  const [passe, setPasse] = useState<{ caminho: string; pode: boolean } | null>(null);
  useEffect(() => {
    if (!perguntar || !rotaDeTreino) return;
    let vale = true;
    void treinoEmAndamento(caminho)
      .catch(() => false)
      .then((pode) => vale && setPasse({ caminho, pode }));
    return () => {
      vale = false;
      setPasse(null);
    };
  }, [caminho, rotaDeTreino, perguntar]);
  if (!rotaDeTreino) return false;
  return passe?.caminho === caminho ? passe.pode : undefined;
}

/** Ajustes fica aberto mesmo travado: é por lá que se restaura um backup num celular novo. */
const SEMPRE_ABERTO = ["/ajustes"];

/** Em volta do app inteiro: no dia de medir, tudo leva a /medir até ela medir ou adiar (menos Ajustes). */
export function TravaDeMedir({ children }: { children: ReactNode }) {
  const situacao = useSituacaoDoDia();
  const { pathname } = useLocation();
  const carregando = situacao === undefined;
  const passe = usePasseDoTreino(pathname, situacao?.status === "pendente");

  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    if (!carregando) return;
    const t = setTimeout(() => setDemorou(true), TETO_MS);
    return () => {
      clearTimeout(t);
      setDemorou(false);
    };
  }, [carregando]);

  // Recalcular (a virada do dia) não desmonta o que já está na tela: a resposta nova é que decide.
  const naTela = useRef(false);
  const semResposta = naTela.current ? "app" : "espera";
  let decisao: "app" | "medir" | "espera";
  if (carregando) decisao = demorou ? "app" : semResposta;
  else if (situacao.status === "livre" || passe === true || SEMPRE_ABERTO.includes(pathname)) decisao = "app";
  else decisao = passe === false ? "medir" : semResposta;
  useEffect(() => {
    naTela.current = decisao === "app";
  }, [decisao]);

  if (decisao === "app") return children;
  if (decisao === "medir") return <Navigate to="/medir" replace />;
  return <div className="min-h-screen bg-creme" />;
}
