// Varredura do código pra o teste de fronteira: o motor (novo/src fora de perfil/) não cita nada do perfil.
// Usada aqui e nas tasks seguintes da entrega Perfil; só node:fs/node:path, sem ler o perfil.
import { readdirSync } from "node:fs";
import { join, posix, relative } from "node:path";
import type { Perfil } from "@/catalogo/perfil";

/** Raiz do repositório (com barras do sistema). */
export const RAIZ = join(__dirname, "../../..");

const SRC = join(RAIZ, "novo/src");
const TESTES = join(RAIZ, "novo/tests");
const comBarra = (f: string) => f.replaceAll("\\", "/");

function listar(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(join(dir, e.name)) : [join(dir, e.name)]));
}
const ehCodigo = (f: string) => /\.tsx?$/.test(f);

/** novo/src/**\/*.{ts,tsx} fora de novo/src/perfil/ (caminhos absolutos). */
export function arquivosDoMotor(): string[] {
  return listar(SRC).filter((f) => ehCodigo(f) && !comBarra(relative(SRC, f)).startsWith("perfil/"));
}

/** novo/tests/**\/*.{ts,tsx} fora de novo/tests/perfil/. */
export function arquivosDeTesteDoMotor(): string[] {
  return listar(TESTES).filter((f) => {
    const r = comBarra(relative(RAIZ, f));
    return ehCodigo(f) && !r.startsWith("novo/tests/perfil/");
  });
}

// ─── imports ────────────────────────────────────────────────────────────────

/** O que o motor pode importar de "@perfil". */
const PERMITIDOS_DO_PERFIL = new Set(["PERFIL", "Academia", "Grupo", "IdMedida", "Cor", "Periodo"]);

