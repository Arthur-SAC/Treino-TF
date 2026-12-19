import { PERFIL } from "@perfil";
import { gramasNaPanela } from "./cardapio";
import type { Fatia } from "./juntar";
import type { Cardapio, Catalogo, Id, Instrucao, Momento, Produto, Receita, Refeicao } from "./tipos";

// A revisão de uma área em markdown, pra ler fora do app. Só os testes importam este módulo: nunca entra no bundle
// (pre-flight G44). O nome da área vem de fora como texto: o motor não conhece as áreas do perfil (G1).

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const ORDEM_DOS_DIAS = [1, 2, 3, 4, 5, 6, 0];
const MOMENTO: Record<Momento, string> = { cafe: "Café", almoco: "Almoço", lanche: "Lanche", jantar: "Jantar", sobremesa: "Sobremesa" };

const numero = (n: number) => Math.round(n).toLocaleString("pt-BR");
const g = (n: number) => `${numero(n)} g`;
const porcoes = (n: number) => (n === 1 ? "1 porção" : `${String(n).replace(".", ",")} porções`);
const dias = (ds: number[]) => (ds.length === 7 ? "todo dia" : ORDEM_DOS_DIAS.filter((d) => ds.includes(d)).map((d) => DIAS[d].toLowerCase()).join(", "));
const tempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** Texto numa célula de tabela: sem quebra de linha nem barra solta. */
const celula = (t: string) => t.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

// ─── O que aparece na tela ──────────────────────────────────────────────────

function telaDaFatia(f: Fatia, c: Catalogo): string[] {
  // O rótulo do período que ela vê (o do dia útil; o de folga quando o item só aparece no fim de semana), nunca o id.
  const periodo = (i: { periodo: string; dias: number[] }) => {
    const r = PERFIL.periodos.rotulos;
    const soFimDeSemana = i.dias.length > 0 && i.dias.every((d) => d === 0 || d === 6);
    return (soFimDeSemana ? r.fimDeSemana : r.util)[i.periodo as keyof typeof r.util] ?? i.periodo;
  };
  // O mesmo nome de treino se repete entre fases ("Inferior A" em todas): a fase desfaz a dúvida.
  const fase = (id: string) => c.fases.find((x) => x.id === id)?.nome ?? id;
  const linhas: string[] = [];
  const bloco = (titulo: string, itens: string[]) => {
    if (itens.length > 0) linhas.push(`### ${titulo}`, "", ...itens, "");
  };
  bloco("Fases", (f.fases ?? []).flatMap((x) => [
    `- **${x.nome}** — ${x.descricao}${x.revisarAoChegar ? " _(revisar ao chegar)_" : ""}`,
    ...x.criteriosSaida.map((k) => `  - saída: ${k.descricao}`),
  ]));
  bloco("Atributos", (f.atributos ?? []).flatMap((a) => [
    `- **${a.nome}**`,
    ...a.niveis.map((n) => `  - Nv ${n.numero} · ${n.nome}${n.criterios.length ? `: ${n.criterios.map((k) => k.descricao).join("; ")}` : ""}`),
  ]));
  bloco("Itens da rotina", (f.itens ?? []).map((i) =>
    `- **${i.nome}** — ${i.resumo} _(${periodo(i)}; ${dias(i.dias)}${i.variante ? `; fim de semana ${i.variante}` : ""})_`));
  bloco("Treinos", (f.treinos ?? []).map((t) => `- **${t.nome}** (${fase(t.fase)}) — ${DIAS[t.diaSemana].toLowerCase()}, ${t.exercicios.length} exercícios`));
  bloco("Exercícios", (f.exercicios ?? []).map((e) => `- **${e.nome}**`));
  bloco("Medidas", (f.medidas ?? []).map((m) => `- **${m.nome}** (${m.unidade})`));
  bloco("Produtos", (f.produtos ?? []).map((p) =>
    `- **${p.nome}** — R$ ${p.precoRef.toFixed(2).replace(".", ",")} / ${p.unidade}${p.pronto ? ` · ${p.pronto.estado}: ×${String(p.pronto.fator).replace(".", ",")}` : ""}`));
  bloco("Receitas", (f.receitas ?? []).map((r) =>
    `- **${r.nome}** — rende ${porcoes(r.porcoes)}; por porção ${numero(r.kcalPorcao)} kcal e ${numero(r.proteinaPorcao)} g de proteína`));
  bloco("Áreas", (f.areas ?? []).map((a) => `- **${a.nome}** — ${a.resumo}`));
  bloco("Murais", (f.murais ?? []).flatMap((m) => [`- **${m.nome}**`, ...m.pinos.map((p) => `  - ${p.titulo}${p.nota ? ` — ${p.nota}` : ""}`)]));
  return linhas.length > 0 ? linhas : ["Nada nesta área ainda.", ""];
}

