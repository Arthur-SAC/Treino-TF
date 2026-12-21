import { PERFIL } from "@perfil";
import type { Catalogo, Id, Lugar, Produto, Receita, Refeicao } from "../catalogo/tipos";
import { diaSemana, semanasEntre } from "../rotina/data";
import { indiceRodizio, varianteFimDeSemana, type AncoraFimDeSemana } from "../rotina/fim-de-semana";
import { diasDaSemanaISO, mesDaSemana } from "./semana";

// A única derivação de compras: o que comprar na semana sai do cardápio da fase (alimento) e dos
// produtos dos atributos da fase (cuidado). Nada aqui é digitado por ela, e nada lê relógio ou banco:
// quem chama passa a semana e a última compra de cada produto.

export interface Origem {
  receita: Id;
  vezes: number; // porções dela na semana
  daCasa?: number; // porções do casal (Refeicao.porcoesCasal) na semana, só quando há (Task 26: separadas das dela)
  gramas: number; // quanto desse produto a receita pediu na semana (inteiro)
}

export interface ItemCompra {
  produto: Id;
  lugar: Lugar;
  atributo: Id;
  tipo: "alimento" | "cuidado"; // "alimento" = atributo === PERFIL.atributoComida
  gramasExatas?: number; // só alimento a peso ou em pacote: a conta da semana = Σ origens[].gramas, antes de arredondar pro que se vende
  comprar: { quantidade: number; rotulo: string }; // número e unidade com espaço inquebrável: { 1250, "1.250 g" } · { 2, "2 × lata 200 g" } · { 1, "1 × frasco" }
  conta?: string; // "conta: 1.210 g", sempre que o que se compra não é a conta exata
  valor: number; // R$ de referência do que comprar, arredondado a centavos
  origens: Origem[];
}

export interface ContextoCompras {
  ancora: AncoraFimDeSemana;
  ultimaCompra: Record<Id, string /* semana "AAAA-Www" */>;
  /**
   * E6: o nível atual de cada atributo (ausente = 1). Com ele, produto com `nivelMin` só entra com o atributo nesse
   * nível. Sem ele, ninguém é filtrado por nível (o comportamento da E5).
   */
  niveis?: Record<Id, number>;
  /**
   * Fila de compra: a primeira semana em que cada produto foi comprado ou pulado. Sem ela, a fila usa `ultimaCompra`
   * (aí a reposição de um anterior neste mês trava de novo quem vem depois).
   */
  primeiraCompra?: Record<Id, string>;
}

/** Vendido a peso: compra em múltiplo de 50 g, pra cima. */
const PASSO_PESO_G = 50;

const numero = (n: number) => n.toLocaleString("pt-BR");
const centavos = (v: number) => Math.round(v * 100) / 100;
const vendidoAPeso = (p: Produto) => p.unidade === "kg";
/** Espaço inquebrável: o número nunca se separa da unidade na tela ("680 g", "2 × lata 200 g"). */
const NB = "\u00a0";
const unidades = (n: number, p: Produto) => ({ quantidade: n, rotulo: vendidoAPeso(p) ? `${numero(n)}${NB}kg` : `${n}${NB}×${NB}${p.unidade}` });

/** As refeições comidas na semana (segunda a domingo), com a receita já resolvida (rodízio) e o dia (0 = domingo). */
export function refeicoesDaSemana(
  c: Catalogo, fase: Id, semana: string, ancora: AncoraFimDeSemana,
): { refeicao: Refeicao; receita: Receita; dia: number }[] {
  const cardapio = c.cardapios.find((k) => k.fase === fase);
  if (!cardapio) return [];
  const variante = varianteFimDeSemana(semana, ancora);
  const receitas = new Map(c.receitas.map((r) => [r.id, r]));
  const doDia: { refeicao: Refeicao; receita: Receita; dia: number }[] = [];
  for (const data of diasDaSemanaISO(semana)) {
    const dia = diaSemana(data);
    for (const refeicao of cardapio.refeicoes) {
      if (!refeicao.dias.includes(dia)) continue;
      if (refeicao.fimDeSemana !== undefined && refeicao.fimDeSemana !== variante) continue;
      const rodizio = refeicao.rodizio ?? [];
      const id = refeicao.receita ?? rodizio[indiceRodizio(semana, ancora, rodizio.length)];
      const receita = id === undefined ? undefined : receitas.get(id);
      if (receita) doDia.push({ refeicao, receita, dia });
    }
  }
  return doDia;
}

