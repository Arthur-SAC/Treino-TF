// O dia de medir: o que falta hoje, o que foi adiado ou pulado e quando é a próxima. A data entra por parâmetro.
import { PERFIL, type IdMedida } from "@perfil";
import type { Vista } from "../catalogo/tipos";
import { db } from "../dados/banco";
import { gravarEstado, lerEstado } from "../dados/estado";
import { fotosDesde, VISTAS, type Foto } from "../dados/fotos";
import { medicoesDesde, type Medicao } from "../dados/medicoes";
import { somarDias } from "../rotina/data";
import { cicloVigente, DIA_DE_MEDIR_PADRAO, proximoDiaDeMedir, segundaDaSemana, ultimoDiaCompleto, type TipoMedir } from "./calendario";
import { ordemDaFita } from "./ordem";

export type Etapa = { etapa: "pesagem" } | { etapa: "fotos" } | { etapa: "fita"; medida: IdMedida };

/** `pesagemPulada`: "Sem balança hoje", gravado em `medir:<ciclo>` (vale só pra semana do ciclo). */
export interface FeitoMedir { pesagem: boolean; pesagemPulada: boolean; fotos: Vista[]; fita: IdMedida[]; pulados: IdMedida[]; fotosPuladas: boolean }

/**
 * `ciclo` = dia agendado da semana (chave do adiamento). `inicio` = desde quando fotos e fita contam (chave dos pulos):
 * o dia da completa em aberto ou, se o dia de medir foi trocado naquela semana, a segunda-feira dela.
 * `falhou` = o banco não respondeu: o app fica solto, mas ninguém sabe o que já foi medido.
 */
export type SituacaoMedir =
  | { status: "livre"; proximo: { tipo: TipoMedir; data: string }; adiadoAte?: string; falhou?: true }
  | {
      status: "pendente"; ciclo: string; inicio: string; tipo: TipoMedir; atrasado: boolean; podeAdiar: boolean;
      /** Só com `ignorarAdiamento`, enquanto o adiamento vale: ela abriu a medição por escolha. */
      adiadoAte?: string;
      feito: FeitoMedir; proxima: Etapa;
    };

export interface OpcoesSituacao { /** Quem adiou de manhã ainda pode medir no mesmo dia. */ ignorarAdiamento?: boolean }

interface Pulos { pulados: IdMedida[]; fotosPuladas: boolean; pesagemPulada?: boolean }

const CHAVE_DIA = "diaDeMedir";
const CHAVE_DESDE = "diaDeMedirDesde";
const chaveAdiamento = (ciclo: string) => `adiamento:${ciclo}`;
const chavePulos = (inicio: string) => `medir:${inicio}`;
/** "Medir amanhã cedo" depois da manhã: solta só aquele dia e não gasta o adiamento. */
const chaveLiberado = (hoje: string) => `liberado:${hoje}`;
const SEM_PULOS: Pulos = { pulados: [], fotosPuladas: false };

const PESO_CORPORAL = PERFIL.medidas.pesoCorporal;
const FITA = ordemDaFita(PERFIL.catalogo, PESO_CORPORAL);
const TABELAS = [db.estado, db.medicoes, db.fotos];

export function lerDiaDeMedir(): Promise<number> {
  return lerEstado(CHAVE_DIA, DIA_DE_MEDIR_PADRAO);
}

// ---- leitura
//
// Todas as consultas saem de uma vez no começo da transação, e o resto é conta. Encadear consultas com await
// dentro dela falha de vez em quando sob useLiveQuery (o Dexie perde a transação no meio: PrematureCommitError),
// e o hook leria esse erro como "livre", soltando a trava sem ela ter medido.

/** Cobre o ciclo (até 6 dias atrás), a completa em aberto (até um intervalo menos uma semana antes) e a segunda-feira dela. */
const ALCANCE_DIAS = PERFIL.metas.cadencia.fitaEFotosDias + 7;

