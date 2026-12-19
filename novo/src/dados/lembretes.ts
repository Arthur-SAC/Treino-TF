import { useLiveQuery } from "dexie-react-hooks";
import { PADRAO_LEMBRETES, TIPOS_LEMBRETE, type ConfigLembrete, type ConfigLembretes, type TipoLembrete } from "../nativo/tipos";
import { HHMM } from "../rotina/data";
import { db } from "./banco";

// A configuração dos lembretes no banco (E6, Task 23; tabela `lembretes`, v5). Uma linha por tipo, só o que ela
// ajustou; a leitura mescla sobre PADRAO_LEMBRETES (o padrão do perfil, sem horas). A hora só existe na configuração
// quando ela ajustou à mão: "" (apagada) volta ao padrão, e o planejador nunca deduz o ajuste pela diferença do
// padrão (carry da Task 22). A mesma forma vale pro que se grava e pro backup (`LINHA_VALIDA` de medir/backup.ts).


const ehTipo = (id: unknown): id is TipoLembrete => (TIPOS_LEMBRETE as readonly unknown[]).includes(id);

/**
 * A forma de uma linha de `lembretes`: id "geral" ou um de TIPOS_LEMBRETE (a lista importada, nunca escrita de novo;
 * G6), `ligado` booleano, `hora` opcional "" ou HH:MM e `intervaloMin` opcional, número finito. Exatamente o que
 * `salvarConfigLembrete` aceita; o backup confere cada linha por aqui, nos dois sentidos.
 */
export function linhaDeLembreteValida(l: Record<string, unknown>): boolean {
  return (
    (l.id === "geral" || ehTipo(l.id)) &&
    typeof l.ligado === "boolean" &&
    (l.hora === undefined || (typeof l.hora === "string" && (l.hora === "" || HHMM.test(l.hora)))) &&
    (l.intervaloMin === undefined || (typeof l.intervaloMin === "number" && Number.isFinite(l.intervaloMin)))
  );
}

/** As linhas do banco sobre o padrão. Linha de forma torta (de um backup velho, de mão) não entra. */
export function mesclarConfig(linhas: readonly ConfigLembrete[]): ConfigLembretes {
  const porTipo = { ...PADRAO_LEMBRETES.porTipo };
  let geral = PADRAO_LEMBRETES.geral;
  for (const l of linhas) {
    if (!linhaDeLembreteValida(l as unknown as Record<string, unknown>)) continue;
    if (l.id === "geral") {
      geral = l.ligado;
      continue;
    }
    const intervaloMin = l.intervaloMin ?? PADRAO_LEMBRETES.porTipo[l.id].intervaloMin;
    porTipo[l.id] = {
      ligado: l.ligado,
      ...(l.hora ? { hora: l.hora } : {}),
      ...(intervaloMin !== undefined ? { intervaloMin } : {}),
    };
  }
  return { geral, porTipo };
}

export async function lerConfigLembretes(): Promise<ConfigLembretes> {
  return mesclarConfig(await db.lembretes.toArray());
}

/** Grava a linha como veio (sem campo indefinido, pra o backup levar só JSON). Linha torta lança e não grava. */
export async function salvarConfigLembrete(c: ConfigLembrete): Promise<void> {
  const linha: ConfigLembrete = {
    id: c.id,
    ligado: c.ligado,
    ...(c.hora !== undefined ? { hora: c.hora } : {}),
    ...(c.intervaloMin !== undefined ? { intervaloMin: c.intervaloMin } : {}),
  };
  if (!linhaDeLembreteValida(linha as unknown as Record<string, unknown>)) throw new Error(`Lembrete com forma inválida: ${JSON.stringify(c)}`);
  await db.lembretes.put(linha);
}

/** A configuração mesclada, reativa; `undefined` enquanto carrega. */
export function useConfigLembretes(): ConfigLembretes | undefined {
  return useLiveQuery(lerConfigLembretes, []);
}
