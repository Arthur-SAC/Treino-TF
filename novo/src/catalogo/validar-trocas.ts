import { areaDaSecao } from "../lista/areas";
import { duplicados } from "./ids";
import type { AlimentoDeTroca, Catalogo, GrupoDeTroca, MacroDeTroca } from "./tipos";
import type { RegrasDoCatalogo } from "./validar";

const MACROS: readonly MacroDeTroca[] = ["proteina", "carboidrato"];
const ehNumero = (n: number) => typeof n === "number" && Number.isFinite(n);
const positivo = (n: number) => ehNumero(n) && n > 0;
const fracao = (n: number) => ehNumero(n) && n > 0 && n < 1;
/** "12,3%": a diferença que a mensagem mostra. */
const pct = (n: number) => `${(Math.round(n * 1000) / 10).toLocaleString("pt-BR")}%`;

/** O que identifica o alimento no grupo e nas mensagens: o produto, ou o nome. */
const chave = (a: AlimentoDeTroca) => a.produto ?? a.nome ?? "";

/**
 * As listas de troca (lote 5). Acrescenta em `erros`; chamada pelo `validarLista`. Equivalência: cada alimento, na
 * sua `gramas`, fica dentro da tolerância do grupo nas kcal e no macro do grupo (|alimento − porção| ÷ porção).
 */
export function validarTrocas(c: Catalogo, regras: RegrasDoCatalogo, erros: string[]): void {
  const grupos = c.trocas ?? [];
  const produtos = new Map(c.produtos.map((p) => [p.id, p]));
  const receitas = new Set(c.receitas.map((r) => r.id));
  for (const id of duplicados(grupos.map((g) => g.id))) erros.push(`Id duplicado: "${id}"`);
  // Um produto em dois grupos deixaria o ingrediente com duas listas.
  const comProduto = grupos.flatMap((g) => g.alimentos.flatMap((a) => (a.produto !== undefined ? [a.produto] : [])));
  for (const id of duplicados(comProduto)) erros.push(`Troca: produto "${id}" em mais de um grupo`);
  // Toda busca tem camada (F30): o grupo abre na seção de trocas de alguma área.
  if (grupos.length > 0 && !areaDaSecao(c, "trocas")) erros.push("Troca: nenhuma área mostra as trocas");

  for (const g of grupos) validarGrupo(g, produtos, receitas, regras, erros);
}

function validarGrupo(
  g: GrupoDeTroca,
  produtos: Map<string, Catalogo["produtos"][number]>,
  receitas: Set<string>,
  regras: RegrasDoCatalogo,
  erros: string[],
): void {
  const r = `Troca "${g.id}"`;
  if (!g.nome?.trim()) erros.push(`${r}: sem nome`);
  else if (regras.expoe(g.nome)) erros.push(`${r}: nome visível expõe ("${g.nome}")`);
  if (g.nota !== undefined && (!g.nota.trim() || regras.expoe(g.nota))) erros.push(`${r}: nota vazia ou que expõe`);
  if (!MACROS.includes(g.macro)) erros.push(`${r}: macro "${g.macro}" inválido`);
  const porcaoOk = positivo(g.porcao?.kcal) && positivo(g.porcao?.macro);
  if (!porcaoOk) erros.push(`${r}: porção inválida`);
  const toleranciaOk = fracao(g.tolerancia?.kcal) && fracao(g.tolerancia?.macro);
  if (!toleranciaOk) erros.push(`${r}: tolerância inválida (entre 0 e 1)`);
  if (g.alimentos.length === 0) erros.push(`${r}: sem alimento`);
  else if (g.alimentos.length === 1) erros.push(`${r}: um alimento só não tem por que trocar`);
  for (const id of duplicados(g.alimentos.map(chave))) erros.push(`${r}: "${id}" repetido`);
  for (const id of g.foraDe ?? []) if (!receitas.has(id)) erros.push(`${r}: foraDe "${id}" não existe`);

  for (const a of g.alimentos) {
    const q = `${r}: "${chave(a)}"`;
    if (a.produto !== undefined) {
      const p = produtos.get(a.produto);
      if (!p) erros.push(`${r}: produto "${a.produto}" não existe`);
      else if (p.atributo !== regras.atributoComida) erros.push(`${r}: "${a.produto}" não é produto de comida`);
      // Com produto, o nome e o pronto são os dele: dois lugares pro mesmo dado divergiriam.
      if (a.nome !== undefined || a.pronto !== undefined) erros.push(`${q} com produto não leva nome nem pronto`);
    } else if (!a.nome?.trim()) erros.push(`${r}: alimento sem produto e sem nome`);
    else if (regras.expoe(a.nome)) erros.push(`${q}: nome visível expõe`);
    if (a.pronto !== undefined && (!positivo(a.pronto.fator) || !a.pronto.estado?.trim())) erros.push(`${q}: pronto inválido`);
    if (!positivo(a.gramas)) erros.push(`${q}: gramas inválidas (${a.gramas})`);
    const valoresOk = [a.kcal, a.proteina, a.carboidrato].every((n) => ehNumero(n) && n >= 0);
    if (!valoresOk) erros.push(`${q}: kcal, proteína ou carboidrato inválidos`);
    if (!porcaoOk || !toleranciaOk || !valoresOk || !MACROS.includes(g.macro)) continue;
    const dKcal = Math.abs(a.kcal - g.porcao.kcal) / g.porcao.kcal;
    const macro = g.macro === "proteina" ? a.proteina : a.carboidrato;
    const dMacro = Math.abs(macro - g.porcao.macro) / g.porcao.macro;
    if (dKcal > g.tolerancia.kcal) erros.push(`${q}: fora da equivalência nas kcal (${pct(dKcal)} > ${pct(g.tolerancia.kcal)})`);
    if (dMacro > g.tolerancia.macro) erros.push(`${q}: fora da equivalência no macro (${pct(dMacro)} > ${pct(g.tolerancia.macro)})`);
  }
}
