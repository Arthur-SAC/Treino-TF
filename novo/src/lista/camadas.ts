import type { Area, Catalogo, Cor, Fase, GrupoDeTroca, Id, Momento, Mural, Produto, Receita, Secao, Treino } from "../catalogo/tipos";
import { NOME_DIA_SEMANA } from "../rotina/data";
import { varianteFimDeSemana, type AncoraFimDeSemana } from "../rotina/fim-de-semana";
import { guiasDosAtributos } from "../catalogo/consultas";
import { rotaDoGuia } from "../rotina/rota-guia";
import { rotaDoItem } from "../rotina/rota-item";
import { DIAS_SLUG } from "./areas";
import { chegouNoNivel, refeicoesDaSemana } from "./compras";

// As camadas da Lista: /lista/<área>/<fase>/<seção>/<alvo>. Pura: a semana e a âncora do fim de semana vêm de fora.
// Cada nível sabe o título do de cima, e o voltar sobe um segmento. Segmento que não existe devolve null.

export interface Entrada {
  rotulo: string;
  resumo?: string;
  /** A linha do resumo fica reservada (vazia) enquanto o que decide o resumo carrega: o aviso só aparece, nada pula. */
  reservaResumo?: true;
  rota: string;
  cor?: Cor;
}
interface Base { titulo: string; voltar: string; voltarRotulo: string }
export type Camada = Base & (
  | { tipo: "lista"; entradas: Entrada[] }
  | { tipo: "treino-dia"; treino: Treino }
  | { tipo: "cardapio-dia"; refeicoes: { momento: Momento; receita: Receita; porcoes: number }[]; variante?: "A" | "B" }
  | { tipo: "receita"; receita: Receita }
  | { tipo: "produto"; produto: Produto; usadoEm: Receita[] }
  | { tipo: "mural"; mural: Mural }
  | { tipo: "trocas"; grupo: GrupoDeTroca }
);
/** A camada sem o voltar (que depende do nível de cima). */
type SemVoltar<K> = K extends unknown ? Omit<K, "voltar" | "voltarRotulo"> : never;
type Corpo = SemVoltar<Camada>;

export const ROTULO_SECAO: Record<Secao, string> = {
  treino: "Rotina",
  cardapio: "Cardápio",
  receitas: "Receitas",
  rotina: "Rotina",
  produtos: "Produtos",
  mural: "Mural",
  guias: "Guias",
  trocas: "Trocas",
};

/** A ordem do dia; o cardápio do dia sai nela. */
export const ORDEM_MOMENTO: readonly Momento[] = ["cafe", "almoco", "lanche", "jantar", "sobremesa"];

/** Segunda a domingo, em `getDay` (0 = domingo). */
const SEGUNDA_A_DOMINGO = [1, 2, 3, 4, 5, 6, 0];

export const porcoes = (n: number) => (n === 1 ? "1 porção" : `${n} porções`);
/** O aviso do produto que só entra na compra a partir de um nível do atributo (camada e tela do produto). */
export const aPartirDoNivel = (n: number) => `A partir do nível ${n}`;
/** A mesma linha depois de o nível chegar (Task 26): ela não some, e a lista não encolhe quando o nível carrega. */
export const naCompraDesdeONivel = (n: number) => `Na compra desde o nível ${n}`;
const refeicoes = (n: number) => (n === 1 ? "1 refeição" : `${n} refeições`);
const pinos = (n: number) => (n === 1 ? "1 pino" : `${n} pinos`);
const alimentos = (n: number) => (n === 1 ? "1 alimento" : `${n} alimentos`);
const alfabetica = (x: { nome: string }, y: { nome: string }) => x.nome.localeCompare(y.nome, "pt-BR");

function treinosDaFase(c: Catalogo, fase: string): Treino[] {
  return c.treinos.filter((t) => t.fase === fase);
}

/** As receitas do cardápio da fase, rodízios incluídos, em ordem alfabética. */
function receitasDaFase(c: Catalogo, fase: string): Receita[] {
  const ids = new Set(
    (c.cardapios.find((k) => k.fase === fase)?.refeicoes ?? []).flatMap((r) => [...(r.receita !== undefined ? [r.receita] : []), ...(r.rodizio ?? [])]),
  );
  return c.receitas.filter((r) => ids.has(r.id)).sort(alfabetica);
}

/** Produtos dos atributos da área, na ordem do catálogo. Não dependem da fase: o produto abre em qualquer uma. */
function produtosDaArea(c: Catalogo, area: Area): Produto[] {
  return c.produtos.filter((p) => area.atributos.includes(p.atributo));
}

function muraisDaArea(c: Catalogo, area: Area): Mural[] {
  return (area.murais ?? []).flatMap((id) => c.murais.filter((m) => m.id === id));
}