// import/export … from "x" (cláusula de nomes, padrão, * as, type), em uma ou várias linhas.
const DE_FROM = /^[ \t]*(?:import|export)\s+(?:type\s+)?((?:[\w$]+\s*,\s*)?(?:\{[^}]*\}|\*(?:\s+as\s+[\w$]+)?|[\w$]+))\s+from\s*(["'])([^"'\n]+)\2;?/gm;
const SO_IMPORT = /^[ \t]*import\s*(["'])([^"'\n]+)\1;?/gm; // import "x";
// import("x") e as portas do Vitest que carregam módulo (vi.mock, vi.doMock, vi.importActual, …), com o mesmo caminho.
const CHAMADA = /(?<![\w$.])(?:import|vi\.(?:mock|doMock|unmock|doUnmock|importActual|importMock))\s*(?:<[^>()]*>)?\s*\(\s*(["'])([^"'\n]+)\1/g;

/** Pra onde o especificador aponta, relativo à raiz ("novo/src/…"); `undefined` se é pacote. */
function resolver(spec: string, arquivo: string): string | undefined {
  if (spec.startsWith("./") || spec.startsWith("../")) return posix.normalize(posix.join(posix.dirname(comBarra(arquivo)), spec));
  if (spec.startsWith("@/")) return posix.join("novo/src", spec.slice(2));
  return undefined;
}

/** Nomes da cláusula de import/export (sem `type`, com o nome original de `x as y`). */
function nomesDaClausula(clausula: string): string[] {
  const nomes: string[] = [];
  const chaves = /\{([^}]*)\}/.exec(clausula);
  const fora = clausula.replace(/\{[^}]*\}/, "").replace(/,/g, " ").trim();
  if (/^\*/.test(fora)) nomes.push("*");
  else if (fora) nomes.push(`default (${fora})`);
  for (const parte of chaves?.[1].split(",") ?? []) {
    const nome = parte.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0].trim();
    if (nome) nomes.push(nome);
  }
  return nomes;
}

/**
 * Especificadores que apontam pra dentro de novo/src/perfil/ (resolvidos contra `arquivo`, relativo à raiz),
 * qualquer "@perfil/…", e nomes importados de "@perfil" fora da lista (formato `"@perfil": <nome>`).
 */
export function importsProibidos(texto: string, arquivo: string): string[] {
  const achados: string[] = [];
  const conferir = (spec: string, clausula?: string) => {
    if (spec === "@perfil") {
      if (clausula === undefined) achados.push('"@perfil": *');
      else for (const n of nomesDaClausula(clausula)) if (!PERMITIDOS_DO_PERFIL.has(n)) achados.push(`"@perfil": ${n}`);
      return;
    }
    if (spec.startsWith("@perfil/")) return void achados.push(spec);
    const alvo = resolver(spec, arquivo);
    if (alvo !== undefined && (alvo === "novo/src/perfil" || alvo.startsWith("novo/src/perfil/"))) achados.push(spec);
  };
  for (const m of texto.matchAll(DE_FROM)) conferir(m[3], m[1]);
  for (const m of texto.matchAll(SO_IMPORT)) conferir(m[2]);
  for (const m of texto.matchAll(CHAMADA)) conferir(m[2]);
  return achados;
}

// ─── leitura do código ──────────────────────────────────────────────────────

interface Lido {
  codigo: string; // sem comentários e sem imports; conteúdo de string e de template trocado por espaço (`${…}` fica)
  literais: string[][]; // cada string = [conteúdo]; cada template = seus pedaços de texto
}

const PALAVRAS_ANTES_DE_REGEX = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await"]);

function regexPermitida(antes: string): boolean {
  const t = antes.trimEnd();
  if (t === "") return true;
  const c = t[t.length - 1];
  if (/[\w$]/.test(c)) return PALAVRAS_ANTES_DE_REGEX.has(/[\w$]+$/.exec(t)![0]);
  return !/[)\]}]/.test(c);
}

const mascara = (s: string) => s.replace(/[^\n]/g, " ");

/** Lê `t` a partir de `i` até o fim (ou até o `}` que fecha um `${`, se `dentroDeTemplate`). */
function ler(t: string, i: number, lido: Lido, dentroDeTemplate: boolean): number {
  let profundidade = 0;
  while (i < t.length) {
    const c = t[i];
    const d = t[i + 1];
    if (c === "/" && d === "/") {
      const fim = t.indexOf("\n", i);
      i = fim === -1 ? t.length : fim;
    } else if (c === "/" && d === "*") {
      const fim = t.indexOf("*/", i + 2);
      const ate = fim === -1 ? t.length : fim + 2;
      lido.codigo += t.slice(i, ate).replace(/[^\n]/g, "");
      i = ate;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < t.length && t[j] !== c && t[j] !== "\n") j += t[j] === "\\" ? 2 : 1;
      const conteudo = t.slice(i + 1, j);
      lido.literais.push([conteudo]);
      lido.codigo += c + mascara(conteudo) + c;
      i = j + 1;
    } else if (c === "`") {
      const pedacos: string[] = [];
      lido.literais.push(pedacos);
      lido.codigo += "`";
      let j = i + 1;
      let pedaco = "";
      while (j < t.length && t[j] !== "`") {
        if (t[j] === "\\") {
          pedaco += t.slice(j, j + 2);
          j += 2;
        } else if (t[j] === "$" && t[j + 1] === "{") {
          pedacos.push(pedaco);
          lido.codigo += mascara(pedaco) + "${";
          pedaco = "";
          j = ler(t, j + 2, lido, true);
          lido.codigo += "}";
        } else pedaco += t[j++];
      }
      pedacos.push(pedaco);
      lido.codigo += mascara(pedaco) + "`";
      i = j + 1;
    } else if (c === "/" && d !== ">" && t[i - 1] !== "<" && regexPermitida(lido.codigo)) {
      let j = i + 1;
      let classe = false;
      while (j < t.length && t[j] !== "\n" && (classe || t[j] !== "/")) {
        if (t[j] === "\\") j++;
        else if (t[j] === "[") classe = true;
        else if (t[j] === "]") classe = false;
        j++;
      }
      j++;
      while (j < t.length && /[a-z]/.test(t[j])) j++;
      lido.codigo += mascara(t.slice(i, j));
      i = j;
    } else {
      if (dentroDeTemplate && c === "{") profundidade++;
      if (dentroDeTemplate && c === "}") {
        if (profundidade === 0) return i + 1;
        profundidade--;
      }
      lido.codigo += c;
      i++;
    }
  }
  return i;
}

