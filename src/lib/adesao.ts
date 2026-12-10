// O que ela fez numa janela de dias, contado do banco. A contagem é pura
// (`contarAdesao`) e a leitura fica separada (`lerAdesao`), pra o teste não
// precisar de banco e pra o treinador e a revisão de domingo contarem igual.

import { db, type DailyLog, type PracticeLog, type RoutineCheck } from "./db";
import type { Adesao } from "./ritmo";
import type { ModoCaminhada } from "./objetivo";
import { CARDIO_POS_TREINO } from "./session-order";
import { ITENS_CAMINHADA, noiteLivre } from "./today-routine";
import { SEQUENCIAS_FLEX } from "./flex-progression";
import { noitesNoAlvo } from "./daily-log-helpers";
import { ultimosDiasISO } from "./today-date";

export interface AdesaoDetalhada extends Adesao {
  /** Noites com bloco do app em que ela alongou (sexta e sábado não contam). */
  alongamentosNoite: number;
  /** Noites da janela que têm bloco do app: o denominador do alongamento. */
  noitesComBloco: number;
}

export interface DadosAdesao {
  /** `exercises` serve pra achar o cardio pós-treino salvo na sessão. */
  sessoes: readonly { date: string; exercises?: readonly { exerciseId: string }[] }[];
  checks: readonly RoutineCheck[];
  logs: readonly DailyLog[];
  praticas: readonly PracticeLog[];
}

const CAMINHADAS = new Set<string>(ITENS_CAMINHADA);
const NOITE = new Set<string>(SEQUENCIAS_FLEX.noite);

/** Dia da semana (0–6) de uma data ISO, sem fuso no meio. */
function diaDaSemanaISO(iso: string): number {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/** Dias DISTINTOS de cada coisa: dois treinos no mesmo dia são um dia de
 *  treino, e o plano conta dias. `_modo` é obrigatório de propósito: a contagem
 *  já não depende dele (o filtro do modo age na sessão), mas quem chama precisa
 *  dizer o modo, pra nenhum default silencioso voltar a contar errado. */
export function contarAdesao(janela: readonly string[], dados: DadosAdesao, alvoSono: string, _modo: ModoCaminhada): AdesaoDetalhada {
  const dentro = new Set(janela);
  const dias = (datas: string[]) => new Set(datas.filter((d) => dentro.has(d))).size;
  // Sexta e sábado à noite são dela: sem bloco do app, sem alongamento a cobrar.
  const comBloco = new Set(janela.filter((d) => !noiteLivre(diaDaSemanaISO(d))));
  return {
    dias: janela.length,
    treinos: dias(dados.sessoes.map((s) => s.date)),
    diasCardio: dias([
      ...dados.checks.filter((c) => c.done && CAMINHADAS.has(c.itemId)).map((c) => c.date),
      // Sessão salva com o cardio pós-treino é dia de cardio em QUALQUER modo:
      // o filtro do modo já tira o item quando ela está a pé/na esteira, então
      // quem o fez de fato o fez; e quem trocou de modo não perde o histórico.
      // O Set de datas deduplica com o check da caminhada. Fim de semana segue
      // pelo check da caminhada.
      ...dados.sessoes
        .filter((s) => {
          const dow = diaDaSemanaISO(s.date);
          return dow >= 1 && dow <= 5 && (s.exercises ?? []).some((e) => e.exerciseId === CARDIO_POS_TREINO);
        })
        .map((s) => s.date),
    ]),
    noitesNoAlvo: noitesNoAlvo(dados.logs.filter((l) => dentro.has(l.date)), alvoSono),
    alongamentosNoite: dias(dados.praticas.filter((p) => p.completed && NOITE.has(p.sequenceId) && comBloco.has(p.date)).map((p) => p.date)),
    noitesComBloco: comBloco.size,
  };
}

export async function lerAdesao(hoje: string, dias: number, alvoSono: string, modo: ModoCaminhada): Promise<AdesaoDetalhada> {
  const janela = ultimosDiasISO(hoje, dias);
  const [sessoes, checks, logs, praticas] = await Promise.all([
    db.workoutSessions.toArray(),
    db.routineChecks.toArray(),
    db.dailyLog.where("date").anyOf(janela).toArray(),
    db.practiceLogs.toArray(),
  ]);
  return contarAdesao(janela, { sessoes, checks, logs, praticas }, alvoSono, modo);
}
