import { PERFIL } from "@perfil";
import type { Periodo } from "../catalogo/tipos";
import { diaSemana, semanasEntre } from "./data";

export type Variante = "A" | "B";

/** A semana do sábado 19/12/2026 é A (calendário, não número-alvo). */
export const SEMANA_A_PADRAO = "2026-W51";

export interface AncoraFimDeSemana {
  referenciaA: string; // semanaISO de uma semana A
  trocas: Readonly<Record<string, Variante>>; // semanaISO → variante escolhida
}

export const ANCORA_PADRAO: AncoraFimDeSemana = { referenciaA: SEMANA_A_PADRAO, trocas: {} };

const mod = (n: number, m: number) => ((n % m) + m) % m;

function doCalendario(semana: string, ancora: AncoraFimDeSemana): Variante {
  return mod(semanasEntre(ancora.referenciaA, semana), 2) === 0 ? "A" : "B";
}

/** A troca pontual da semana vence; senão alterna a partir da referência. */
export function varianteFimDeSemana(semana: string, ancora: AncoraFimDeSemana): Variante {
  return ancora.trocas[semana] ?? doCalendario(semana, ancora);
}

/** Qual prato/opção do rodízio vale na semana (anda a cada 2 semanas; troca pontual não mexe). */
export function indiceRodizio(semana: string, ancora: AncoraFimDeSemana, n: number): number {
  return mod(Math.floor(semanasEntre(ancora.referenciaA, semana) / 2), n);
}

/** Variante que o calendário daria, ignorando trocas (usada pra saber se a troca é redundante). */
export function varianteDoCalendario(semana: string, ancora: AncoraFimDeSemana): Variante {
  return doCalendario(semana, ancora);
}

export function ehFimDeSemana(data: string): boolean {
  const d = diaSemana(data);
  return d === 0 || d === 6;
}

/** Sexta: sem fechamento de véspera. */
export function noiteLivre(data: string): boolean {
  return diaSemana(data) === 5;
}

/** Única porta dos rótulos de período: os textos são do perfil; qual conjunto vale (sábado/domingo) é do motor. */
export function rotuloPeriodo(p: Periodo, data: string): string {
  const { util, fimDeSemana } = PERFIL.periodos.rotulos;
  return (ehFimDeSemana(data) ? fimDeSemana : util)[p];
}