function lerCodigo(texto: string): Lido {
  // 1. sem as linhas de import/export … from "…" (e import "…"), e sem o caminho de import("…") e das portas do
  //    Vitest (vi.mock("@capacitor/core") é caminho de módulo, não id; E6, Task 23)
  const semImports = texto
    .replace(DE_FROM, (m) => m.replace(/[^\n]/g, ""))
    .replace(SO_IMPORT, (m) => m.replace(/[^\n]/g, ""))
    .replace(CHAMADA, (m, aspa: string, caminho: string) => m.replace(`${aspa}${caminho}${aspa}`, `${aspa}${aspa}`));
  const lido: Lido = { codigo: "", literais: [] };
  ler(semImports, 0, lido, false);
  return lido;
}

// ─── ids e nomes ────────────────────────────────────────────────────────────

/**
 * As chaves e prefixos de `estado` do contrato, as tabelas do Dexie, os `alvo.tipo`, os `RegraCalculada.tipo`,
 * os segmentos de rota e a API do motor: palavras do motor que um perfil pode usar como id sem ser acusado.
 * "sono" e "gravar" também são ids dela (risco aceito, a revisão manual cobre; P4). Da E5 (F1), os momentos do cardápio
 * "cafe", "almoco", "lanche", "jantar" e "sobremesa" também (itens e refeições dela): mesmo risco aceito.
 */
export const VOCABULARIO_DO_MOTOR: ReadonlySet<string> = new Set([
  // estado
  "faseAtual", "faseDesde", "nivel", "comemorado", "fase", "chegou-la", "fimDeSemana", "referenciaA", "troca", "academia",
  "variante", "som", "ligado", "volume", "diaDeMedir", "ultimoBackupEm", "semente", "medidas", "adiamento", "medir", "sono",
  "inicioRampa", "limpezaAntigo",
  // Dexie
  "marcacoes", "declaracoes", "estado", "sessoes", "series",
  // alvo.tipo
  "treino", "refeicao", "posicao", "tom",
  // RegraCalculada.tipo
  "medida-max", "medida-min", "razao-max", "carga-relativa", "treinos-semana", "dias-feitos", "qualquer",
  // rotas
  "item", "exercicio", "lista", "progresso", "ajustes", "compras", "inicio",
  // API do motor (P4)
  "gravar",
  // Momento (E5)
  "cafe", "almoco", "lanche", "jantar", "sobremesa",
  // Lista (E5): seções da camada, lugares de compra e tabelas da v4 do Dexie
  "cardapio", "receitas", "rotina", "produtos", "mural", "mercado", "farmacia", "online", "comprados", "imagensMural",
  // E6 (G3/G6): tabela v5 e ids da tabela de lembretes (TIPOS_LEMBRETE de nativo/tipos.ts), seção e rota dos guias.
  // Conferido na Task 1: nenhum é id dela hoje (sem risco aceito novo; ver o contrato, "Perfil e fronteira").
  "lembretes", "geral", "manha", "pausa", "pc", "ler", "guias", "guia",
  // E6, Task 22: os dois tipos de lembrete novos (água e lanche antes do treino). Verbos, como "ler": nenhum é id dela.
  "beber", "lanchar",
]);

// Uma classe Tailwind sem variantes ("hover:", "[&>svg]:"), sem "!" e sem opacidade ("/50", "/[0.5]").
const COR_EM_CLASSE = /^-?(?:[a-z][a-z0-9]*-)*atributo-([a-z][a-z0-9]*)$/;

function semVarianteNemOpacidade(classe: string): string {
  let corte = -1;
  let profundidade = 0;
  for (let i = 0; i < classe.length; i++) {
    if (classe[i] === "[") profundidade++;
    else if (classe[i] === "]") profundidade--;
    else if (classe[i] === ":" && profundidade === 0) corte = i;
  }
  return classe.slice(corte + 1).replace(/^!/, "").split("/")[0];
}

