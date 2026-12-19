import type { Academia, Id } from "../catalogo";
import type { Serie, Sessao } from "../treino/tipos";
import { cargasPorExercicio, datasPorTreino, treinosPorSemana } from "../treino/agregados";
import { db } from "./banco";

function porPrescricaoEOrdem(a: Serie, b: Serie): number {
  return a.prescricao < b.prescricao ? -1 : a.prescricao > b.prescricao ? 1 : a.ordem - b.ordem;
}

/** Abre uma sessão (rascunho) e devolve o id. Duas chamadas criam duas sessões: o hook guarda a promessa. */
export async function criarSessao(treino: Id, data: string, academia: Academia, agora: number): Promise<number> {
  return db.sessoes.add({ treino, data, academia, inicioEm: agora });
}

/** A sessão aberta (sem `fimEm`) mais recente daquele treino, de qualquer data, com as séries. */
export async function rascunhoDoTreino(treino: Id): Promise<{ sessao: Sessao; series: Serie[] } | null> {
  return db.transaction("r", db.sessoes, db.series, async () => {
    const abertas = (await db.sessoes.where("treino").equals(treino).toArray()).filter((s) => s.fimEm === undefined);
    if (abertas.length === 0) return null;
    const sessao = abertas.reduce((a, b) => (b.inicioEm > a.inicioEm || (b.inicioEm === a.inicioEm && b.id! > a.id!) ? b : a));
    const series = (await db.series.where("sessaoId").equals(sessao.id!).toArray()).sort(porPrescricaoEOrdem);
    return { sessao, series };
  });
}

/** Todas as sessões sem `fimEm`, de qualquer treino e data. */
export async function sessoesAbertas(): Promise<Sessao[]> {
  return db.sessoes.filter((s) => s.fimEm === undefined).toArray();
}

/**
 * Grava a linha (sessão, prescrição, ordem): cria se não existe, senão muda só os campos dados.
 * `feitoEm: undefined` explícito desmarca. Numa transação, pra duas gravações quase juntas não duplicarem a linha.
 */
export async function gravarSerie(
  sessaoId: number,
  prescricao: Id,
  ordem: number,
  exercicio: Id,
  campos: Partial<Pick<Serie, "kg" | "reps" | "feitoEm">>,
): Promise<void> {
  await db.transaction("rw", db.series, async () => {
    const atual = await db.series.where("[sessaoId+prescricao+ordem]").equals([sessaoId, prescricao, ordem]).first();
    const linha: Serie = { ...(atual ?? { sessaoId, prescricao, ordem, kg: null, reps: null }), exercicio };
    if ("kg" in campos) linha.kg = campos.kg ?? null;
    if ("reps" in campos) linha.reps = campos.reps ?? null;
    if ("feitoEm" in campos) {
      if (campos.feitoEm === undefined) delete linha.feitoEm;
      else linha.feitoEm = campos.feitoEm;
    }
    await db.series.put(linha);
  });
}

/**
 * As séries não feitas daquela prescrição passam pro exercício `novo`, com kg/reps nulos (eram da outra
 * variante); as feitas ficam no exercício em que foram feitas. Devolve as linhas mudadas como estavam
 * antes, pro "Desfazer" regravar com `gravarSerie`.
 */
export async function trocarVarianteNaSessao(sessaoId: number, prescricao: Id, novo: Id): Promise<Serie[]> {
  return db.transaction("rw", db.series, async () => {
    const pendentes = (await db.series.where("sessaoId").equals(sessaoId).toArray())
      .filter((s) => s.prescricao === prescricao && s.feitoEm === undefined)
      .sort(porPrescricaoEOrdem);
    await db.series.bulkPut(pendentes.map((s) => ({ ...s, exercicio: novo, kg: null, reps: null })));
    return pendentes;
  });
}

/** Grava o fim. `false` se a sessão não existe (o Dexie não lança): quem conclui trata como falha. */
export async function concluirSessao(sessaoId: number, agora: number): Promise<boolean> {
  return (await db.sessoes.update(sessaoId, { fimEm: agora })) === 1;
}

export async function reabrirSessao(sessaoId: number): Promise<void> {
  await db.transaction("rw", db.sessoes, async () => {
    const s = await db.sessoes.get(sessaoId);
    if (!s) return;
    delete s.fimEm;
    await db.sessoes.put(s);
  });
}

/** Apaga a sessão e as séries dela. */
export async function descartarSessao(sessaoId: number): Promise<void> {
  await db.transaction("rw", db.sessoes, db.series, async () => {
    await db.series.where("sessaoId").equals(sessaoId).delete();
    await db.sessoes.delete(sessaoId);
  });
}

/**
 * As séries feitas do exercício na última sessão concluída (maior `fimEm` entre as que têm ao menos
 * uma série feita dele), na ordem. Rascunho e série não feita não contam. É por exercício: máquina e
 * barra nunca se misturam. `null` se nunca foi feito.
 */
export async function ultimaVez(exercicio: Id): Promise<{ kg: number; reps: number }[] | null> {
  return db.transaction("r", db.sessoes, db.series, async () => {
    const feitas = (await db.series.where("exercicio").equals(exercicio).toArray()).filter((s) => s.feitoEm !== undefined);
    if (feitas.length === 0) return null;
    const ids = [...new Set(feitas.map((s) => s.sessaoId))];
    const sessoes = (await db.sessoes.bulkGet(ids)).filter((s): s is Sessao => s?.fimEm !== undefined);
    if (sessoes.length === 0) return null;
    const ultima = sessoes.reduce((a, b) => (b.fimEm! > a.fimEm! ? b : a));
    return feitas
      .filter((s) => s.sessaoId === ultima.id)
      .sort(porPrescricaoEOrdem)
      .map((s) => ({ kg: s.kg as number, reps: s.reps as number }));
  });
}

/** Cargas e treinos por semana das sessões concluídas, lidos numa transação (entra no liveQuery do contexto). */
export async function dadosDeTreino(): Promise<{
  cargas: ReturnType<typeof cargasPorExercicio>;
  treinosPorSemana: Record<string, number>;
  datasPorTreino: ReturnType<typeof datasPorTreino>;
}> {
  return db.transaction("r", db.sessoes, db.series, async () => {
    const [sessoes, series] = await Promise.all([db.sessoes.toArray(), db.series.toArray()]);
    return { cargas: cargasPorExercicio(sessoes, series), treinosPorSemana: treinosPorSemana(sessoes, series), datasPorTreino: datasPorTreino(sessoes, series) };
  });
}