interface Registros { estado: ReadonlyMap<string, unknown>; medicoes: Medicao[]; fotos: Foto[] }

async function lerRegistros(hoje: string): Promise<Registros> {
  const inicio = somarDias(hoje, -ALCANCE_DIAS);
  const [estado, medicoes, fotos] = await Promise.all([
    db.estado.where("chave").startsWithAnyOf(CHAVE_DIA, chaveAdiamento(""), chavePulos(""), chaveLiberado(hoje)).toArray(),
    medicoesDesde(inicio),
    fotosDesde(inicio),
  ]);
  return { estado: new Map(estado.map((e) => [e.chave, e.valor])), medicoes, fotos };
}

function feitoDesde(r: Registros, inicio: string, ciclo: string): FeitoMedir {
  const vistas = new Set(r.fotos.filter((f) => f.data >= inicio).map((f) => f.vista));
  const medidas = new Set(r.medicoes.filter((m) => m.data >= inicio).map((m) => m.medida));
  const { pulados, fotosPuladas } = (r.estado.get(chavePulos(inicio)) as Pulos | undefined) ?? SEM_PULOS;
  const doCiclo = r.estado.get(chavePulos(ciclo)) as Pulos | undefined;
  return {
    pesagem: r.medicoes.some((m) => m.medida === PESO_CORPORAL && m.data >= ciclo),
    pesagemPulada: doCiclo?.pesagemPulada === true,
    fotos: VISTAS.filter((v) => vistas.has(v)),
    fita: FITA.filter((id) => medidas.has(id)),
    pulados,
    fotosPuladas,
  };
}

/** O que falta das fotos e da fita, ou null se a medição completa está fechada. */
function faltaDoCompleto(f: FeitoMedir): Etapa | null {
  if (!f.fotosPuladas && f.fotos.length < VISTAS.length) return { etapa: "fotos" };
  const medida = FITA.find((id) => !f.fita.includes(id) && !f.pulados.includes(id));
  return medida === undefined ? null : { etapa: "fita", medida };
}

async function ler(hoje: string) {
  const r = await lerRegistros(hoje);
  const dia = (r.estado.get(CHAVE_DIA) as number | undefined) ?? DIA_DE_MEDIR_PADRAO;
  const desde = r.estado.get(CHAVE_DESDE) as string | undefined;
  const vigente = cicloVigente(hoje, dia, desde);
  const ciclo = (vigente ?? proximoDiaDeMedir(hoje, dia, desde)).data;
  const adiadoAte = r.estado.get(chaveAdiamento(ciclo)) as string | undefined;
  const liberadoHoje = r.estado.has(chaveLiberado(hoje));
  if (!vigente) return { dia, desde, ciclo, adiadoAte, liberadoHoje, vigente: null };

  // A completa que ficou pela metade continua aberta nas semanas seguintes, contada desde o dia dela. Se o dia de
  // medir foi trocado naquela semana, conta desde a segunda-feira: o que ela fez no dia antigo continua valendo.
  const completo = ultimoDiaCompleto(hoje, dia, desde);
  const inicioCompleto = completo !== null && desde === segundaDaSemana(completo) ? desde : completo;
  const feitoCompleto = inicioCompleto === null ? null : feitoDesde(r, inicioCompleto, ciclo);
  const falta = feitoCompleto && faltaDoCompleto(feitoCompleto);
  const aberta = inicioCompleto !== null && feitoCompleto !== null && falta !== null;
  const feito = aberta ? feitoCompleto : feitoDesde(r, ciclo, ciclo);
  const tipo: TipoMedir = aberta ? "completo" : "pesagem";
  const proxima: Etapa | null = feito.pesagem || feito.pesagemPulada ? falta : { etapa: "pesagem" };
  return { dia, desde, ciclo, adiadoAte, liberadoHoje, vigente: { inicio: aberta ? inicioCompleto : ciclo, tipo, feito, proxima } };
}

