import type { Table } from "dexie";
import { db } from "../dados/banco";
import { PERFIL } from "@perfil";
import { traduzirEstado, traduzirSessao } from "../dados/academias-renomeadas";
import { CHAVE_COMEMORAR_NIVEL, CHAVE_RECALCULAR_NIVEIS, PREFIXO_MARCA_ANTIGA, PREFIXO_NIVEL_ACEITO, VERSAO_BANCO_NIVEL_ACEITO } from "../dados/chaves-nivel";
import { VISTAS } from "../dados/fotos";
import { linhaDeLembreteValida } from "../dados/lembretes";
import { semearPartida } from "../dados/medicoes";
import { pedirArmazenamentoPersistente } from "../dados/armazenamento";
import { ehData } from "../rotina/data";
import { base64ParaBytes, bytesParaBase64, cifrar, decifrar } from "./cifra";

// Backup local cifrado: a única cópia dos dados dela fora do celular. Cobre todas as tabelas de `db.tables`
// (tabela nova de outra entrega entra sozinha; a dona só acrescenta o rótulo em ROTULO_TABELA) e qualquer Blob,
// em qualquer campo. Restaurar valida tudo antes de abrir a transação; dentro dela, só Dexie.

export type TipoErroBackup = "formato" | "senha" | "versao" | "dados";

const MENSAGEM_ERRO: Record<TipoErroBackup, string> = {
  formato: "Esse arquivo não é um backup deste app.",
  senha: "Senha errada ou arquivo danificado.",
  versao: "Esse backup é de uma versão mais nova do app. Atualize o app e tente de novo.",
  dados: "Há dados que o app não consegue salvar no backup. Nada foi gerado.",
};

export class ErroBackup extends Error {
  tipo: TipoErroBackup;
  constructor(tipo: TipoErroBackup) {
    super(MENSAGEM_ERRO[tipo]);
    this.name = "ErroBackup";
    this.tipo = tipo;
  }
}

export interface ConteudoBackup {
  formato: 1;
  criadoEm: string; // AAAA-MM-DD
  versaoBanco: number;
  tabelas: Record<string, unknown[]>;
}

/** `noBackup`: as linhas que vão entrar (sem duplicatas e sem as ilegíveis); `descartadas`: as ilegíveis, que ficam de fora. */
export interface LinhaResumo { tabela: string; rotulo: string; noBackup: number; aqui: number; descartadas: number }

/** Rótulo visível de cada tabela no resumo do restaurar (nunca casa com `expoe`). */
export const ROTULO_TABELA: Record<string, string> = {
  medicoes: "Medições",
  fotos: "Fotos",
  marcacoes: "Itens marcados",
  declaracoes: "Níveis declarados",
  estado: "Ajustes",
  sessoes: "Treinos",
  series: "Séries",
  comprados: "Compras marcadas",
  imagensMural: "Imagens do mural",
  lembretes: "Lembretes",
};

export const rotuloDaTabela = (nome: string) => ROTULO_TABELA[nome] ?? `Outros dados (${nome})`;

/** Envelope: só diz que é deste app e de quando; o resto vai cifrado. */
const APP = "treino-novo";

type Linha = Record<string, unknown>;

