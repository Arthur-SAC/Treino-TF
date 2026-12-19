import { Link } from "react-router-dom";
import type { Momento, Receita } from "../../catalogo/tipos";
import { CARD, PRESSIONA } from "../../ui/estilos";
import { porcoes } from "../../lista/camadas";
import { NOME_PRODUTO, pesoDePesar } from "./Receita";

export const NOME_MOMENTO: Record<Momento, string> = {
  cafe: "Café",
  almoco: "Almoço",
  lanche: "Lanche",
  jantar: "Jantar",
  sobremesa: "Sobremesa",
};

interface Props {
  refeicoes: { momento: Momento; receita: Receita; porcoes: number }[];
  variante?: "A" | "B";
  /** Rota da receita na camada de receitas; sem ela, o nome não é link. */
  rotaReceita?: (id: string) => string;
}

// O que ela come no dia, com as gramas daquele dia já feitas (as porções do dia sobre a panela). Nunca "multiplique".
export function CardapioDoDia({ refeicoes, variante, rotaReceita }: Props) {
  return (
    <div className="space-y-3">
      {variante && <p className="font-semibold">{`Fim de semana ${variante}`}</p>}
      {refeicoes.length === 0 && <p className="text-texto-secundario">Nenhuma refeição neste dia.</p>}
      {refeicoes.map(({ momento, receita, porcoes: n }, i) => {
        const id = `refeicao-${i}`;
        return (
          <section key={`${momento}-${receita.id}-${i}`} aria-labelledby={id} className={`${CARD} px-3 py-2`}>
            <h2 id={id} className="text-xs font-bold uppercase tracking-widest text-texto-secundario">
              {NOME_MOMENTO[momento]}
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              {rotaReceita ? (
                <Link to={rotaReceita(receita.id)} className={`${PRESSIONA} inline-flex items-center font-semibold`}>
                  {receita.nome}
                </Link>
              ) : (
                <span className="font-semibold">{receita.nome}</span>
              )}
              <span className="text-sm text-texto-secundario">{porcoes(n)}</span>
            </div>
            <ul aria-label={`Ingredientes: ${receita.nome}`} className="divide-y divide-divisoria">
              {receita.ingredientes.map((ing, j) => (
                <li key={`${ing.produto}-${j}`} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                  <span>{NOME_PRODUTO.get(ing.produto)}</span>
                  <span className="whitespace-nowrap tabular-nums text-texto-secundario">{`${pesoDePesar(ing.produto, (ing.gramas * n) / receita.porcoes)} no prato`}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
