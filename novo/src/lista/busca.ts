import { guiasDosAtributos } from "../catalogo/consultas";
import type { Catalogo, Id, Instrucao } from "../catalogo/tipos";
import { nomeDoAlimento } from "../catalogo/trocas";
import { rotaDoGuia } from "../rotina/rota-guia";
import { rotaDoItem } from "../rotina/rota-item";
import { areaDaSecao, areaDoProduto, DIAS_SLUG } from "./areas";

// A busca global da Lista. Procura no nome e no texto ligado (instrução, passos, ingredientes, unidade),
// mas o resultado só carrega o rótulo neutro e o tipo: o trecho que casou nunca sai daqui.
// Só devolve o que tem tela: cada rota aponta pra uma camada que existe.

export type TipoResultado = "exercicio" | "item" | "treino" | "produto" | "receita" | "medida" | "guia" | "troca";
export interface ResultadoBusca {
  tipo: TipoResultado;
  id: Id;
  titulo: string; // rótulo neutro (o nome visível)
  rota: string;
}

const MAXIMO = 30;

/** Sem acento, minúscula, espaços colapsados, sem espaço nas pontas. */
export function normalizar(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * O texto de uma instrução que a busca indexa: tudo menos o vídeo, a figura e o `praVoces` (Task 26). O "pra vocês" é
 * íntimo e só aparece com a tela aberta em casa; indexá-lo deixava uma palavra íntima achar um exercício, mesmo com o
 * resultado mostrando só o título neutro.
 */
function textoDaInstrucao(i: Instrucao | undefined): string[] {
  if (!i) return [];
  return [
    i.praQueServe, i.quanto, i.ajusteAparelho ?? "", ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto,
    ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil,
  ];
}

interface Candidato { resultado: ResultadoBusca; titulo: string; texto: string }

function candidatos(c: Catalogo, fase: Id): Candidato[] {
  const lista: Candidato[] = [];
  const incluir = (resultado: ResultadoBusca, texto: string[]) =>
    lista.push({ resultado, titulo: normalizar(resultado.titulo), texto: normalizar(texto.join(" ")) });

  for (const e of c.exercicios) {
    incluir({ tipo: "exercicio", id: e.id, titulo: e.nome, rota: `/exercicio/${e.id}` }, textoDaInstrucao(c.instrucoes[e.instrucao]));
  }
  for (const i of c.itens) {
    incluir({ tipo: "item", id: i.id, titulo: i.nome, rota: rotaDoItem(i) }, textoDaInstrucao(c.instrucoes[i.instrucao]));
  }
  const areaTreino = areaDaSecao(c, "treino");
  if (areaTreino) {
    for (const t of c.treinos) {
      // A camada do treino é a da fase dele, não a atual. O nome se repete entre fases ("Inferior A" em todas): o título
      // leva a fase (Task 26) e é ele que se indexa, então a busca casa pelo nome do treino e também pelo da fase (sem
      // texto de instrução).
      const nomeDaFase = c.fases.find((x) => x.id === t.fase)?.nome;
      incluir({ tipo: "treino", id: t.id, titulo: nomeDaFase ? `${t.nome} · ${nomeDaFase}` : t.nome, rota: `/lista/${areaTreino.id}/${t.fase}/treino/${DIAS_SLUG[t.diaSemana]}` }, []);
    }
  }
  for (const p of c.produtos) {
    const area = areaDoProduto(c, p.atributo);
    if (area) incluir({ tipo: "produto", id: p.id, titulo: p.nome, rota: `/lista/${area.id}/${fase}/produtos/${p.id}` }, [p.unidade]);
  }
  const areaReceitas = areaDaSecao(c, "receitas");
  if (areaReceitas) {
    // A camada de receitas só mostra as do cardápio da fase (rodízios incluídos).
    const daFase = new Set(
      (c.cardapios.find((k) => k.fase === fase)?.refeicoes ?? []).flatMap((r) => [...(r.receita !== undefined ? [r.receita] : []), ...(r.rodizio ?? [])]),
    );
    const nomeDoProduto = new Map(c.produtos.map((p) => [p.id, p.nome]));
    for (const r of c.receitas) {
      if (!daFase.has(r.id)) continue;
      incluir(
        { tipo: "receita", id: r.id, titulo: r.nome, rota: `/lista/${areaReceitas.id}/${fase}/receitas/${r.id}` },
        [...r.passos, ...r.ingredientes.map((i) => nomeDoProduto.get(i.produto) ?? "")],
      );
    }
  }
  // Lote 5: cada lista de troca, pelo nome e pelos alimentos dela (achar um alimento leva à lista que o tem).
  const areaTrocas = areaDaSecao(c, "trocas");
  if (areaTrocas) {
    for (const g of c.trocas ?? []) {
      incluir({ tipo: "troca", id: g.id, titulo: g.nome, rota: `/lista/${areaTrocas.id}/${fase}/trocas/${g.id}` }, g.alimentos.map((a) => nomeDoAlimento(c, a)));
    }
  }
  for (const m of c.medidas) {
    incluir({ tipo: "medida", id: m.id, titulo: m.nome, rota: "/progresso/medidas" }, textoDaInstrucao(c.instrucoes[m.instrucao]));
  }
  // O guia entra só pelo título (E6, Task 5b): o texto dele é longo e corrido, e achar por uma palavra de dentro
  // levaria a um guia sem dizer por quê.
  for (const g of guiasDosAtributos(c)) incluir({ tipo: "guia", id: g.id, titulo: g.titulo, rota: rotaDoGuia(g.id) }, []);
  return lista;
}

/**
 * Até 30 resultados. Todos os termos da consulta precisam aparecer (no nome ou no texto ligado).
 * Ordem: nome que começa com a consulta, depois nome que tem todos os termos, depois o que só casou no texto;
 * dentro de cada grupo, a ordem do catálogo.
 */
export function buscar(c: Catalogo, consulta: string, fase: Id): ResultadoBusca[] {
  const q = normalizar(consulta);
  if (q === "") return [];
  const termos = q.split(" ");
  const achados: { resultado: ResultadoBusca; grupo: number; ordem: number }[] = [];
  candidatos(c, fase).forEach((k, ordem) => {
    const tudo = `${k.titulo} ${k.texto}`;
    if (!termos.every((t) => tudo.includes(t))) return;
    const grupo = k.titulo.startsWith(q) ? 0 : termos.every((t) => k.titulo.includes(t)) ? 1 : 2;
    achados.push({ resultado: k.resultado, grupo, ordem });
  });
  return achados
    .sort((a, b) => a.grupo - b.grupo || a.ordem - b.ordem)
    .slice(0, MAXIMO)
    .map((a) => a.resultado);
}
