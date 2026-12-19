// Academia renomeada no perfil (`PERFIL.academias.renomeadas`, id antigo → novo; revisão da E6). O id da academia é
// gravado em três lugares: a chave `academia` do estado (a atual), o prefixo das variantes escolhidas
// (`variante:<academia>:<prescrição>`, em dados/academia.ts) e o campo `academia` da sessão. O upgrade do banco
// (dados/banco.ts) e o restaurar do backup (medir/backup.ts) passam toda linha por aqui. Puro: sem banco, sem perfil.
//
// O mapa é indexado pelo resumo do id antigo (`resumoDoId`), não pelo id: o perfil mora num repositório público e o
// id antigo pode ser um nome que não deve aparecer em texto (o resumo não é segredo forte; só tira o nome do código).

type Mapa = Readonly<Record<string, string>> | undefined;

const CHAVE_ACADEMIA = "academia";
const PREFIXO_VARIANTE = "variante:";

/** Resumo curto de um id (FNV-1a de 32 bits, 8 dígitos hexadecimais): a chave de `academias.renomeadas`. */
export function resumoDoId(id: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const traduzir = (v: unknown, mapa: Mapa): unknown => {
  if (typeof v !== "string" || !mapa) return v;
  const k = resumoDoId(v);
  return Object.hasOwn(mapa, k) ? mapa[k] : v;
};

/** Linha do estado com o id novo: a academia atual e a chave das variantes. O resto passa igual. */
export function traduzirEstado<L extends { chave?: unknown; valor?: unknown }>(l: L, mapa: Mapa): L {
  const chave = l.chave;
  if (chave === CHAVE_ACADEMIA) return { ...l, valor: traduzir(l.valor, mapa) };
  if (typeof chave === "string" && chave.startsWith(PREFIXO_VARIANTE)) {
    const resto = chave.slice(PREFIXO_VARIANTE.length);
    const fim = resto.indexOf(":");
    if (fim > 0) {
      const academia = traduzir(resto.slice(0, fim), mapa) as string;
      return { ...l, chave: `${PREFIXO_VARIANTE}${academia}${resto.slice(fim)}` };
    }
  }
  return l;
}

/** Sessão com o id novo da academia. */
export function traduzirSessao<L extends { academia?: unknown }>(l: L, mapa: Mapa): L {
  return "academia" in l ? { ...l, academia: traduzir(l.academia, mapa) } : l;
}
