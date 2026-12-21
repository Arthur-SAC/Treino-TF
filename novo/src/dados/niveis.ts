import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CATALOGO, type Id } from "../catalogo";
import { ehData } from "../rotina/data";
import { nivelAtual, type EstadoNiveis } from "../rotina/niveis";
import { db } from "./banco";
import {
  CHAVE_COMEMORAR_NIVEL, CHAVE_RECALCULAR_NIVEIS, PREFIXO_AGORA_NAO, PREFIXO_MANTER, PREFIXO_NIVEL_ACEITO, chaveAgoraNao,
  chaveManter, chaveMarcaAntiga, chaveNivelAceito,
} from "./chaves-nivel";
import { contextoAvaliacao } from "./contexto";

export { CHAVE_COMEMORAR_NIVEL, CHAVE_RECALCULAR_NIVEIS, chaveAgoraNao, chaveManter, chaveMarcaAntiga, chaveNivelAceito } from "./chaves-nivel";

// Subir de nível pede aceite (decisão dela, 2026-12-21). O nível que vale em todo o app (chips, folha, compras com
// `nivelMin`, verba de cuidado por nível) é o ACEITO, gravado aqui; o disponível (`nivelAtual`) só gera as perguntas.
// Nada muda sozinho: critério cumprido vira "Aceitar / Agora não"; critério que deixou de valer vira "Voltar / Manter".

export interface ComemorarNivel {
  atributo: Id;
  nivel: number;
}

export interface LidoNiveis extends EstadoNiveis {
  /** A marca de recalcular está lá: o aceito ainda não vale (quem lê espera, nada de "Nv 1" que vira "Nv 3"). */
  pendente: boolean;
  /** A comemoração de um aceite que ela ainda não viu (sobrevive a fechar o app com a folha aberta). */
  comemorar?: ComemorarNivel;
}

const ehNivel = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;
const ehComemorar = (v: unknown): v is ComemorarNivel =>
  typeof v === "object" && v !== null && typeof (v as ComemorarNivel).atributo === "string" && ehNivel((v as ComemorarNivel).nivel);

export async function lerEstadoNiveis(): Promise<LidoNiveis> {
  const r: LidoNiveis = { pendente: false, aceitos: {}, agoraNao: {}, manter: {} };
  for (const l of await db.estado.where("chave").startsWith("nivel").toArray()) {
    if (l.chave === CHAVE_RECALCULAR_NIVEIS) r.pendente = true;
    else if (l.chave === CHAVE_COMEMORAR_NIVEL) {
      if (ehComemorar(l.valor)) r.comemorar = { atributo: l.valor.atributo, nivel: l.valor.nivel };
    } else if (l.chave.startsWith(PREFIXO_NIVEL_ACEITO) && ehNivel(l.valor)) r.aceitos[l.chave.slice(PREFIXO_NIVEL_ACEITO.length)] = l.valor;
    else if (l.chave.startsWith(PREFIXO_AGORA_NAO) && ehData(l.valor)) r.agoraNao[l.chave.slice(PREFIXO_AGORA_NAO.length)] = l.valor;
    else if (l.chave.startsWith(PREFIXO_MANTER) && ehData(l.valor)) r.manter[l.chave.slice(PREFIXO_MANTER.length)] = l.valor;
  }
  return r;
}

/** O nível que vale de cada atributo do catálogo (sem aceito gravado, 1). */
export function niveisEfetivos(e: Pick<EstadoNiveis, "aceitos">): Record<Id, number> {
  return Object.fromEntries(CATALOGO.atributos.map((a) => [a.id, e.aceitos[a.id] ?? 1]));
}

/** O nível calculado (disponível) de cada atributo do catálogo, com os dados de hoje. */
async function niveisCalculados(hoje: string): Promise<Record<Id, number>> {
  const ctx = await contextoAvaliacao(hoje);
  return Object.fromEntries(CATALOGO.atributos.map((a) => [a.id, nivelAtual(a, ctx)]));
}

/**
 * Com a marca: grava o aceito de cada atributo que ainda não tem, e apaga a marca. Sem a marca, nada.
 * Regra do aceito inicial (lote 3, correção da revisão):
 * - com a marca d'água antiga `nivel:<id>` (o maior nível já comemorado, que ela viu): o aceito é ela. É o piso (nada
 *   desce abaixo do que ela via) e o teto: o que o catálogo novo calcula acima dela nunca foi comemorado, e pode vir de
 *   critério que mudou de sentido com o MESMO id (ex.: o N2 de pelos e o de estilo); vira aviso de "Aceitar", não nível;
 * - sem a marca (atributo que nunca esteve nos chips dela: fora da fase ou novo): o calculado, que era o que as compras e
 *   a folha mostravam. Critério novo com id novo (Finanças) já não herda declaração antiga.
 * A conta é fora da transação (lê várias tabelas); a escrita confere a marca de novo dentro dela.
 */