type Leitura = Awaited<ReturnType<typeof ler>>;

const lerJunto = (hoje: string): Promise<Leitura> => db.transaction("r", TABELAS, async () => ler(hoje));

/**
 * Pra trava e pras telas, solto hoje por "Medir amanhã cedo" é como adiado pra amanhã; o `adiadoAte` gravado
 * (o "1 vez") continua o mesmo, e `podeAdiar` só lê ele.
 */
function comLiberado(l: Leitura, hoje: string): Leitura {
  if (!l.liberadoHoje) return l;
  const amanha = somarDias(hoje, 1);
  return { ...l, adiadoAte: l.adiadoAte !== undefined && l.adiadoAte > amanha ? l.adiadoAte : amanha };
}

function proximaDe({ dia, desde, ciclo, adiadoAte, vigente }: Leitura, hoje: string): { tipo: TipoMedir; data: string } {
  if (!vigente) return proximoDiaDeMedir(hoje, dia, desde);
  const { tipo, proxima } = vigente;
  if (!proxima) return proximoDiaDeMedir(somarDias(hoje, 1), dia, desde);
  return { tipo, data: adiadoAte !== undefined && hoje < adiadoAte ? adiadoAte : ciclo };
}

export async function situacaoDoDia(hoje: string, { ignorarAdiamento = false }: OpcoesSituacao = {}): Promise<SituacaoMedir> {
  const gravada = await lerJunto(hoje);
  const leitura = comLiberado(gravada, hoje);
  const { ciclo, adiadoAte, vigente: v } = leitura;
  if (!v || !v.proxima) return { status: "livre", proximo: proximaDe(leitura, hoje) };
  if (!ignorarAdiamento && adiadoAte !== undefined && hoje < adiadoAte) {
    return { status: "livre", proximo: proximaDe(leitura, hoje), adiadoAte };
  }
  return {
    status: "pendente", ciclo, inicio: v.inicio, tipo: v.tipo, atrasado: hoje > ciclo, podeAdiar: gravada.adiadoAte === undefined,
    ...(adiadoAte !== undefined && hoje < adiadoAte ? { adiadoAte } : {}), feito: v.feito, proxima: v.proxima,
  };
}

/** A próxima que falta: pendente, o ciclo em aberto; adiada, a data do adiamento; concluída, conta a partir de amanhã. */
export async function proximaMedicao(hoje: string): Promise<{ tipo: TipoMedir; data: string }> {
  return proximaDe(comLiberado(await lerJunto(hoje), hoje), hoje);
}

// ---- gravação

/**
 * Troca o dia da semana sem refazer o que a semana já tem, sem perder uma completa em aberto, sem render outro
 * adiamento e sem pedir de novo a pesagem que ela pulou ("Sem balança hoje") nesta semana.
 */
