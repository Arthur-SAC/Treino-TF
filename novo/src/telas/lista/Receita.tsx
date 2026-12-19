import { CATALOGO } from "../../catalogo";
import type { Receita as TReceita } from "../../catalogo/tipos";
import { porcoes } from "../../lista/camadas";
import { gramasPorPorcao } from "../../lista/compras";
import { quantidadeEmDoses } from "../../catalogo/quantidade";
import { CARD } from "../../ui/estilos";

/** "1.250 g": grama sempre inteira, com o separador de milhar. */
export const gramas = (g: number) => `${Math.round(g).toLocaleString("pt-BR")} g`;
export const NOME_PRODUTO = new Map(CATALOGO.produtos.map((p) => [p.id, p.nome]));
const PRODUTO = new Map(CATALOGO.produtos.map((p) => [p.id, p]));
const PRONTO = new Map(CATALOGO.produtos.flatMap((p) => (p.pronto ? [[p.id, p.pronto] as const] : [])));

/**
 * O peso que vai pra balança na hora de montar o prato: pronto (de 5 em 5 g) pra quem muda no preparo, com o
 * estado escrito ("195 g cozido"); o resto, igual ao cru. Nunca mostra cru sem dizer que é cru.
 */
export function pesoDePesar(produto: string, gramasCru: number): string {
  const doses = quantidadeEmDoses(PRODUTO.get(produto), gramasCru);
  if (doses) return doses; // contado em cápsulas: nada de gramas
  const pronto = PRONTO.get(produto);
  if (!pronto) return gramas(gramasCru);
  return `${gramas(Math.max(5, Math.round((gramasCru * pronto.fator) / 5) * 5))} ${pronto.estado}`;
}
/** O cru, dito cru quando o produto muda no preparo: é o que a compra conta. */
export const pesoCru = (produto: string, g: number) =>
  quantidadeEmDoses(PRODUTO.get(produto), g) ?? (PRONTO.has(produto) ? `${gramas(g)} cru` : gramas(g));

/**
 * As duas gramas de um ingrediente, no mesmo formato em toda tela de comida: "no prato · na panela" quando diferem
 * (o que muda no preparo, ou a porção menor que a panela); uma linha só, "125 g", quando são a mesma (sardinha, tomate).
 * Cabe numa linha ou quebra depois do "·", nunca no meio do número.
 */
export function PesosDoIngrediente({ prato, panela }: { prato: string; panela: string }) {
  if (prato === panela) return <span className="whitespace-nowrap">{prato}</span>;
  return (
    <>
      <span className="whitespace-nowrap">{`${prato} no prato ·`}</span> <span className="whitespace-nowrap">{`${panela} na panela`}</span>
    </>
  );
}

// A receita em gramas: "no prato" (uma porção, no peso de pesar, pronto quando muda no preparo) e "na panela" (o cru
// da receita inteira), lado a lado. Os mesmos dois rótulos de toda tela de comida (Task 26).
// Nada de seletor de multiplicar.
export function Receita({ receita }: { receita: TReceita }) {
  const porPorcao = gramasPorPorcao(receita); // na mesma ordem dos ingredientes
  return (
    <div className="space-y-3">
      <div>
        <p className="font-semibold">{`Rende ${porcoes(receita.porcoes)}`}</p>
        <p className="text-sm text-texto-secundario">{`${receita.kcalPorcao} kcal · ${receita.proteinaPorcao} g de proteína por porção`}</p>
      </div>
      <h2 id="ingredientes" className="font-titulo text-xl">
        Ingredientes
      </h2>
      <ul aria-labelledby="ingredientes" className={`${CARD} divide-y divide-divisoria px-3`}>
        {receita.ingredientes.map((i, n) => (
          // Sempre empilhado (nome em cima, gramas embaixo): todas as linhas com o mesmo ritmo.
          <li key={`${i.produto}-${n}`} className="flex min-h-toque flex-col justify-center py-2">
            <span className="min-w-0 break-words font-semibold">{NOME_PRODUTO.get(i.produto)}</span>
            {/* Cabe numa linha ou quebra depois do "·", nunca no meio do número. */}
            <span className="text-sm tabular-nums text-texto-secundario">
              <PesosDoIngrediente prato={pesoDePesar(i.produto, porPorcao[n].gramas)} panela={pesoCru(i.produto, i.gramas)} />
            </span>
          </li>
        ))}
      </ul>
      <h2 id="modo-de-fazer" className="font-titulo text-xl">
        Modo de fazer
      </h2>
      <ol aria-labelledby="modo-de-fazer" className={`${CARD} list-decimal space-y-2 py-3 pl-8 pr-3`}>
        {receita.passos.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ol>
    </div>
  );
}