export async function recalcularNiveisAceitos(hoje: string): Promise<void> {
  if (!(await db.estado.get(CHAVE_RECALCULAR_NIVEIS))) return;
  const calculados = await niveisCalculados(hoje);
  await db.transaction("rw", db.estado, async () => {
    if (!(await db.estado.get(CHAVE_RECALCULAR_NIVEIS))) return;
    for (const [id, calculado] of Object.entries(calculados)) {
      const chave = chaveNivelAceito(id);
      if (ehNivel((await db.estado.get(chave))?.valor)) continue;
      const marca = (await db.estado.get(chaveMarcaAntiga(id)))?.valor;
      await db.estado.put({ chave, valor: ehNivel(marca) ? marca : calculado });
    }
    await db.estado.delete(CHAVE_RECALCULAR_NIVEIS);
  });
}

export interface AntesDaMudanca {
  nivel: number;
  agoraNao?: string;
  manter?: string;
  comemorar?: ComemorarNivel;
}

/**
 * Troca o aceito de `de` pra `para` (um passo), numa transação: só se o aceito ainda é `de` (toque duplo ou outra
 * mudança no meio devolvem null e nada muda). Apaga os silêncios do atributo; subindo, grava a comemoração pendente.
 */
async function mudarNivel(atributo: Id, de: number, para: number): Promise<AntesDaMudanca | null> {
  return db.transaction("rw", db.estado, async () => {
    const atual = (await db.estado.get(chaveNivelAceito(atributo)))?.valor;
    if ((ehNivel(atual) ? atual : 1) !== de || para < 1) return null;
    const agoraNao = (await db.estado.get(chaveAgoraNao(atributo)))?.valor;
    const manter = (await db.estado.get(chaveManter(atributo)))?.valor;
    const comemorar = (await db.estado.get(CHAVE_COMEMORAR_NIVEL))?.valor;
    await db.estado.put({ chave: chaveNivelAceito(atributo), valor: para });
    await db.estado.bulkDelete([chaveAgoraNao(atributo), chaveManter(atributo)]);
    if (para > de) await db.estado.put({ chave: CHAVE_COMEMORAR_NIVEL, valor: { atributo, nivel: para } });
    else if (ehComemorar(comemorar) && comemorar.atributo === atributo) await db.estado.delete(CHAVE_COMEMORAR_NIVEL);
    return {
      nivel: de,
      ...(ehData(agoraNao) ? { agoraNao } : {}),
      ...(ehData(manter) ? { manter } : {}),
      ...(ehComemorar(comemorar) ? { comemorar } : {}),
    };
  });
}

/** Desfaz `mudarNivel` pra `para`, se ele ainda é o aceito (uma mudança depois desta não é desfeita por engano). */
async function desfazerMudanca(atributo: Id, para: number, antes: AntesDaMudanca): Promise<void> {
  await db.transaction("rw", db.estado, async () => {
    if ((await db.estado.get(chaveNivelAceito(atributo)))?.valor !== para) return;
    await db.estado.put({ chave: chaveNivelAceito(atributo), valor: antes.nivel });
    if (antes.agoraNao !== undefined) await db.estado.put({ chave: chaveAgoraNao(atributo), valor: antes.agoraNao });
    if (antes.manter !== undefined) await db.estado.put({ chave: chaveManter(atributo), valor: antes.manter });
    if (antes.comemorar !== undefined) await db.estado.put({ chave: CHAVE_COMEMORAR_NIVEL, valor: antes.comemorar });
    else await db.estado.delete(CHAVE_COMEMORAR_NIVEL);
  });
}

/** Aceita `nivel` (só o seguinte ao aceito: nunca pula). Devolve o de antes (pro desfazer) ou null se nada mudou. */
export const aceitarNivel = (atributo: Id, nivel: number) => mudarNivel(atributo, nivel - 1, nivel);
export const desfazerAceite = (atributo: Id, nivel: number, antes: AntesDaMudanca) => desfazerMudanca(atributo, nivel, antes);
/** "Voltar pro Nv N": só um abaixo do aceito. Devolve o de antes ou null se nada mudou. */
export const voltarNivel = (atributo: Id, nivel: number) => mudarNivel(atributo, nivel + 1, nivel);
export const desfazerVolta = (atributo: Id, nivel: number, antes: AntesDaMudanca) => desfazerMudanca(atributo, nivel, antes);

