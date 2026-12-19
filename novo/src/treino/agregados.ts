// Agregados puros das sessões gravadas: alimentam os critérios de nível (cargas e treinos por semana).
import type { Id } from "../catalogo/tipos";
import { semanaISO } from "../rotina/data";
import type { Serie, Sessao } from "./tipos";

const concluidas = (sessoes: Sessao[]) => new Map(sessoes.filter((s) => s.id !== undefined && s.fimEm !== undefined).map((s) => [s.id!, s]));

/** Séries feitas de sessões concluídas, por exercício feito de verdade (máquina e barra não se misturam). */
export function cargasPorExercicio(sessoes: Sessao[], series: Serie[]): Partial<Record<Id, { kg: number; reps: number }[]>> {
  const ok = concluidas(sessoes);
  const saida: Partial<Record<Id, { kg: number; reps: number }[]>> = {};
  for (const s of series) {
    if (s.feitoEm === undefined || s.kg === null || s.reps === null || !ok.has(s.sessaoId)) continue;
    (saida[s.exercicio] ??= []).push({ kg: s.kg, reps: s.reps });
  }
  return saida;
}

/** Datas distintas de sessões concluídas com ao menos 1 série feita, por treino (critério com `treinos`). */
export function datasPorTreino(sessoes: Sessao[], series: Serie[]): Partial<Record<Id, string[]>> {
  const ok = concluidas(sessoes);
  const comSerie = new Set(series.filter((s) => s.feitoEm !== undefined && ok.has(s.sessaoId)).map((s) => s.sessaoId));
  const porTreino = new Map<Id, Set<string>>();
  for (const id of comSerie) {
    const s = ok.get(id)!;
    if (!porTreino.has(s.treino)) porTreino.set(s.treino, new Set());
    porTreino.get(s.treino)!.add(s.data);
  }
  return Object.fromEntries([...porTreino].map(([t, d]) => [t, [...d].sort()]));
}

/**
 * Treinos por semana ISO: datas distintas de sessões concluídas com ao menos 1 série feita (B33:
 * duas sessões no mesmo dia são 1 treino). A semana é a da data de início da sessão.
 */
export function treinosPorSemana(sessoes: Sessao[], series: Serie[]): Record<string, number> {
  const ok = concluidas(sessoes);
  const comSerie = new Set(series.filter((s) => s.feitoEm !== undefined && ok.has(s.sessaoId)).map((s) => s.sessaoId));
  const datas = new Set<string>();
  for (const id of comSerie) datas.add(ok.get(id)!.data);
  const saida: Record<string, number> = {};
  for (const d of datas) {
    const k = semanaISO(d);
    saida[k] = (saida[k] ?? 0) + 1;
  }
  return saida;
}