/** Gramas de cada ingrediente em 1 porção (a panela dividida pelas porções que rende), ao inteiro. */
export function gramasPorPorcao(r: Receita): { produto: Id; gramas: number }[] {
  return r.ingredientes.map((i) => ({ produto: i.produto, gramas: Math.round(i.gramas / r.porcoes) }));
}

/**
 * Reposição: entra se nunca foi comprado, se foi comprado nesta semana (continua visível pra poder desmarcar)
 * ou, com `duraDias`, se a última compra já durou isso. Sem `duraDias`, é compra única.
 */
function precisaComprar(p: Produto, semana: string, ultima: string | undefined): boolean {
  if (ultima === undefined || ultima === semana) return true;
  return p.duraDias !== undefined && 7 * semanasEntre(ultima, semana) >= p.duraDias;
}

interface Soma { origens: Map<Id, Origem> }

/**
 * "2 porções" ou "2 porções + 1 da casa": as dela primeiro, as do casal à parte (Task 26). Número e palavra com espaço
 * inquebrável, como o resto da Compras.
 */
export function porcoesDaOrigem(o: Origem): string {
  const NB = "\u00a0";
  const dela = o.vezes === 1 ? `1${NB}porção` : `${o.vezes}${NB}porções`;
  return o.daCasa ? `${dela} + ${o.daCasa}${NB}da casa` : dela;
}

/**
 * Gramas da semana por produto e por receita de onde vieram, sem arredondar (cada origem arredonda uma vez, no item).
 * Conta as porções dela mais as do casal: o que se compra pra outra pessoa entra aqui e só aqui (as kcal e a proteína
 * do dia, em `catalogo/cardapio.ts`, contam só `porcoes`).
 */
function somarIngredientes(refeicoes: { refeicao: Refeicao; receita: Receita }[]): Map<Id, Soma> {
  const somas = new Map<Id, Soma>();
  for (const { refeicao, receita } of refeicoes) {
    const casal = refeicao.porcoesCasal ?? 0;
    const porcoes = refeicao.porcoes + casal;
    for (const ing of receita.ingredientes) {
      const gramas = (ing.gramas * porcoes) / receita.porcoes;
      const soma = somas.get(ing.produto) ?? { origens: new Map<Id, Origem>() };
      const origem: Origem = soma.origens.get(receita.id) ?? { receita: receita.id, vezes: 0, gramas: 0 };
      origem.vezes += refeicao.porcoes;
      if (casal > 0) origem.daCasa = (origem.daCasa ?? 0) + casal;
      origem.gramas += gramas;
      soma.origens.set(receita.id, origem);
      somas.set(ing.produto, soma);
    }
  }
  return somas;
}

function itemAlimento(p: Produto, soma: Soma, semana: string, ultima: string | undefined): ItemCompra | null {
  const origens = [...soma.origens.values()].map((o) => ({ ...o, gramas: Math.round(o.gramas) }));
  const base = { produto: p.id, lugar: p.lugar, atributo: p.atributo, tipo: "alimento" as const, origens };
  if (p.duraDias !== undefined) {
    // Dura mais que a semana (óleo, tempero): 1 unidade quando a reposição vence, sem conta de gramas.
    if (!precisaComprar(p, semana, ultima)) return null;
    return { ...base, comprar: unidades(1, p), valor: centavos(p.precoRef) };
  }
  // A conta é a soma das origens que a tela mostra (cada uma já arredondada): o que ela lê sempre fecha.
  const gramas = origens.reduce((t, o) => t + o.gramas, 0);
  if (gramas <= 0) return null;
  let comprar: ItemCompra["comprar"];
  let compradoG: number;
  let valor: number;
  if (vendidoAPeso(p)) {
    compradoG = Math.ceil(gramas / PASSO_PESO_G) * PASSO_PESO_G;
    comprar = { quantidade: compradoG, rotulo: `${numero(compradoG)}${NB}g` };
    valor = (compradoG / 1000) * p.precoRef;
  } else {
    if (!p.embalagemG) throw new Error(`Produto "${p.id}": pacote usado em receita sem embalagemG`);
    const n = Math.ceil(gramas / p.embalagemG);
    compradoG = n * p.embalagemG;
    comprar = unidades(n, p);
    valor = n * p.precoRef;
  }
  return {
    ...base, gramasExatas: gramas, comprar, valor: centavos(valor),
    ...(compradoG !== gramas ? { conta: `conta: ${numero(gramas)}${NB}g` } : {}),
  };
}