export function gravarDiaDeMedir(dia: number, hoje: string): Promise<void> {
  return db.transaction("rw", TABELAS, async () => {
    const { dia: antigo, desde, ciclo, adiadoAte, vigente } = await ler(hoje);
    await gravarEstado(CHAVE_DIA, dia);
    // O mesmo dia não muda nada; e `desde` no futuro quer dizer que esta semana já foi concluída antes de outra troca.
    if (dia === antigo || (desde !== undefined && desde > hoje)) return;

    const segunda = segundaDaSemana(hoje);
    // Sem ciclo vigente, `desde` já é desta semana: fica igual, e a completa em aberto (se houver) segue contando dele.
    let novoDesde = segunda;
    if (vigente && !vigente.proxima && segundaDaSemana(ciclo) === segunda) {
      novoDesde = somarDias(segunda, 7);
    } else if (vigente?.tipo === "completo") {
      novoDesde = segundaDaSemana(vigente.inicio);
      const { pulados, fotosPuladas } = vigente.feito;
      // O pulo da pesagem fica na chave do ciclo dele; se a segunda for esse ciclo, ele não se perde.
      const chave = chavePulos(novoDesde);
      await gravarEstado(chave, { ...(await lerEstado(chave, SEM_PULOS)), pulados, fotosPuladas });
    }
    await gravarEstado(CHAVE_DESDE, novoDesde);
    const novo = (cicloVigente(hoje, dia, novoDesde) ?? proximoDiaDeMedir(hoje, dia, novoDesde)).data;
    const mesmaSemana = segundaDaSemana(novo) === segundaDaSemana(ciclo);

    // "Sem balança hoje" vale pra semana: vai junto pro ciclo novo da mesma semana, como o adiamento.
    if (vigente?.feito.pesagemPulada && mesmaSemana && novo !== ciclo) {
      const chave = chavePulos(novo);
      await gravarEstado(chave, { ...(await lerEstado(chave, SEM_PULOS)), pesagemPulada: true });
    }

    if (adiadoAte === undefined) return;
    // O "1 vez" vai junto pro ciclo novo da mesma semana; de outra semana, só se ele travaria antes da data adiada.
    if (mesmaSemana || (novo <= hoje && hoje < adiadoAte)) {
      await gravarEstado(chaveAdiamento(novo), adiadoAte);
    }
    // Com a mensal aberta de semana anterior, `novo` cai lá atrás; o dia novo desta semana também já foi adiado.
    const nestaSemana = proximoDiaDeMedir(segundaDaSemana(ciclo), dia).data;
    if (nestaSemana !== novo) await gravarEstado(chaveAdiamento(nestaSemana), adiadoAte);
  });
}

/** Adia pro dia seguinte, uma vez por ciclo; `false` se já tinha adiado. */
export function adiar(ciclo: string, hoje: string): Promise<boolean> {
  return db.transaction("rw", db.estado, async () => {
    const chave = chaveAdiamento(ciclo);
    if (await db.estado.get(chave)) return false;
    await gravarEstado(chave, somarDias(hoje, 1));
    return true;
  });
}

/** Depois da manhã, sem jejum: solta o app só hoje e pede de novo amanhã cedo, sem gastar o adiamento. */
export function medirAmanhaCedo(hoje: string): Promise<void> {
  return gravarEstado(chaveLiberado(hoje), true);
}

function mudarPulos(inicio: string, mudar: (p: Pulos) => Pulos): Promise<void> {
  return db.transaction("rw", db.estado, async () => {
    const chave = chavePulos(inicio);
    await gravarEstado(chave, mudar(await lerEstado(chave, SEM_PULOS)));
  });
}

const sem = (p: Pulos, medida: IdMedida) => p.pulados.filter((id) => id !== medida);

export const pularMedida = (inicio: string, medida: IdMedida) => mudarPulos(inicio, (p) => ({ ...p, pulados: [...sem(p, medida), medida] }));
export const despularMedida = (inicio: string, medida: IdMedida) => mudarPulos(inicio, (p) => ({ ...p, pulados: sem(p, medida) }));
export const pularFotos = (inicio: string) => mudarPulos(inicio, (p) => ({ ...p, fotosPuladas: true }));
export const despularFotos = (inicio: string) => mudarPulos(inicio, (p) => ({ ...p, fotosPuladas: false }));

/** "Sem balança hoje": só a pesagem desta semana, gravada no ciclo (não no `inicio` da completa). */
export const pularPesagem = (ciclo: string) => mudarPulos(ciclo, (p) => ({ ...p, pesagemPulada: true }));
export const despularPesagem = (ciclo: string) => mudarPulos(ciclo, (p) => ({ ...p, pesagemPulada: false }));
export async function pesagemPulada(ciclo: string): Promise<boolean> {
  return (await lerEstado<Pulos>(chavePulos(ciclo), SEM_PULOS)).pesagemPulada === true;
}