/** A fase aparece em [área] se tem algum atributo da área ou, na área com treino, algum treino. */
function faseNaArea(c: Catalogo, area: Area, fase: Fase): boolean {
  if (fase.atributos.some((at) => area.atributos.includes(at))) return true;
  return area.secoes.includes("treino") && treinosDaFase(c, fase.id).length > 0;
}

function cardapioDoDia(c: Catalogo, fase: string, dia: number, semana: string, ancora: AncoraFimDeSemana) {
  return refeicoesDaSemana(c, fase, semana, ancora)
    .filter((r) => r.dia === dia)
    .map(({ refeicao, receita }) => ({ momento: refeicao.momento, receita, porcoes: refeicao.porcoes }))
    .sort((x, y) => ORDEM_MOMENTO.indexOf(x.momento) - ORDEM_MOMENTO.indexOf(y.momento));
}

/** O conteúdo e o título de um caminho, sem o voltar. `niveis`: o nível atual de cada atributo, se já lido. */
function resolver(c: Catalogo, caminho: string[], semana: string, ancora: AncoraFimDeSemana, niveis?: Record<Id, number>): Corpo | null {
  const [idArea, idFase, secao, alvo, ...sobra] = caminho;
  if (idArea === undefined || sobra.length > 0) return null;
  const area = c.areas.find((x) => x.id === idArea);
  if (!area) return null;
  const raiz = `/lista/${area.id}`;

  if (idFase === undefined) {
    const entradas = c.fases.flatMap((f, i) =>
      faseNaArea(c, area, f) ? [{ rotulo: f.nome, resumo: `Fase ${i + 1}`, rota: `${raiz}/${f.id}`, cor: area.cor }] : [],
    );
    return { tipo: "lista", titulo: area.nome, entradas };
  }

  const fase = c.fases.find((f) => f.id === idFase);
  if (!fase) return null;
  const base = `${raiz}/${fase.id}`;

  if (secao === undefined) {
    const entradas = area.secoes.map((x) => ({ rotulo: ROTULO_SECAO[x], rota: `${base}/${x}`, cor: area.cor }));
    return { tipo: "lista", titulo: fase.nome, entradas };
  }

  if (!(area.secoes as string[]).includes(secao)) return null;
  const titulo = ROTULO_SECAO[secao as Secao];
  const rotaSecao = `${base}/${secao}`;

  switch (secao as Secao) {
    case "treino": {
      const treinos = treinosDaFase(c, fase.id);
      if (alvo === undefined) {
        const entradas = SEGUNDA_A_DOMINGO.flatMap((dia) =>
          treinos
            .filter((t) => t.diaSemana === dia)
            .map((t) => ({ rotulo: NOME_DIA_SEMANA[dia], resumo: t.nome, rota: `${rotaSecao}/${DIAS_SLUG[dia]}`, cor: area.cor })),
        );
        return { tipo: "lista", titulo, entradas };
      }
      const dia = DIAS_SLUG.indexOf(alvo);
      const treino = treinos.find((t) => t.diaSemana === dia);
      return treino ? { tipo: "treino-dia", titulo: NOME_DIA_SEMANA[dia], treino } : null;
    }
    case "cardapio": {
      const temCardapio = c.cardapios.some((k) => k.fase === fase.id);
      if (alvo === undefined) {
        const entradas = temCardapio
          ? SEGUNDA_A_DOMINGO.map((dia) => ({
              rotulo: NOME_DIA_SEMANA[dia],
              resumo: refeicoes(cardapioDoDia(c, fase.id, dia, semana, ancora).length),
              rota: `${rotaSecao}/${DIAS_SLUG[dia]}`,
              cor: area.cor,
            }))
          : [];
        return { tipo: "lista", titulo, entradas };
      }
      const dia = DIAS_SLUG.indexOf(alvo);
      if (dia < 0 || !temCardapio) return null; // fase sem cardápio não tem dia pra abrir: "Não achei isso."
      const fimDeSemana = dia === 0 || dia === 6;
      return {
        tipo: "cardapio-dia",
        titulo: NOME_DIA_SEMANA[dia],
        refeicoes: cardapioDoDia(c, fase.id, dia, semana, ancora),
        ...(fimDeSemana ? { variante: varianteFimDeSemana(semana, ancora) } : {}),
      };
    }
    case "receitas": {
      const receitas = receitasDaFase(c, fase.id);
      if (alvo === undefined) {
        const entradas = receitas.map((r) => ({ rotulo: r.nome, resumo: `Rende ${porcoes(r.porcoes)}`, rota: `${rotaSecao}/${r.id}`, cor: area.cor }));
        return { tipo: "lista", titulo, entradas };
      }
      const receita = receitas.find((r) => r.id === alvo);
      return receita ? { tipo: "receita", titulo: receita.nome, receita } : null;
    }
    case "rotina": {
      if (alvo !== undefined) return null; // o item abre na própria rota (/item, /treino, /medir)
      const cores = new Map(c.atributos.map((at) => [at.id, at.cor]));
      const porId = new Map(c.itens.map((i) => [i.id, i]));
      const entradas = fase.itens.flatMap((id) => {
        const item = porId.get(id);
        if (!item || !area.atributos.includes(item.atributo)) return [];
        return [{ rotulo: item.nome, resumo: item.resumo, rota: rotaDoItem(item), cor: cores.get(item.atributo) ?? area.cor }];
      });
      return { tipo: "lista", titulo, entradas };
    }
    case "produtos": {
      const produtos = produtosDaArea(c, area);
      if (alvo === undefined) {
        // O produto acima do nível continua na consulta; só a compra espera o nível (lista/compras.ts). Sem os níveis
        // ainda, a lista sai igual (a rolagem volta no 1º quadro) e o produto com nível mínimo reserva a linha do aviso.
        const entradas = produtos.map((p) => ({
          rotulo: p.nome,
          ...(p.nivelMin === undefined ? {} : !niveis ? { reservaResumo: true as const } : !chegouNoNivel(p, niveis) ? { resumo: aPartirDoNivel(p.nivelMin) } : { resumo: naCompraDesdeONivel(p.nivelMin) }),
          rota: `${rotaSecao}/${p.id}`,
          cor: area.cor,
        }));
        return { tipo: "lista", titulo, entradas };
      }
      const produto = produtos.find((p) => p.id === alvo);
      if (!produto) return null;
      // Só as receitas do cardápio desta fase: cada uma abre na camada de receitas da mesma fase.
      const usadoEm = receitasDaFase(c, fase.id).filter((r) => r.ingredientes.some((i) => i.produto === produto.id));
      return { tipo: "produto", titulo: produto.nome, produto, usadoEm };
    }
    case "guias": {
      if (alvo !== undefined) return null; // o guia abre na própria rota (/guia/:id)
      const entradas = guiasDosAtributos(c, area.atributos).map((g) => ({ rotulo: g.titulo, rota: rotaDoGuia(g.id), cor: g.atributo.cor }));
      return { tipo: "lista", titulo, entradas };
    }
    case "mural": {
      const murais = muraisDaArea(c, area);
      if (alvo === undefined) {
        const entradas = murais.map((m) => ({ rotulo: m.nome, resumo: pinos(m.pinos.length), rota: `${rotaSecao}/${m.id}`, cor: area.cor }));
        return { tipo: "lista", titulo, entradas };
      }
      const mural = murais.find((m) => m.id === alvo);
      return mural ? { tipo: "mural", titulo: mural.nome, mural } : null;
    }
    case "trocas": {
      // As listas de troca não dependem da fase: são a referência de uma porção de cada grupo.
      const grupos = c.trocas ?? [];
      if (alvo === undefined) {
        const entradas = grupos.map((g) => ({ rotulo: g.nome, resumo: alimentos(g.alimentos.length), rota: `${rotaSecao}/${g.id}`, cor: area.cor }));
        return { tipo: "lista", titulo, entradas };
      }
      const grupo = grupos.find((g) => g.id === alvo);
      return grupo ? { tipo: "trocas", titulo: grupo.nome, grupo } : null;
    }
  }
}

