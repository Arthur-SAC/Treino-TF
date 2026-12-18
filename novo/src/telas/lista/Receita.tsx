import { CATALOGO } from "../../catalogo";
import type { Receita as TReceita } from "../../catalogo/tipos";
import { porcoes } from "../../lista/camadas";
import { gramasPorPorcao } from "../../lista/compras";
import { CARD } from "../../ui/estilos";

/** "1.250 g": grama sempre inteira, com o separador de milhar. */
export const gramas = (g: number) => `${Math.round(g).toLocaleString("pt-BR")} g`;
export const NOME_PRODUTO = new Map(CATALOGO.produtos.map((p) => [p.id, p.nome]));

// A receita em gramas: a panela inteira e a porção, lado a lado. Nada de seletor de multiplicar.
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
              <span className="whitespace-nowrap">{`${gramas(i.gramas)} na panela ·`}</span>{" "}
              <span className="whitespace-nowrap">{`${gramas(porPorcao[n].gramas)} por porção`}</span>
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