/** A comemoração pendente foi vista: apaga, se ainda é a mesma. */
export async function comemoracaoVista(c: ComemorarNivel): Promise<void> {
  await db.transaction("rw", db.estado, async () => {
    const v = (await db.estado.get(CHAVE_COMEMORAR_NIVEL))?.valor;
    if (ehComemorar(v) && v.atributo === c.atributo && v.nivel === c.nivel) await db.estado.delete(CHAVE_COMEMORAR_NIVEL);
  });
}

type Silencio = "agoraNao" | "manter";
const chaveDoSilencio = (s: Silencio, atributo: Id) => (s === "agoraNao" ? chaveAgoraNao(atributo) : chaveManter(atributo));

/** "Agora não" (subir) ou "Manter" (voltar): grava hoje e devolve a data de antes (pro desfazer). */
export async function silenciarNivel(atributo: Id, hoje: string, s: Silencio): Promise<string | undefined> {
  const chave = chaveDoSilencio(s, atributo);
  return db.transaction("rw", db.estado, async () => {
    const antes = (await db.estado.get(chave))?.valor;
    await db.estado.put({ chave, valor: hoje });
    return ehData(antes) ? antes : undefined;
  });
}

/** Desfaz o silêncio de `em`, se ele ainda é o gravado. */
export async function desfazerSilencio(atributo: Id, em: string, antes: string | undefined, s: Silencio): Promise<void> {
  const chave = chaveDoSilencio(s, atributo);
  await db.transaction("rw", db.estado, async () => {
    if ((await db.estado.get(chave))?.valor !== em) return;
    if (antes === undefined) await db.estado.delete(chave);
    else await db.estado.put({ chave, valor: antes });
  });
}

export const adiarNivel = (atributo: Id, hoje: string) => silenciarNivel(atributo, hoje, "agoraNao");
export const desfazerAdiamento = (atributo: Id, em: string, antes: string | undefined) => desfazerSilencio(atributo, em, antes, "agoraNao");

/** Tentativas do recálculo antes de cair nos calculados (com a espera entre elas). */
export const RECALCULO = { tentativas: 3, esperaMs: 400 } as const;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Recalcula com novas tentativas. Se todas falharem, devolve os níveis calculados (sem gravar), pra a tela não ficar
 * em "carregando": a marca fica, e a próxima abertura tenta de novo.
 */
export async function recalcularOuCalculados(hoje: string, cfg: { tentativas: number; esperaMs: number } = RECALCULO): Promise<Record<Id, number> | null> {
  for (let i = 0; i < cfg.tentativas; i++) {
    try {
      await recalcularNiveisAceitos(hoje);
      return null;
    } catch (e) {
      console.error(e);
      if (i < cfg.tentativas - 1) await esperar(cfg.esperaMs);
    }
  }
  try {
    return await niveisCalculados(hoje);
  } catch (e) {
    console.error(e);
    return {}; // nem a conta deu: todo atributo no 1 (ainda melhor que a tela parada)
  }
}

/**
 * O estado dos níveis; indefinido enquanto carrega e enquanto a marca de recalcular está lá (este hook dispara o
 * recálculo). Se o recálculo falhar de vez, vale o calculado (sem gravar). Com `ativo` falso, não lê o banco.
 */
export function useEstadoNiveis(hoje: string, ativo = true): LidoNiveis | undefined {
  const lido = useLiveQuery(() => (ativo ? lerEstadoNiveis() : undefined), [ativo]);
  const pendente = lido?.pendente === true;
  const [reserva, setReserva] = useState<Record<Id, number> | null>(null);
  useEffect(() => {
    if (!pendente) return;
    let vivo = true;
    void recalcularOuCalculados(hoje).then((r) => {
      if (vivo && r) setReserva(r);
    });
    return () => {
      vivo = false;
    };
  }, [pendente, hoje]);
  return useMemo(() => {
    if (!lido) return undefined;
    if (!lido.pendente) return lido;
    return reserva ? { ...lido, aceitos: { ...reserva, ...lido.aceitos } } : undefined;
  }, [lido, reserva]);
}

/** O nível que vale de cada atributo do catálogo (a compra e a camada de produtos leem); indefinido enquanto carrega. */
export function useNiveisAceitos(hoje: string, ativo = true): Record<Id, number> | undefined {
  const e = useEstadoNiveis(hoje, ativo);
  return useMemo(() => (e ? niveisEfetivos(e) : undefined), [e]);
}
