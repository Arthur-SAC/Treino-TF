import { areaDoProduto } from "../lista/areas";
import { duplicados, FIM_DE_SEMANA, SEXTA } from "./ids";
import type { Catalogo, Id, Lugar, Momento, Secao } from "./tipos";
import type { RegrasDoCatalogo } from "./validar";
import { validarTrocas } from "./validar-trocas";

const LUGARES: readonly Lugar[] = ["mercado", "farmacia", "online"];
const SECOES: readonly Secao[] = ["treino", "cardapio", "receitas", "rotina", "produtos", "mural", "guias", "trocas"];
// O tipo não protege conteúdo escrito errado (E6): o momento é conferido em runtime.
const MOMENTOS: readonly Momento[] = ["cafe", "almoco", "lanche", "jantar", "sobremesa"];
/** Id de área que é rota da Lista. */
const AREA_RESERVADA = "compras";
const HEX = /^#[0-9A-Fa-f]{6}$/;

const ehNumero = (n: number) => typeof n === "number" && Number.isFinite(n);
const positivo = (n: number) => ehNumero(n) && n > 0;
const inteiroPositivo = (n: number) => Number.isInteger(n) && n >= 1;

/** Produtos, receitas, cardápios, áreas e murais (E5). Acrescenta em `erros`; chamada pelo `validarCatalogo`. */
export function validarLista(c: Catalogo, regras: RegrasDoCatalogo, erros: string[]): void {
  const fases = new Set(c.fases.map((f) => f.id));
  const atributos = new Set(c.atributos.map((a) => a.id));
  const produtos = new Map(c.produtos.map((p) => [p.id, p]));
  const niveisDoAtributo = new Map(c.atributos.map((a) => [a.id, a.niveis.length]));
  const receitas = new Set(c.receitas.map((r) => r.id));
  const murais = new Set(c.murais.map((m) => m.id));
  const expoe = (rotulo: string, campo: string, texto: string) => {
    if (regras.expoe(texto)) erros.push(`${rotulo}: ${campo} visível expõe ("${texto}")`);
  };

  // Duplicado é por coleção (como na E1); os pinos de todos os murais contam juntos.
  const colecoes = [
    c.produtos.map((p) => p.id),
    c.receitas.map((r) => r.id),
    c.areas.map((a) => a.id),
    c.murais.map((m) => m.id),
    c.murais.flatMap((m) => m.pinos.map((p) => p.id)),
    ...c.cardapios.map((k) => k.refeicoes.map((r) => r.id)),
  ];
  for (const ids of colecoes) for (const id of duplicados(ids)) erros.push(`Id duplicado: "${id}"`);

  const emReceita = new Set(c.receitas.flatMap((r) => r.ingredientes.map((i) => i.produto)));
  for (const p of c.produtos) {
    const r = `Produto "${p.id}"`;
    if (!LUGARES.includes(p.lugar)) erros.push(`${r}: lugar "${p.lugar}" inválido`);
    if (!ehNumero(p.precoRef) || p.precoRef < 0) erros.push(`${r}: preço inválido (${p.precoRef})`);
    if (p.duraDias !== undefined && !positivo(p.duraDias)) erros.push(`${r}: duraDias inválido (${p.duraDias})`);
    if (p.embalagemG !== undefined && !positivo(p.embalagemG)) erros.push(`${r}: embalagemG inválido (${p.embalagemG})`);
    if (p.pronto !== undefined && (!positivo(p.pronto.fator) || !p.pronto.estado.trim())) erros.push(`${r}: pronto inválido`);
    if (!atributos.has(p.atributo)) erros.push(`${r}: atributo "${p.atributo}" não existe`);
    if (p.nivelMin !== undefined && !(Number.isInteger(p.nivelMin) && p.nivelMin >= 2 && p.nivelMin <= (niveisDoAtributo.get(p.atributo) ?? 0))) {
      erros.push(`${r}: nivelMin inválido (${p.nivelMin})`);
    }
    // A compra deixaria o ingrediente de fora sem aviso: o cardápio manda, não o nível.
    if (p.nivelMin !== undefined && emReceita.has(p.id)) erros.push(`${r}: nivelMin em produto usado em receita`);
    if (p.instrucao !== undefined && !c.instrucoes[p.instrucao]) erros.push(`${r}: instrução "${p.instrucao}" não existe`);
    for (const d of p.depoisDe ?? []) {
      const anterior = c.produtos.find((x) => x.id === d);
      if (d === p.id) erros.push(`${r}: depoisDe "${d}" é ele mesmo`);
      else if (!anterior) erros.push(`${r}: depoisDe "${d}" não existe`);
      // Um anterior que nunca entra na compra trava a fila pra sempre (o nivelMin já é conferido acima).
      else if (!c.fases.some((f) => f.atributos.includes(anterior.atributo))) erros.push(`${r}: depoisDe "${d}" nunca entra na compra`);
    }
    if (p.depoisDe?.some((d) => d !== p.id) && naFilaEmCiclo(c, p.id)) erros.push(`${r}: depoisDe forma ciclo`);
    expoe(r, "nome", p.nome);
    if (p.compra !== undefined) {
      if (!p.compra.trim()) erros.push(`${r}: compra vazia`);
      else expoe(r, "compra", p.compra);
    }
    if (p.dose !== undefined) {
      if (!p.dose.singular?.trim() || !p.dose.plural?.trim()) erros.push(`${r}: dose inválida`);
      if (p.duraDias === undefined) erros.push(`${r}: dose sem duraDias`);
      if (p.pronto !== undefined) erros.push(`${r}: dose com peso pronto`);
      if (p.embalagemG !== undefined) erros.push(`${r}: dose com embalagemG`);
    }
    if (p.unidade !== "kg" && p.embalagemG === undefined && p.dose === undefined && emReceita.has(p.id)) erros.push(`${r}: vendido em "${p.unidade}" sem embalagemG`);
    // Reposição a peso sem embalagem: a Compras não sabe quanto comprar e rotularia "1 kg".
    if (p.unidade === "kg" && p.duraDias !== undefined && p.embalagemG === undefined) erros.push(`${r}: reposição a peso sem embalagemG`);
    // F30: a busca leva o produto à camada de produtos da área do atributo dele.
    if (!areaDoProduto(c, p.atributo)) erros.push(`${r}: nenhuma área mostra`);
  }

  const emCardapio = new Set(c.cardapios.flatMap((k) => k.refeicoes.flatMap((f) => [...(f.receita !== undefined ? [f.receita] : []), ...(f.rodizio ?? [])])));
  for (const k of c.receitas) {
    const r = `Receita "${k.id}"`;
    // F30: a camada de receitas só mostra as do cardápio; fora dele, a receita não tem onde abrir.
    if (!emCardapio.has(k.id)) erros.push(`${r}: fora de todo cardápio`);
    if (!inteiroPositivo(k.porcoes)) erros.push(`${r}: porções inválidas (${k.porcoes})`);
    if (k.passos.length === 0) erros.push(`${r}: sem passos`);
    if (!positivo(k.kcalPorcao)) erros.push(`${r}: kcal inválida (${k.kcalPorcao})`);
    if (!ehNumero(k.proteinaPorcao) || k.proteinaPorcao < 0) erros.push(`${r}: proteína inválida (${k.proteinaPorcao})`);
    expoe(r, "nome", k.nome);
    for (const i of k.ingredientes) {
      const p = produtos.get(i.produto);
      if (!p) erros.push(`${r}: produto "${i.produto}" não existe`);
      else if (p.atributo !== regras.atributoComida) erros.push(`${r}: "${i.produto}" não é produto de comida`);
      if (!positivo(i.gramas)) erros.push(`${r}: "${i.produto}" com gramas inválidas (${i.gramas})`);
      else if (p?.dose && !Number.isInteger(i.gramas)) erros.push(`${r}: "${i.produto}" com doses quebradas (${i.gramas})`);
    }
    for (const id of duplicados(k.ingredientes.map((i) => i.produto))) erros.push(`${r}: "${id}" repetido`);
  }

  const cardapiosVistos = new Set<Id>();
  for (const k of c.cardapios) {
    const r = `Cardápio "${k.fase}"`;
    if (!fases.has(k.fase)) erros.push(`${r}: fase não existe`);
    if (cardapiosVistos.has(k.fase)) erros.push(`${r}: repetido`);
    cardapiosVistos.add(k.fase);
    for (const f of k.refeicoes) {
      if (!MOMENTOS.includes(f.momento)) erros.push(`${r}: "${f.id}" com momento "${f.momento}" inválido`);
      if (f.dias.length === 0) erros.push(`${r}: "${f.id}" sem dia`);
      for (const d of f.dias) if (!Number.isInteger(d) || d < 0 || d > 6) erros.push(`${r}: "${f.id}" dia ${d} inválido`);
      if (!inteiroPositivo(f.porcoes)) erros.push(`${r}: "${f.id}" porções inválidas (${f.porcoes})`);
      if (f.porcoesCasal !== undefined && !inteiroPositivo(f.porcoesCasal)) erros.push(`${r}: "${f.id}" porções do casal inválidas (${f.porcoesCasal})`);
      if ((f.receita !== undefined) === (f.rodizio !== undefined) || f.rodizio?.length === 0) {
        erros.push(`${r}: "${f.id}" precisa de receita ou rodízio (só um)`);
      }
      for (const id of [...(f.receita !== undefined ? [f.receita] : []), ...(f.rodizio ?? [])]) {
        if (!receitas.has(id)) erros.push(`${r}: "${f.id}" receita "${id}" não existe`);
      }
      if (f.fimDeSemana) {
        if (f.dias.length === 0) erros.push(`${r}: "${f.id}" é de fim de semana mas não tem dia`);
        for (const d of f.dias) if (!FIM_DE_SEMANA.includes(d)) erros.push(`${r}: "${f.id}" é de fim de semana mas tem dia ${d}`);
      }
      if (f.momento === "jantar" && f.dias.includes(SEXTA)) erros.push(`${r}: jantar na sexta (noite livre) em "${f.id}"`);
    }
  }

  for (const a of c.areas) {
    const r = `Área "${a.id}"`;
    if (a.id === AREA_RESERVADA) erros.push(`${r}: id reservado`);
    expoe(r, "nome", a.nome);
    expoe(r, "resumo", a.resumo);
    if (a.secoes.length === 0) erros.push(`${r}: sem seção`);
    for (const s of a.secoes) if (!SECOES.includes(s)) erros.push(`${r}: seção "${s}" inválida`);
    for (const id of a.atributos) if (!atributos.has(id)) erros.push(`${r}: atributo "${id}" não existe`);
    for (const id of a.murais ?? []) if (!murais.has(id)) erros.push(`${r}: mural "${id}" não existe`);
  }

  for (const m of c.murais) {
    expoe(`Mural "${m.id}"`, "nome", m.nome);
    for (const p of m.pinos) {
      const r = `Pino "${p.id}"`;
      expoe(r, "título", p.titulo);
      for (const cor of p.cores ?? []) if (!HEX.test(cor)) erros.push(`${r}: cor "${cor}" inválida`);
      if (p.link !== undefined && !p.link.startsWith("https://")) erros.push(`${r}: link precisa ser https`);
    }
  }

  validarTrocas(c, regras, erros);
}

/** O produto volta a si mesmo seguindo os `depoisDe` (a fila nunca andaria). */
function naFilaEmCiclo(c: Catalogo, id: Id): boolean {
  const depoisDe = new Map(c.produtos.map((p) => [p.id, p.depoisDe ?? []]));
  const vistos = new Set<Id>();
  const pilha = [...(depoisDe.get(id) ?? [])].filter((d) => d !== id);
  while (pilha.length) {
    const atual = pilha.pop()!;
    if (atual === id) return true;
    if (vistos.has(atual)) continue;
    vistos.add(atual);
    pilha.push(...(depoisDe.get(atual) ?? []));
  }
  return false;
}