/**
 * A camada do caminho (os segmentos depois de /lista), com o voltar um nível acima e o título dele. Com `niveis`
 * (o nível atual de cada atributo), a lista de produtos avisa "A partir do nível N" no que ainda não entra na compra.
 */
export function camada(c: Catalogo, caminho: string[], semana: string, ancora: AncoraFimDeSemana, niveis?: Record<Id, number>): Camada | null {
  const corpo = resolver(c, caminho, semana, ancora, niveis);
  if (!corpo) return null;
  const acima = caminho.slice(0, -1);
  if (acima.length === 0) return { ...corpo, voltar: "/lista", voltarRotulo: "Lista" } as Camada;
  const pai = resolver(c, acima, semana, ancora);
  return { ...corpo, voltar: `/lista/${acima.join("/")}`, voltarRotulo: pai?.titulo ?? "Lista" } as Camada;
}

/** O nível mais fundo do caminho que existe, pra o "Não achei isso." voltar até ele. */
export function acimaQueExiste(c: Catalogo, caminho: string[], semana: string, ancora: AncoraFimDeSemana): { rota: string; titulo: string } {
  for (let n = caminho.length - 1; n > 0; n--) {
    const k = resolver(c, caminho.slice(0, n), semana, ancora);
    if (k) return { rota: `/lista/${caminho.slice(0, n).join("/")}`, titulo: k.titulo };
  }
  return { rota: "/lista", titulo: "Lista" };
}
