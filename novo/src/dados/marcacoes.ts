import { useMemo, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Id } from "../catalogo";
import { PERFIL } from "@perfil";
import { db } from "./banco";
import { garantirInicioRampa } from "./inicio-rampa";
import { useOtimista, type Otimista } from "./otimista";

/**
 * Marca o item no dia. O item de luz do sono (`PERFIL.sono.itemLuz`) também começa a rampa na primeira marcação
 * (`garantirInicioRampa`, que nunca troca um início válido): a rampa anda mesmo se ela só marcar pelo Início, sem
 * abrir o bloco do sono.
 */
export async function marcar(itemId: Id, data: string): Promise<void> {
  await db.marcacoes.put({ id: `${itemId}@${data}`, itemId, data });
  if (itemId === PERFIL.sono?.itemLuz) await garantirInicioRampa(data);
}

export async function desmarcar(itemId: Id, data: string): Promise<void> {
  await db.marcacoes.delete(`${itemId}@${data}`);
}

/** Itens marcados no dia, lidos agora do banco (pra decidir num gesto quando o hook ainda carrega). */
export async function lerMarcadas(data: string): Promise<ReadonlySet<Id>> {
  return new Set((await db.marcacoes.where("data").equals(data).toArray()).map((m) => m.itemId));
}

/** As datas em que o item foi marcado (na ordem do banco). */
export async function lerDatasMarcadas(itemId: Id): Promise<string[]> {
  return (await db.marcacoes.where("itemId").equals(itemId).toArray()).map((m) => m.data);
}

/** As datas em que o item foi marcado; `undefined` enquanto carrega (carimbado com o item). */
export function useDatasMarcadas(itemId: Id | undefined): string[] | undefined {
  const r = useLiveQuery(async () => ({ itemId, datas: itemId === undefined ? [] : await lerDatasMarcadas(itemId) }), [itemId]);
  return r && r.itemId === itemId ? r.datas : undefined;
}

const VAZIO: ReadonlySet<Id> = new Set<Id>();

/**
 * Itens marcados no dia, ou `undefined` enquanto carrega (pra tela não mostrar check que pisca).
 * O resultado vem carimbado com a data: na virada do dia o liveQuery ainda devolve o de ontem
 * até a consulta nova chegar, e isso conta como carregando.
 */
export function useMarcacoesOuCarregando(data: string): ReadonlySet<Id> | undefined {
  const r = useLiveQuery(
    async () => ({ data, ids: (await db.marcacoes.where("data").equals(data).toArray()).map((m) => m.itemId).sort() }),
    [data],
  );
  const ids = r && r.data === data ? r.ids : undefined;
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

/** Itens marcados no dia; vazio enquanto carrega. A identidade só muda quando o conteúdo muda. */
export function useMarcacoesDoDia(data: string): ReadonlySet<Id> {
  return useMarcacoesOuCarregando(data) ?? VAZIO;
}

export type MarcacoesOtimistas = Otimista;

const gravarMarcacao = (itemId: Id, feito: boolean, data: string) => (feito ? marcar(itemId, data) : desmarcar(itemId, data));

/**
 * Marcar item da rotina, otimista (o núcleo é `useOtimista`, em dados/otimista.ts): o toque aparece no mesmo
 * frame, por cima do que o banco diz, até o liveQuery confirmar; gravação que falha devolve o toque.
 */
export function useMarcacoesOtimistas(data: string): MarcacoesOtimistas {
  return useOtimista(data, useMarcacoesOuCarregando(data), gravarMarcacao);
}
