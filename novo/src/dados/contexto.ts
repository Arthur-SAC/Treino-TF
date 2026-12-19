import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CATALOGO, type Catalogo, type Criterio, type Id, type RegraCalculada } from "../catalogo";
import { PERFIL } from "@perfil";
import { nivelAtual, type ContextoAvaliacao } from "../rotina/niveis";
import { somarDias } from "../rotina/data";
import { db } from "./banco";
import { ultimaMedicao } from "./medicoes";
import { dadosDeTreino } from "./sessoes";

function janelasDe(r: RegraCalculada): number[] {
  if (r.tipo === "dias-feitos") return [r.janelaDias];
  if (r.tipo === "qualquer") return r.regras.flatMap(janelasDe);
  return [];
}

/** Todos os critérios do catálogo: dos níveis e das saídas de fase. */
export function todosCriterios(cat: Catalogo = CATALOGO): Criterio[] {
  return [...cat.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios)), ...cat.fases.flatMap((f) => f.criteriosSaida)];
}

/** O maior `janelaDias` de `dias-feitos` no catálogo, inclusive dentro de `qualquer`. */
export function janelaMaximaDiasFeitos(cat: Catalogo = CATALOGO): number {
  return Math.max(0, ...todosCriterios(cat).flatMap((c) => (c.regra ? janelasDe(c.regra) : [])));
}

export async function contextoAvaliacao(hoje: string): Promise<ContextoAvaliacao> {
  const J = janelaMaximaDiasFeitos();
  // Um dia a mais que a janela: enquanto hoje não foi marcado, a janela de `dias-feitos` termina ontem.
  const inicio = somarDias(hoje, -J);
  const marcas = J > 0 ? await db.marcacoes.where("data").between(inicio, hoje, true, true).toArray() : [];
  const diasFeitos: Record<Id, string[]> = {};
  for (const m of marcas) (diasFeitos[m.itemId] ??= []).push(m.data);

  const conhecidos = new Set(todosCriterios(CATALOGO).map((c) => c.id));
  const declaracoes: Record<Id, string> = {};
  for (const d of await db.declaracoes.toArray()) if (conhecidos.has(d.criterioId)) declaracoes[d.criterioId] = d.em;

  const { cargas, treinosPorSemana, datasPorTreino } = await dadosDeTreino();
  return { hoje, medidas: { ...PERFIL.partida.medidas, ...(await ultimaMedicao()) }, cargas, treinosPorSemana, datasPorTreino, diasFeitos, declaracoes };
}

/** Indefinido enquanto carrega. */
export function useContextoAvaliacao(hoje: string): ContextoAvaliacao | undefined {
  return useLiveQuery(() => contextoAvaliacao(hoje), [hoje]);
}

/**
 * O nível atual de cada atributo do catálogo (a compra e a camada de produtos leem); indefinido enquanto carrega.
 * Com `ativo` falso, não lê o banco (a tela que só às vezes precisa do nível não paga a leitura).
 */
export function useNiveisAtuais(hoje: string, ativo = true): Record<Id, number> | undefined {
  const ctx = useLiveQuery(() => (ativo ? contextoAvaliacao(hoje) : undefined), [hoje, ativo]);
  return useMemo(() => (ctx ? Object.fromEntries(CATALOGO.atributos.map((a) => [a.id, nivelAtual(a, ctx)])) : undefined), [ctx]);
}