/** Cuidado (todo produto fora do atributo de comida): 1 unidade, pelo atributo ativo na fase e pela reposição. */
function itemCuidado(p: Produto, semana: string, ultima: string | undefined): ItemCompra | null {
  if (!precisaComprar(p, semana, ultima)) return null;
  return { produto: p.id, lugar: p.lugar, atributo: p.atributo, tipo: "cuidado", comprar: unidades(1, p), valor: centavos(p.precoRef), origens: [] };
}

/** O produto já vale no nível do atributo dele (sem `niveis`, todos valem: a E5 não conhecia nível). */
export function chegouNoNivel(p: Produto, niveis: Record<Id, number> | undefined): boolean {
  return p.nivelMin === undefined || niveis === undefined || (niveis[p.atributo] ?? 1) >= p.nivelMin;
}

/**
 * Fila de compra: todo produto de `depoisDe` já foi comprado (ou pulado) num mês anterior ao da semana. `compras` é a
 * primeira compra de cada produto (ou, na falta, a última).
 */
export function filaLiberada(p: Produto, semana: string, compras: Record<Id, string>): boolean {
  const mes = mesDaSemana(semana);
  return (p.depoisDe ?? []).every((d) => {
    const quando = compras[d];
    return quando !== undefined && mesDaSemana(quando) < mes;
  });
}

/** Os produtos que seguram a fila de alguém (aparecem em algum `depoisDe`): são eles que podem ser pulados. */
export function seguramFila(c: Catalogo): ReadonlySet<Id> {
  return new Set(c.produtos.flatMap((p) => p.depoisDe ?? []));
}

/**
 * O que comprar na semana, na ordem do catálogo de produtos: o alimento sai das receitas que ela come na semana
 * (nunca só por ser do atributo de comida); o cuidado sai dos produtos dos atributos ativos na fase.
 */
export function comprasDaSemana(c: Catalogo, fase: Id, semana: string, ctx: ContextoCompras): ItemCompra[] {
  const ativos = new Set(c.fases.find((f) => f.id === fase)?.atributos ?? []);
  const somas = somarIngredientes(refeicoesDaSemana(c, fase, semana, ctx.ancora));
  const itens: ItemCompra[] = [];
  for (const p of c.produtos) {
    if (!chegouNoNivel(p, ctx.niveis) || !filaLiberada(p, semana, ctx.primeiraCompra ?? ctx.ultimaCompra)) continue;
    const ultima = ctx.ultimaCompra[p.id];
    let item: ItemCompra | null = null;
    if (p.atributo === PERFIL.atributoComida) {
      const soma = somas.get(p.id);
      if (soma) item = itemAlimento(p, soma, semana, ultima);
    } else if (ativos.has(p.atributo)) {
      item = itemCuidado(p, semana, ultima);
    }
    if (item) itens.push(item);
  }
  return itens;
}

/** Uma verba do mês. livre = max(0, limite − gasto); passa = max(0, faltaCuidado − livre). */
export interface Verba { limite: number; gastoNoMes: number; faltaCuidado: number; livre: number; passa: number }
type VerbaSeparada = NonNullable<typeof PERFIL.metas.verbaSeparada>;

export interface ResumoCompras {
  faltaPorLugar: Record<Lugar, number>; // R$ do que não está marcado
  faltaTotal: number;
  itensFaltando: number;
  /** Só cuidado conta na verba; comida nunca. Com verba separada, os atributos dela saem desta conta. */
  verba: Verba;
  /** A verba separada (`PERFIL.metas.verbaSeparada`), só quando o perfil tem uma. */
  verbaSeparada?: Verba;
}

/** O produto desse atributo conta na verba separada (e não na de cuidado). */
export function daVerbaSeparada(atributo: Id, separada: VerbaSeparada | undefined = PERFIL.metas.verbaSeparada): boolean {
  return separada?.atributos.includes(atributo) ?? false;
}