function coresDeClasse(literais: string[][], cores: ReadonlySet<string>): string[] {
  const achados: string[] = [];
  for (const pedacos of literais) {
    for (const p of pedacos) {
      for (const classe of p.split(/\s+/)) {
        const m = COR_EM_CLASSE.exec(semVarianteNemOpacidade(classe));
        if (m && cores.has(m[1])) achados.push(m[1]);
      }
    }
  }
  return achados;
}

const unicos = (xs: string[]) => [...new Set(xs)];

/** Cores de atributo (`…atributo-<cor>`) fixadas em classe (P6), olhando classe por classe de cada texto. */
export function classesDeCorCitadas(texto: string, cores: ReadonlySet<string>): string[] {
  return unicos(coresDeClasse(lerCodigo(texto).literais, cores).filter((c) => !VOCABULARIO_DO_MOTOR.has(c)));
}

/** Ids de `ids` que o código cita (fora do vocabulário do motor), sem repetir, na ordem em que aparecem. */
export function idsCitados(texto: string, ids: ReadonlySet<string>): string[] {
  const { codigo, literais } = lerCodigo(texto);
  const achados: string[] = [];
  // 2. pedaços de literal sem espaço (frase não conta), inteiros e quebrados em palavras — a maiúscula não esconde
  //    nada, pra pegar id em camelCase ("cinturaFina"); e cores em classe (P6)
  for (const pedacos of literais) {
    for (const p of pedacos) {
      if (/\s/.test(p)) continue;
      for (const x of [p, ...p.split(/[^\p{L}\p{N}-]+/u)]) if (ids.has(x)) achados.push(x);
    }
  }
  achados.push(...coresDeClasse(literais, ids));
  // 3. chave de objeto sem aspas e 4. acesso a propriedade, no código com os textos mascarados (P5)
  for (const m of codigo.matchAll(/(?<![\w.$-])([a-z][A-Za-z0-9]*)\s*:(?!:)/g)) if (ids.has(m[1])) achados.push(m[1]);
  for (const m of codigo.matchAll(/(?<!\.)\.([a-z][A-Za-z0-9]*)\b/g)) if (ids.has(m[1])) achados.push(m[1]);
  return unicos(achados.filter((x) => !VOCABULARIO_DO_MOTOR.has(x)));
}

/** Nomes que aparecem como palavra inteira (com acento, diferenciando maiúscula), comentários inclusive. */
export function nomesCitados(texto: string, nomes: readonly string[]): string[] {
  const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return unicos(nomes.filter((n) => new RegExp(`(?<![\\p{L}\\p{N}_])${escapar(n)}(?![\\p{L}\\p{N}_])`, "u").test(texto)));
}

function criteriosDe(c: Perfil["catalogo"]) {
  return [...c.fases.flatMap((f) => f.criteriosSaida), ...c.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios))];
}

/**
 * Todo id do perfil: fases, critérios, atributos, itens, instruções, exercícios, treinos, academias, grupos, medidas, períodos,
 * cores de atributo e, da E5, produtos, receitas, refeições dos cardápios, áreas, murais e pinos.
 */
export function idsDoPerfil(p: Perfil): Set<string> {
  const c = p.catalogo;
  return new Set<string>([
    ...c.fases.map((f) => f.id),
    ...criteriosDe(c).map((k) => k.id),
    ...c.atributos.map((a) => a.id),
    ...c.itens.map((i) => i.id),
    ...Object.keys(c.instrucoes),
    ...c.exercicios.map((e) => e.id),
    ...c.treinos.map((t) => t.id),
    ...c.produtos.map((p) => p.id),
    ...c.receitas.map((r) => r.id),
    ...c.cardapios.flatMap((k) => k.refeicoes.map((r) => r.id)),
    ...c.areas.map((a) => a.id),
    ...c.murais.map((m) => m.id),
    ...c.murais.flatMap((m) => m.pinos.map((p) => p.id)),
    ...p.academias.ids,
    ...p.grupos,
    ...p.medidas.ids,
    ...p.periodos.ids,
    ...Object.keys(p.marca.coresAtributo),
  ]);
}
