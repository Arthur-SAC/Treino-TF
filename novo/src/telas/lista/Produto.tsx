import { Link } from "react-router-dom";
import { PERFIL } from "@perfil";
import type { Lugar, Produto as TProduto, Receita } from "../../catalogo/tipos";
import { CARD, PRESSIONA } from "../../ui/estilos";
import { gramas } from "./Receita";

export const NOME_LUGAR: Record<Lugar, string> = { mercado: "Mercado", farmacia: "Farmácia", online: "Online" };

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function quantoDura(p: TProduto): string {
  if (p.duraDias !== undefined) return `1 ${p.unidade} dura ${p.duraDias} dias`;
  if (p.atributo === PERFIL.atributoComida) return "Entra na compra da semana pelo cardápio";
  return "Compra uma vez só";
}

interface Props {
  produto: TProduto;
  usadoEm: Receita[];
  rotaReceita?: (id: string) => string;
}

export function Produto({ produto, usadoEm, rotaReceita }: Props) {
  const linhas: [string, string][] = [
    ["Onde comprar", NOME_LUGAR[produto.lugar]],
    ["Preço de referência", `${reais(produto.precoRef)} por ${produto.unidade}`],
    ["Quanto dura", quantoDura(produto)],
  ];
  return (
    <div className="space-y-3">
      <ul aria-label="Sobre o produto" className={`${CARD} divide-y divide-divisoria px-3`}>
        {linhas.map(([rotulo, valor]) => (
          <li key={rotulo} className="flex min-h-toque flex-wrap items-center justify-between gap-x-3 py-2">
            <span className="text-sm text-texto-secundario">{rotulo}</span>
            <span className="font-semibold">{valor}</span>
          </li>
        ))}
      </ul>
      {usadoEm.length > 0 && rotaReceita && (
        <>
          <h2 id="usado-em" className="font-titulo text-xl">
            Usado em
          </h2>
          <ul aria-labelledby="usado-em" className={`${CARD} divide-y divide-divisoria px-3`}>
            {usadoEm.map((r) => {
              const g = r.ingredientes.filter((i) => i.produto === produto.id).reduce((s, i) => s + i.gramas, 0);
              return (
                <li key={r.id}>
                  <Link to={rotaReceita(r.id)} className={`${PRESSIONA} flex items-center gap-3 py-2`}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{r.nome}</span>
                      <span className="block text-sm tabular-nums text-texto-secundario">{`${gramas(g)} na panela`}</span>
                    </span>
                    <span aria-hidden="true" className="text-texto-secundario">
                      ›
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