/** A verba de cuidado do mês pelo nível atual (`verbaCuidadoPorNivel`); sem nível ou sem degraus, `verbaCuidadoMes`. */
export function limiteCuidado(niveis?: Record<Id, number>, metas: typeof PERFIL.metas = PERFIL.metas): number {
  const porNivel = metas.verbaCuidadoPorNivel;
  if (!porNivel) return metas.verbaCuidadoMes;
  const nivel = niveis?.[porNivel.atributo] ?? 1;
  return porNivel.degraus.filter((d) => nivel >= d.nivelMin).reduce((l, d) => Math.max(l, d.limite), metas.verbaCuidadoMes);
}

const verbaDoMes = (limite: number, gastoNoMes: number, falta: number): Verba => {
  const livre = centavos(Math.max(0, limite - gastoNoMes));
  return { limite, gastoNoMes, faltaCuidado: centavos(falta), livre, passa: centavos(Math.max(0, centavos(falta) - livre)) };
};

/**
 * Totais da semana: o que falta por lugar, a verba de cuidado do mês (`verbaCuidadoMes`, ou o degrau de
 * `verbaCuidadoPorNivel` pelo nível atual em `niveis`) e, se o perfil tiver, a verba separada. `comprados` = produtos
 * marcados nesta semana; `gastoCuidadoNoMes` e `gastoSeparadaNoMes` = o que já saiu de cada verba no mês da semana.
 */
export function resumoCompras(
  itens: ItemCompra[], comprados: ReadonlySet<Id>, gastoCuidadoNoMes: number,
  opcoes: { gastoSeparadaNoMes?: number; niveis?: Record<Id, number>; metas?: typeof PERFIL.metas } = {},
): ResumoCompras {
  const metas = opcoes.metas ?? PERFIL.metas;
  const separada = metas.verbaSeparada;
  const faltaPorLugar: Record<Lugar, number> = { mercado: 0, farmacia: 0, online: 0 };
  let faltaCuidado = 0;
  let faltaSeparada = 0;
  let itensFaltando = 0;
  for (const i of itens) {
    if (comprados.has(i.produto)) continue;
    itensFaltando += 1;
    faltaPorLugar[i.lugar] += i.valor;
    if (i.tipo !== "cuidado") continue;
    if (daVerbaSeparada(i.atributo, separada)) faltaSeparada += i.valor;
    else faltaCuidado += i.valor;
  }
  for (const l of Object.keys(faltaPorLugar) as Lugar[]) faltaPorLugar[l] = centavos(faltaPorLugar[l]);
  return {
    faltaPorLugar,
    faltaTotal: centavos(faltaPorLugar.mercado + faltaPorLugar.farmacia + faltaPorLugar.online),
    itensFaltando,
    verba: verbaDoMes(limiteCuidado(opcoes.niveis, metas), gastoCuidadoNoMes, faltaCuidado),
    ...(separada ? { verbaSeparada: verbaDoMes(separada.limite, opcoes.gastoSeparadaNoMes ?? 0, faltaSeparada) } : {}),
  };
}

/**
 * Os itens de um lugar em grupos por atributo: o de alimento primeiro, depois a ordem de `Fase.atributos`
 * e, por último, atributo fora da fase, por id. Dentro do grupo, a ordem dos itens não muda.
 */
export function agruparPorAtributo(c: Catalogo, fase: Id, itens: ItemCompra[], lugar: Lugar): { atributo: Id; itens: ItemCompra[] }[] {
  const ordemDaFase = c.fases.find((f) => f.id === fase)?.atributos ?? [];
  const grupos = new Map<Id, { atributo: Id; itens: ItemCompra[]; alimento: boolean }>();
  for (const i of itens) {
    if (i.lugar !== lugar) continue;
    const g = grupos.get(i.atributo) ?? { atributo: i.atributo, itens: [], alimento: false };
    g.itens.push(i);
    g.alimento ||= i.tipo === "alimento";
    grupos.set(i.atributo, g);
  }
  const posicao = (g: { atributo: Id; alimento: boolean }) => {
    if (g.alimento) return -1;
    const n = ordemDaFase.indexOf(g.atributo);
    return n === -1 ? ordemDaFase.length : n;
  };
  return [...grupos.values()]
    .sort((a, b) => posicao(a) - posicao(b) || (posicao(a) === ordemDaFase.length ? a.atributo.localeCompare(b.atributo) : 0))
    .map(({ atributo, itens: doGrupo }) => ({ atributo, itens: doGrupo }));
}
