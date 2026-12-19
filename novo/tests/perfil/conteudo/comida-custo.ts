import { CATALOGO } from "@/catalogo";
import { comprasDaSemana } from "@/lista/compras";
import { semanaSeguinte } from "@/lista/semana";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL } from "@perfil";

// O custo da comida (E6, Task 6): a soma do `valor` dos itens de alimento da Compras, semana a semana, marcando tudo
// como comprado (a reposição de azeite, whey e aveia anda como na vida). Vai pra revisão em markdown, nunca contra um
// número no teste (os preços são estimativa de mercado).

const reais = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Custo de comida de `semanas` semanas seguidas a partir de `inicio`, por semana, com whey e creatina à parte. */
export function custoDaComida(fase: string, inicio: string, semanas: number) {
  const ultimaCompra: Record<string, string> = {};
  const porSemana: { semana: string; total: number; whey: number; creatina: number }[] = [];
  let semana = inicio;
  for (let n = 0; n < semanas; n++) {
    const itens = comprasDaSemana(CATALOGO, fase, semana, { ancora: ANCORA_PADRAO, ultimaCompra }).filter((i) => i.tipo === "alimento");
    for (const i of itens) ultimaCompra[i.produto] = semana;
    const total = itens.reduce((s, i) => s + i.valor, 0);
    const de = (p: string) => itens.filter((i) => i.produto === p).reduce((s, i) => s + i.valor, 0);
    porSemana.push({ semana, total, whey: de("whey"), creatina: de("creatina") });
    semana = semanaSeguinte(semana);
  }
  return porSemana;
}

/** O trecho de custo da revisão de comida: 16 semanas (duas voltas do rodízio, um pote de creatina) e a média de 4. */
export function custoEmMarkdown(): string {
  const linhas = ["## Custo estimado (preço de referência, conferir no mercado)", ""];
  for (const fase of ["fundacao", "construcao"]) {
    const nome = CATALOGO.fases.find((f) => f.id === fase)?.nome ?? fase;
    const s = custoDaComida(fase, "2026-W52", 16);
    const total = s.reduce((t, x) => t + x.total, 0);
    const whey = s.reduce((t, x) => t + x.whey, 0);
    const creatina = s.reduce((t, x) => t + x.creatina, 0);
    linhas.push(`### ${nome}`, "", "| Semana | Comida | Só o whey | Só a creatina |", "| --- | --- | --- | --- |");
    for (const x of s) linhas.push(`| ${x.semana} | ${reais(x.total)} | ${reais(x.whey)} | ${reais(x.creatina)} |`);
    linhas.push(
      "",
      `**Média de 4 semanas:** ${reais(total / 4)} de comida, dos quais ${reais(whey / 4)} de whey e ${reais(creatina / 4)} de creatina (um pote dura 100 dias: na prática, uns R$ 21 por mês). Comida fica fora da verba de cuidado (${reais(PERFIL.metas.verbaCuidadoMes)}).`,
      "",
    );
  }
  return linhas.join("\n");
}