// ─── Instruções ──────────────────────────────────────────────────────────────

function quemUsa(c: Catalogo, id: Id): string[] {
  return [
    ...c.itens.filter((i) => i.instrucao === id).map((i) => `item “${i.nome}”`),
    ...c.exercicios.filter((e) => e.instrucao === id).map((e) => `exercício “${e.nome}”`),
    ...c.medidas.filter((m) => m.instrucao === id).map((m) => `medida “${m.nome}”`),
    ...c.atributos.filter((a) => a.guias?.includes(id)).map((a) => `guia de “${a.nome}”`),
  ];
}

function instrucao(c: Catalogo, id: Id, ins: Instrucao, tituloPraVoces: string): string[] {
  const usos = quemUsa(c, id);
  const espera = new Map((ins.esperas ?? []).map((e) => [e.passo, e.segundos]));
  const v = ins.video;
  return [
    `### ${id}`,
    "",
    ...(usos.length > 0 ? [`_Usada por: ${usos.join(", ")}_`, ""] : []),
    `**Pra que serve:** ${ins.praQueServe}`,
    "",
    `**Quanto:** ${ins.quanto}`,
    "",
    ...(ins.ajusteAparelho ? [`**Ajuste do aparelho:** ${ins.ajusteAparelho}`, ""] : []),
    "**Passo a passo:**",
    "",
    ...ins.passos.map((p, k) => `${k + 1}. ${p}${espera.has(k) ? ` _(espera de ${espera.get(k)} s)_` : ""}`),
    "",
    ins.evidenciaFraca ? `**Pra render mais** _(evidência fraca)_: ${ins.praRenderMais}` : `**Pra render mais:** ${ins.praRenderMais}`,
    "",
    `**Como saber se está certo:** ${ins.comoSaberSeEstaCerto}`,
    "",
    "**Erros comuns:**",
    "",
    ...ins.errosComuns.map((e) => `- ${e}`),
    "",
    "**Como adaptar:**",
    "",
    `- Mais fácil: ${ins.adaptar.maisFacil}`,
    `- Mais difícil: ${ins.adaptar.maisDificil}`,
    "",
    ...(ins.praVoces ? [`**${tituloPraVoces}:** ${ins.praVoces}`, ""] : []),
    ...(v
      ? [`**Vídeo:** ${v.url} — mostra: ${v.mostra}${v.trecho ? ` · trecho ${tempo(v.trecho.inicioS)}–${tempo(v.trecho.fimS)}` : ""} · conferido em ${v.conferidoEm}`, ""]
      : []),
  ];
}

// ─── Cardápio ────────────────────────────────────────────────────────────────

/** O peso no prato da porção do dia: pelo `pronto` do produto, senão o cru (não muda no preparo). */
function noPrato(ing: Receita["ingredientes"][number], produto: Produto | undefined, fracao: number): string {
  if (!produto?.pronto) return g(ing.gramas * fracao);
  // Como a tela de comer: de 5 em 5 g, nunca menos de 5.
  return `${g(Math.max(5, Math.round((ing.gramas * fracao * produto.pronto.fator) / 5) * 5))} ${produto.pronto.estado}`;
}

