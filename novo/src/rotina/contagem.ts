// Contagem regressiva pura (sem relógio): quem chama passa o instante, lido de agoraMs().
// Dona única: o cronômetro do passo (E2) e o descanso do treino (E3, `Contagem & { origem }`).

export interface Contagem {
  totalMs: number;
  fimEm: number | null; // null = pausada
  restantePausadoMs: number | null;
}

export function iniciarContagem(agora: number, segundos: number): Contagem {
  const totalMs = segundos * 1000;
  return { totalMs, fimEm: agora + totalMs, restantePausadoMs: null };
}

export function restanteMs(c: Contagem, agora: number): number {
  const r = c.fimEm === null ? (c.restantePausadoMs ?? c.totalMs) : c.fimEm - agora;
  return Math.max(0, r);
}

// Genéricas: devolvem o mesmo tipo que receberam (o `Descanso` da E3 sai com a `origem`).
// Pausar depois do fim (o toque chegou antes do tick que mostraria "acabou") não pausa: a contagem
// segue acabada e o aviso do fim (avisoDoFim) ainda sai.
export function pausarContagem<C extends Contagem>(c: C, agora: number): C {
  if (c.fimEm === null || restanteMs(c, agora) === 0) return c;
  return { ...c, fimEm: null, restantePausadoMs: restanteMs(c, agora) };
}

export function retomarContagem<C extends Contagem>(c: C, agora: number): C {
  if (c.fimEm !== null) return c;
  return { ...c, fimEm: agora + (c.restantePausadoMs ?? c.totalMs), restantePausadoMs: null };
}

/** Até quanto tempo depois do fim ainda vale vibrar e tocar (voltou do fundo mais tarde: só mostra). */
export const AVISO_ATE_MS = 10_000;

/**
 * Regra única do aviso no fim (cronômetro do passo e descanso do treino):
 * `null` = ainda não acabou (ou está pausada); `"avisar"` = acabou há no máximo AVISO_ATE_MS,
 * vibra e toca; `"tarde"` = acabou há mais que isso, só mostra. "Uma vez só" fica com quem chama.
 */
export function avisoDoFim(c: Contagem, agora: number): "avisar" | "tarde" | null {
  if (c.fimEm === null || restanteMs(c, agora) > 0) return null;
  return agora - c.fimEm <= AVISO_ATE_MS ? "avisar" : "tarde";
}

/** "m:ss", arredondando pra cima (4001 ms → "0:05"): o zero só aparece quando acabou. */
export function formatarTempo(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
