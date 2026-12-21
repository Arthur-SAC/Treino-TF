import { useMemo, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Id } from "../catalogo";
import { mesDaSemana } from "../lista/semana";
import { hojeISO } from "../rotina/data";
import { db } from "./banco";

/** Um produto marcado como comprado numa semana. A lista de compras em si nunca é gravada: é derivada. */
export interface Comprado {
  id: string; // `${produto}@${semana}`
  produto: Id;
  semana: string; // "AAAA-Www"
  em: string; // AAAA-MM-DD do toque
  valor: number; // R$ pago (o da lista no momento do check)
  /**
   * "Não quero" (fila de compra): o produto foi pulado nesta semana, com valor 0. Conta como comprado pra fila
   * (`Produto.depoisDe`, pela `primeirasCompras`), mas não pra reposição (`ultimasCompras` ignora): na semana seguinte
   * ele volta à lista como ainda não comprado. Desmarcar apaga o registro e volta a travar a fila.
   */
  pulado?: true;
}

/** Marcar de novo na mesma semana substitui (um registro por produto e semana). */
export async function marcarComprado(produto: Id, semana: string, valor: number): Promise<void> {
  await db.comprados.put({ id: `${produto}@${semana}`, produto, semana, em: hojeISO(), valor });
}

/** Pular o produto na semana ("Não quero"): grava valor 0 e `pulado`. Desfaz com `desmarcarComprado`. */
export async function marcarPulado(produto: Id, semana: string): Promise<void> {
  await db.comprados.put({ id: `${produto}@${semana}`, produto, semana, em: hojeISO(), valor: 0, pulado: true });
}

/** O valor gravado no check (pra o "Desfazer" regravar igual); `undefined` se não está marcado. */
export async function valorComprado(produto: Id, semana: string): Promise<number | undefined> {
  return (await db.comprados.get(`${produto}@${semana}`))?.valor;
}

export async function desmarcarComprado(produto: Id, semana: string): Promise<void> {
  await db.comprados.delete(`${produto}@${semana}`);
}

/**
 * A semana mais recente em que cada produto foi comprado ("AAAA-Www" ordena como texto). O pulado ("Não quero") não
 * conta: ele não comprou nada, e contar faria a reposição (`duraDias`) esconder o produto como se tivesse (o perfume
 * de dia sumia por 4 meses). Pra fila, o pulado vale pela `primeirasCompras`.
 */
export async function ultimasCompras(): Promise<Record<Id, string>> {
  const r: Record<Id, string> = {};
  for (const c of await db.comprados.toArray()) if (!c.pulado && (!r[c.produto] || c.semana > r[c.produto])) r[c.produto] = c.semana;
  return r;
}

/**
 * A semana mais antiga em que cada produto foi comprado (ou pulado). A fila de compra usa esta: a reposição de um
 * produto que segura a fila não trava de novo quem vem depois.
 */
export async function primeirasCompras(): Promise<Record<Id, string>> {
  const r: Record<Id, string> = {};
  for (const c of await db.comprados.toArray()) if (!r[c.produto] || c.semana < r[c.produto]) r[c.produto] = c.semana;
  return r;
}

/** Soma do `valor` dos comprados de cuidado cuja semana começa no mês (`AAAA-MM`, pela segunda-feira). */
export async function gastoCuidadoNoMes(mes: string, ehCuidado: (produto: Id) => boolean): Promise<number> {
  let total = 0;
  for (const c of await db.comprados.toArray()) if (ehCuidado(c.produto) && mesDaSemana(c.semana) === mes) total += c.valor;
  return total;
}

const VAZIO: ReadonlySet<Id> = new Set<Id>();

/**
 * Produtos comprados na semana, ou `undefined` enquanto carrega. O resultado vem carimbado com a semana:
 * na virada, o liveQuery ainda devolve o da semana anterior até a consulta nova chegar, e isso conta como
 * carregando. A identidade só muda quando o conteúdo muda.
 */
export function useCompradosDaSemana(semana: string): ReadonlySet<Id> | undefined {
  const r = useLiveQuery(
    async () => ({ semana, ids: (await db.comprados.where("semana").equals(semana).toArray()).map((c) => c.produto).sort() }),
    [semana],
  );
  const ids = r && r.semana === semana ? r.ids : undefined;
  const chave = ids === undefined ? null : ids.join("\u0000");
  const anterior = useRef<{ chave: string | null; conjunto: ReadonlySet<Id> | undefined } | null>(null);
  return useMemo(() => {
    if (anterior.current?.chave === chave) return anterior.current.conjunto;
    const conjunto = ids === undefined ? undefined : ids.length === 0 ? VAZIO : new Set<Id>(ids);
    anterior.current = { chave, conjunto };
    return conjunto;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}

/** Produtos pulados ("Não quero") na semana, ou `undefined` enquanto carrega. */
export function usePuladosDaSemana(semana: string): ReadonlySet<Id> | undefined {
  const r = useLiveQuery(
    async () => ({ semana, ids: (await db.comprados.where("semana").equals(semana).toArray()).filter((c) => c.pulado).map((c) => c.produto).sort() }),
    [semana],
  );
  return useMemo(() => (r && r.semana === semana ? new Set<Id>(r.ids) : undefined), [r, semana]);
}