function ehObjetoSimples(v: unknown): v is Linha {
  if (typeof v !== "object" || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

const ehTexto = (v: unknown) => typeof v === "string" && v.length > 0;
const ehSemana = (v: unknown) => typeof v === "string" && /^\d{4}-W\d{2}$/.test(v);
const ehNumero = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const ehInteiro = (v: unknown) => Number.isInteger(v);
const opcional = (v: unknown, teste: (v: unknown) => boolean) => v === undefined || teste(v);
const numeroOuNulo = (v: unknown) => v === null || ehNumero(v);

/**
 * Todo Blob, em qualquer campo, vira `{ __blob: base64, tipo }`. Um de cada vez (nada de `Promise.all`):
 * com muitas fotos, converter todas juntas multiplica a memória. Fora de transação: `arrayBuffer()` a fecharia.
 * Fora Blob, só valores de JSON: objeto que não é simples (Date, Map, ArrayBuffer…) ou número não finito lança,
 * porque o JSON os trocaria por outra coisa em silêncio. Tabela nova guarda só isso.
 */
export async function serializarValor(v: unknown): Promise<unknown> {
  if (v instanceof Blob) return { __blob: bytesParaBase64(new Uint8Array(await v.arrayBuffer())), tipo: v.type };
  if (Array.isArray(v)) {
    const r: unknown[] = [];
    for (const x of v) r.push(await serializarValor(x));
    return r;
  }
  if (ehObjetoSimples(v)) {
    const r: Linha = {};
    for (const [k, x] of Object.entries(v)) r[k] = await serializarValor(x);
    return r;
  }
  if ((typeof v === "number" && !Number.isFinite(v)) || (v !== null && ["object", "function", "symbol", "bigint"].includes(typeof v))) {
    throw new Error(`Valor que o backup não sabe guardar: ${Object.prototype.toString.call(v)}`);
  }
  return v;
}

/** O inverso de `serializarValor`. Lança se o base64 de um Blob não é base64. */
export function desserializarValor(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(desserializarValor);
  if (ehObjetoSimples(v)) {
    const chaves = Object.keys(v);
    if (typeof v.__blob === "string" && chaves.every((k) => k === "__blob" || k === "tipo")) {
      return new Blob([base64ParaBytes(v.__blob)], { type: typeof v.tipo === "string" ? v.tipo : "" });
    }
    return Object.fromEntries(chaves.map((k) => [k, desserializarValor(v[k])]));
  }
  return v;
}

/** Lê tudo numa transação só (retrato coerente). Serializar fica fora dela. */
function lerTabelas(): Promise<Record<string, unknown[]>> {
  return db.transaction("r", db.tables, async () => {
    const r: Record<string, unknown[]> = {};
    for (const t of db.tables) r[t.name] = await t.toArray();
    return r;
  });
}

/** Serializa tabela por tabela, soltando a crua assim que a convertida fica pronta. */
async function serializarTabelas(criadoEm: string, cruas: Record<string, unknown[]>): Promise<ConteudoBackup> {
  const tabelas: Record<string, unknown[]> = {};
  for (const nome of Object.keys(cruas)) {
    tabelas[nome] = (await serializarValor(cruas[nome])) as unknown[];
    delete cruas[nome];
  }
  return { formato: 1, criadoEm, versaoBanco: db.verno, tabelas };
}

export async function montarBackup(criadoEm: string): Promise<ConteudoBackup> {
  return serializarTabelas(criadoEm, await lerTabelas());
}

/** Linhas que ficaram fora do arquivo gerado, por tabela (só as com `n > 0`). */
export interface Deixada { tabela: string; rotulo: string; n: number }

/**
 * Gera sempre que der: cada linha passa pela MESMA conferência da restauração e é serializada sozinha; a que
 * não passa ou não dá pra ler (foto cujo `arrayBuffer()` rejeita, valor que o JSON trocaria) fica de fora e é
 * contada em `deixadas`, em vez de bloquear o backup do resto. `ErroBackup("dados")` só quando não dá pra gerar
 * nada (montar o texto ou cifrar falha, por exemplo por tamanho).
 */
export async function gerarArquivoDeBackup(criadoEm: string, senha: string): Promise<{ nome: string; blob: Blob; deixadas: Deixada[] }> {
  const deixadas: Deixada[] = [];
  let json: string | undefined;
  {
    const cruas = await lerTabelas();
    const tabelas: Record<string, unknown[]> = {};
    for (const t of db.tables) {
      const serializadas: unknown[] = [];
      let n = 0;
      for (const l of cruas[t.name] ?? []) {
        if (!linhaValida(t, l)) {
          n++;
          continue;
        }
        try {
          serializadas.push(await serializarValor(l));
        } catch {
          n++;
        }
      }
      tabelas[t.name] = serializadas;
      delete cruas[t.name]; // solta a crua assim que a convertida fica pronta
      if (n > 0) deixadas.push({ tabela: t.name, rotulo: rotuloDaTabela(t.name), n });
    }
    try {
      json = JSON.stringify({ formato: 1, criadoEm, versaoBanco: db.verno, tabelas } satisfies ConteudoBackup);
    } catch {
      throw new ErroBackup("dados");
    }
  } // `tabelas` (as fotos em base64) sai de escopo antes de cifrar
  let dados: string | undefined;
  let texto: string;
  try {
    dados = await cifrar(json, senha);
    json = undefined;
    texto = JSON.stringify({ app: APP, formato: 1, criadoEm, dados });
    dados = undefined;
  } catch {
    throw new ErroBackup("dados");
  }
  // .txt e text/plain: o Chrome do Android só abre a folha de compartilhar com tipo que ele conhece.
  // A leitura não olha a extensão: vale o envelope.
  return { nome: `treino-${criadoEm}.txt`, blob: new Blob([texto], { type: "text/plain" }), deixadas };
}

/** Estrutura do conteúdo decifrado e versão do banco. Não olha as linhas (isso é do `restaurarBackup`). */
function conferirConteudo(c: unknown): ConteudoBackup {
  if (
    !ehObjetoSimples(c) || c.formato !== 1 || !ehData(c.criadoEm) || !ehInteiro(c.versaoBanco) || (c.versaoBanco as number) < 1 ||
    !ehObjetoSimples(c.tabelas) || !Object.values(c.tabelas).every(Array.isArray)
  ) {
    throw new ErroBackup("formato");
  }
  if ((c.versaoBanco as number) > db.verno) throw new ErroBackup("versao");
  return c as unknown as ConteudoBackup;
}

export async function lerArquivoDeBackup(texto: string, senha: string): Promise<ConteudoBackup> {
  let env: unknown;
  try {
    env = JSON.parse(texto);
  } catch {
    throw new ErroBackup("formato");
  }
  if (!ehObjetoSimples(env) || env.app !== APP || env.formato !== 1 || typeof env.dados !== "string") throw new ErroBackup("formato");
  let claro: string;
  try {
    claro = await decifrar(env.dados, senha);
  } catch {
    throw new ErroBackup("senha");
  }
  let c: unknown;
  try {
    c = JSON.parse(claro);
  } catch {
    throw new ErroBackup("formato");
  }
  return conferirConteudo(c);
}

/** Tabela do arquivo sem nenhuma linha legível: não é restaurada, a daqui fica como está. */
export interface NaoRestaurada { tabela: string; rotulo: string; descartadas: number }

/** Lança `"formato"`/`"versao"` se o conteúdo não é backup, antes de qualquer contagem. */
export async function resumirSubstituicao(
  c: ConteudoBackup,
): Promise<{ linhas: LinhaResumo[]; ignoradas: string[]; naoRestauradas: NaoRestaurada[]; criadoEm: string }> {
  const p = prepararRestauracao(c);
  const linhas: LinhaResumo[] = [];
  for (const [nome, validas] of p.tabelas) {
    const descartadas = p.descartadas.get(nome) ?? 0;
    linhas.push({ tabela: nome, rotulo: rotuloDaTabela(nome), noBackup: validas.length, aqui: await db.table(nome).count(), descartadas });
  }
  const naoRestauradas = p.naoRestauradas.map(({ tabela, descartadas }) => ({ tabela, rotulo: rotuloDaTabela(tabela), descartadas }));
  return { linhas, ignoradas: tabelasIgnoradas(c), naoRestauradas, criadoEm: c.criadoEm };
}

function tabelasIgnoradas(c: ConteudoBackup): string[] {
  const existentes = new Set(db.tables.map((t) => t.name));
  return Object.keys(c.tabelas).filter((n) => !existentes.has(n));
}

/** Estrutura mínima de cada linha das tabelas conhecidas. Tabela sem entrada aqui só passa pela chave primária. */
const LINHA_VALIDA: Record<string, (l: Linha) => boolean> = {
  marcacoes: (l) => ehTexto(l.id) && ehTexto(l.itemId) && ehData(l.data),
  declaracoes: (l) => ehTexto(l.criterioId) && ehData(l.em),
  estado: (l) => ehTexto(l.chave),
  sessoes: (l) => ehTexto(l.treino) && ehData(l.data) && ehTexto(l.academia) && ehNumero(l.inicioEm) && opcional(l.fimEm, ehNumero),
  series: (l) =>
    ehInteiro(l.sessaoId) && ehTexto(l.prescricao) && ehTexto(l.exercicio) && ehInteiro(l.ordem) && numeroOuNulo(l.kg) &&
    numeroOuNulo(l.reps) && opcional(l.feitoEm, ehNumero),
  medicoes: (l) => ehTexto(l.medida) && ehNumero(l.valor) && ehData(l.data),
  fotos: (l) => ehData(l.data) && (VISTAS as unknown[]).includes(l.vista) && l.blob instanceof Blob,
  comprados: (l) =>
    ehTexto(l.produto) && ehSemana(l.semana) && l.id === `${l.produto}@${l.semana}` && ehData(l.em) && ehNumero(l.valor) &&
    (l.pulado === undefined || l.pulado === true),
  imagensMural: (l) => ehTexto(l.mural) && ehData(l.em) && l.blob instanceof Blob,
  // E6: a mesma forma que salvarConfigLembrete grava (id "geral" ou de TIPOS_LEMBRETE, importada; G6).
  lembretes: linhaDeLembreteValida,
};

/** Chave primária: autoincremento aceita ausente ou inteiro; chave de texto/número tem que existir. */
function chaveValida(t: Table, l: Linha): boolean {
  const { keyPath, auto } = t.schema.primKey;
  if (typeof keyPath !== "string") return true;
  const v = l[keyPath];
  return auto ? opcional(v, ehInteiro) : typeof v === "string" || ehNumero(v);
}

function linhaValida(t: Table, l: unknown): l is Linha {
  const valida = LINHA_VALIDA[t.name];
  return ehObjetoSimples(l) && chaveValida(t, l) && (!valida || valida(l));
}

/**
 * Um valor por medida por dia, uma foto por vista por dia (como gravam `gravarMedicao` e `gravarFoto`)
 * e uma série por (sessão, prescrição, ordem), como grava `gravarSerie`.
 */
const CHAVE_UNICA: Record<string, (l: Linha) => string> = {
  medicoes: (l) => JSON.stringify([l.medida, l.data]),
  fotos: (l) => JSON.stringify([l.data, l.vista]),
  series: (l) => JSON.stringify([l.sessaoId, l.prescricao, l.ordem]),
};

/** Fica a de maior `id` por chave (no empate, a última do arquivo). Linha sem chave (`null`) fica sempre. */
function ficaMaiorId(linhas: Linha[], chave: (l: Linha) => string | null): Linha[] {
  const id = (l: Linha) => (typeof l.id === "number" ? l.id : -Infinity);
  const unicas = new Map<string, Linha>();
  const semChave: Linha[] = [];
  for (const l of linhas) {
    const k = chave(l);
    if (k === null) {
      semChave.push(l);
      continue;
    }
    const atual = unicas.get(k);
    if (!atual || id(l) >= id(atual)) unicas.set(k, l);
  }
  return [...unicas.values(), ...semChave];
}

/** Chave primária repetida (o `bulkPut` guardaria a última) e chave única repetida. */
function semDuplicatas(t: Table, linhas: Linha[]): Linha[] {
  const { keyPath } = t.schema.primKey;
  let r = linhas;
  if (typeof keyPath === "string") r = ficaMaiorId(r, (l) => (l[keyPath] === undefined ? null : JSON.stringify(l[keyPath])));
  const chave = CHAVE_UNICA[t.name];
  return chave ? ficaMaiorId(r, chave) : r;
}

interface Preparado {
  tabelas: Map<string, Linha[]>;
  descartadas: Map<string, number>;
  naoRestauradas: { tabela: string; descartadas: number }[];
}

/** Backup de antes de a academia ser renomeada no perfil entra com o id novo (a mesma tradução do upgrade v6). */
function traduzirAcademia(tabela: string, l: Linha): Linha {
  const mapa = PERFIL.academias.renomeadas;
  if (tabela === "estado") return traduzirEstado(l, mapa);
  if (tabela === "sessoes") return traduzirSessao(l, mapa);
  return l;
}

/** O resumo e o restaurar do mesmo conteúdo usam a mesma preparação (os Blobs não são refeitos). */
const PREPARADOS = new WeakMap<ConteudoBackup, Preparado>();

/**
 * Tudo o que pode falhar antes de tocar no banco. O que não é backup (estrutura, versão) lança; linha ilegível
 * (forma errada ou imagem que não decodifica) fica de fora e é contada, e o resto entra.
 */
function prepararRestauracao(c: ConteudoBackup): Preparado {
  const pronto = PREPARADOS.get(c);
  if (pronto) return pronto;
  conferirConteudo(c);
  const p: Preparado = { tabelas: new Map(), descartadas: new Map(), naoRestauradas: [] };
  for (const t of db.tables) {
    if (!Object.hasOwn(c.tabelas, t.name)) continue;
    const validas: Linha[] = [];
    let descartadas = 0;
    for (const bruta of c.tabelas[t.name]) {
      let l: unknown;
      try {
        l = desserializarValor(bruta);
      } catch {
        descartadas++;
        continue;
      }
      if (linhaValida(t, l)) validas.push(l);
      else descartadas++;
    }
    // Nenhuma linha legível (e alguma ilegível): restaurar zeraria a tabela daqui. Fica como ausente.
    // Tabela vazia de verdade (0 e 0) substitui, como as outras.
    if (validas.length === 0 && descartadas > 0) {
      p.naoRestauradas.push({ tabela: t.name, descartadas });
      continue;
    }
    p.tabelas.set(t.name, semDuplicatas(t, validas.map((l) => traduzirAcademia(t.name, l))));
    p.descartadas.set(t.name, descartadas);
  }
  PREPARADOS.set(c, p);
  return p;
}

/**
 * Numa transação única, limpa e repõe só as tabelas que o backup traz e o banco tem: tabela do banco ausente
 * no backup fica intacta; tabela do backup ausente no banco é ignorada; linha ilegível fica de fora (o resumo
 * conta) e tabela só com linhas ilegíveis fica intacta (`naoRestauradas`). Falha no meio não muda nada.
 * O restaurado conta como backup feito na data do arquivo (`ultimoBackupEm`).
 */
export async function restaurarBackup(c: ConteudoBackup): Promise<void> {
  const { tabelas } = prepararRestauracao(c);
  await db.transaction("rw", db.tables, async () => {
    for (const [nome, linhas] of tabelas) {
      const t = db.table(nome);
      await t.clear();
      await t.bulkPut(linhas);
    }
    await db.estado.put({ chave: "ultimoBackupEm", valor: c.criadoEm });
    // O aceito que estava neste celular não vale pros dados de lá. Recalcula (a mesma marca do upgrade v7, com a mesma
    // regra) quando o backup é de antes do nível aceito (v6 ou menos) ou quando os ajustes dele não entraram (tabela
    // ausente ou só com linhas ilegíveis, em `naoRestauradas`): aí a marca d'água antiga daqui também sai, porque é a
    // história deste celular. Backup da v7 em diante com os ajustes traz o aceito (ausente = 1, como no app).
    const semAjustes = !tabelas.has("estado");
    if (c.versaoBanco < VERSAO_BANCO_NIVEL_ACEITO || semAjustes) {
      await db.estado.where("chave").startsWith(PREFIXO_NIVEL_ACEITO).delete();
      await db.estado.delete(CHAVE_COMEMORAR_NIVEL);
      if (semAjustes) await db.estado.where("chave").startsWith(PREFIXO_MARCA_ANTIGA).delete();
      await db.estado.put({ chave: CHAVE_RECALCULAR_NIVEIS, valor: true });
    }
  });
  // Fora da transação. Os dados já voltaram: se a semente falhar, a abertura do app a refaz
  // (e `contextoAvaliacao` cobre a partida ausente), então não vira erro do restaurar.
  await semearPartida().catch((e: unknown) => console.error(e));
  // Celular novo: os dados restaurados também não podem ser limpos pelo navegador.
  void pedirArmazenamentoPersistente();
}
