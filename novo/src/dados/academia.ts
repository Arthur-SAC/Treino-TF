import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL } from "@perfil";
import type { Academia, Id } from "../catalogo";
import { db } from "./banco";
import { apagarEstado, gravarEstado } from "./estado";

/** Nome visível de cada academia (segmentado, nota "Na …:"). */
export const NOME_ACADEMIA: Readonly<Record<Academia, string>> = PERFIL.academias.nomes;

const CHAVE = "academia";
const prefixoVariante = (a: Academia) => `variante:${a}:`;

function ehAcademia(v: unknown): v is Academia {
  return typeof v === "string" && (PERFIL.academias.ids as readonly string[]).includes(v);
}

/** A academia atual; a academia padrão do perfil sem registro ou com valor inválido. */
export async function lerAcademia(): Promise<Academia> {
  const r = await db.estado.get(CHAVE);
  return ehAcademia(r?.valor) ? r.valor : PERFIL.academias.padrao;
}

export async function salvarAcademia(a: Academia): Promise<void> {
  await gravarEstado(CHAVE, a);
}

/** A academia atual; `undefined` enquanto carrega (pra não piscar o nome da padrão). */
export function useAcademia(): Academia | undefined {
  return useLiveQuery(lerAcademia, []);
}

/** Prescrição → exercício escolhido naquela academia. */
export async function lerVariantes(academia: Academia): Promise<Record<Id, Id>> {
  const p = prefixoVariante(academia);
  const out: Record<Id, Id> = {};
  for (const r of await db.estado.where("chave").startsWith(p).toArray()) {
    if (typeof r.valor === "string") out[r.chave.slice(p.length)] = r.valor;
  }
  return out;
}

/** Lembra a escolha naquela academia; escolher o exercício da própria prescrição apaga a chave. */
export async function salvarVariante(academia: Academia, prescricao: Id, escolhido: Id): Promise<void> {
  const chave = prefixoVariante(academia) + prescricao;
  if (escolhido === prescricao) await apagarEstado(chave);
  else await gravarEstado(chave, escolhido);
}

/**
 * As variantes da academia; `undefined` enquanto carrega, sem academia, e logo depois de trocar de
 * academia (o resultado vem carimbado, como o `useEstadoOuCarregando`).
 */
export function useVariantes(academia: Academia | undefined): Record<Id, Id> | undefined {
  const r = useLiveQuery(
    async () => (academia === undefined ? undefined : { academia, v: await lerVariantes(academia) }),
    [academia],
  );
  return r && r.academia === academia ? r.v : undefined;
}
