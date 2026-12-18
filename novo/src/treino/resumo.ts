// Resumo ao terminar o treino. Puro: o tempo entra como argumento.
import type { Catalogo, Id, Treino } from "../catalogo/tipos";
import { melhorKg } from "../rotina/niveis";
import type { Serie } from "./tipos";

/** Acima disso a duração não é de uma sessão só (rascunho de outro dia continuado): fica de fora. */
export const DURACAO_MAX_MIN = 240;

export interface Resumo {
  /** `null` quando passa de `DURACAO_MAX_MIN`. */
  duracaoMin: number | null;
  seriesFeitas: number;
  seriesTotal: number;
  volumeKg: number;
  subiu: { exercicio: Id; nome: string; antes: number; agora: number }[];
}

export function resumir(
  treino: Treino, c: Catalogo, series: Serie[], ultimas: Record<Id, { kg: number; reps: number }[] | null>,
  inicioEm: number, fimEm: number,
): Resumo {
  const feitas = series.filter((s) => s.feitoEm !== undefined && s.kg !== null && s.reps !== null);
  const porExercicio = new Map<Id, { kg: number; reps: number }[]>();
  for (const s of feitas) {
    const lista = porExercicio.get(s.exercicio) ?? [];
    lista.push({ kg: s.kg as number, reps: s.reps as number });
    porExercicio.set(s.exercicio, lista);
  }
  const subiu: Resumo["subiu"] = [];
  for (const [exercicio, lista] of porExercicio) {
    const antes = melhorKg(ultimas[exercicio] ?? undefined, 1);
    const agora = melhorKg(lista, 1);
    if (antes !== null && agora !== null && agora > antes) {
      subiu.push({ exercicio, nome: c.exercicios.find((e) => e.id === exercicio)?.nome ?? exercicio, antes, agora });
    }
  }
  const duracaoMin = Math.round((fimEm - inicioEm) / 60_000);
  return {
    duracaoMin: duracaoMin >= 0 && duracaoMin <= DURACAO_MAX_MIN ? duracaoMin : null,
    seriesFeitas: feitas.length,
    seriesTotal: treino.exercicios.reduce((n, p) => n + p.series, 0),
    volumeKg: feitas.reduce((v, s) => v + (s.kg as number) * (s.reps as number), 0),
    subiu,
  };
}