function dia(c: Catalogo, refeicoes: Refeicao[]): string[] {
  if (refeicoes.length === 0) return ["Nenhuma refeição.", ""];
  const receitas = new Map(c.receitas.map((r) => [r.id, r]));
  const produtos = new Map(c.produtos.map((p) => [p.id, p]));
  const linhas = ["| Refeição | Receita | Ingrediente | Na panela (cru) | No prato |", "| --- | --- | --- | --- | --- |"];
  let kcal = 0;
  let proteina = 0;
  let comRodizio = false;
  for (const r of refeicoes) {
    const ids = r.receita !== undefined ? [r.receita] : (r.rodizio ?? []);
    ids.forEach((id, k) => {
      const receita = receitas.get(id);
      const rodizio = r.rodizio ? `; rodízio ${k + 1} de ${ids.length}` : "";
      if (!receita) {
        linhas.push(`| ${MOMENTO[r.momento]} | ${celula(id)} (receita que não existe${rodizio}) | | | |`);
        return;
      }
      const fracao = r.porcoes / receita.porcoes;
      for (const ing of receita.ingredientes) {
        const produto = produtos.get(ing.produto);
        linhas.push(`| ${MOMENTO[r.momento]} | ${celula(receita.nome)} (${porcoes(r.porcoes)}${rodizio}) | ${celula(produto?.nome ?? ing.produto)} | ${g(gramasNaPanela(ing.gramas, receita.porcoes, r.porcoes, r.porcoesCasal))} | ${noPrato(ing, produto, fracao)} |`);
      }
      // A conta do dia entra uma vez por refeição: no rodízio, pela primeira receita.
      if (k === 0) {
        kcal += receita.kcalPorcao * r.porcoes;
        proteina += receita.proteinaPorcao * r.porcoes;
      }
      if (r.rodizio && ids.length > 1) comRodizio = true;
    });
  }
  return [
    ...linhas,
    "",
    `**Total do dia:** ${numero(kcal)} kcal · ${numero(proteina)} g de proteína${comRodizio ? " _(rodízio pela 1ª receita)_" : ""}`,
    "",
  ];
}

function cardapio(c: Catalogo, k: Cardapio): string[] {
  const nome = c.fases.find((f) => f.id === k.fase)?.nome ?? k.fase;
  const linhas = [`### ${nome}`, ""];
  for (const d of ORDEM_DOS_DIAS) {
    const doDia = k.refeicoes.filter((r) => r.dias.includes(d));
    if (doDia.some((r) => r.fimDeSemana !== undefined)) {
      for (const v of ["A", "B"] as const) {
        linhas.push(`#### ${DIAS[d]} · fim de semana ${v}`, "", ...dia(c, doDia.filter((r) => r.fimDeSemana === undefined || r.fimDeSemana === v)));
      }
    } else {
      linhas.push(`#### ${DIAS[d]}`, "", ...dia(c, doDia));
    }
  }
  return linhas;
}

// ─── A revisão ───────────────────────────────────────────────────────────────

/**
 * A área `area` em markdown: primeiro o que aparece na tela (rótulos visíveis da fatia), depois as instruções da fatia
 * com os 8 campos na ordem da estrutura, e o cardápio dia a dia quando a fatia traz cardápio. `c` é o catálogo inteiro
 * (pra achar receitas, produtos, fases e quem usa cada instrução); `fatia` diz o que é da área.
 */
export function paraMarkdown(c: Catalogo, area: string, fatia: Fatia, opcoes?: { tituloPraVoces: string }): string {
  const tituloPraVoces = opcoes?.tituloPraVoces ?? "Pra vocês";
  const instrucoes = Object.entries(fatia.instrucoes ?? {});
  const linhas = [
    `# Revisão: ${area}`,
    "",
    "## O que aparece na tela",
    "",
    ...telaDaFatia(fatia, c),
    "## Instruções",
    "",
    ...(instrucoes.length > 0 ? instrucoes.flatMap(([id, ins]) => instrucao(c, id, ins, tituloPraVoces)) : ["Nenhuma instrução nesta área.", ""]),
    ...(fatia.cardapios?.length ? ["## Cardápio", "", ...fatia.cardapios.flatMap((k) => cardapio(c, k))] : []),
  ];
  return `${linhas.join("\n").trimEnd()}\n`;
}
