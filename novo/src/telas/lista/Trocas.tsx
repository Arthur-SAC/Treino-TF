import { CATALOGO } from "../../catalogo";
import { gramasNaPanela } from "../../catalogo/cardapio";
import type { AlimentoDeTroca, GrupoDeTroca, Receita as TReceita } from "../../catalogo/tipos";
import { nomeDoAlimento, type OpcaoDeTroca } from "../../catalogo/trocas";
import { CARD, LINK } from "../../ui/estilos";
import { PERFIL } from "@perfil";
import { gramas, PesosDoIngrediente, pesoCru, pesoDePesar } from "./Receita";

// As listas de troca (lote 5): na refeição aberta, o "Trocar por…" de cada ingrediente com a grama já feita; na Lista,
// a referência de uma porção de cada grupo. É só consulta: nada muda o cardápio nem a compra.

/**
 * O peso de pesar do alimento da troca, no mesmo formato do ingrediente (pronto de 5 em 5 g, com o estado). Os dois
 * pesos saem do mesmo cru arredondado ao grama; com fator 1 (o peso não muda no preparo), o pronto é o próprio cru, sem
 * o arredondamento de 5 em 5, pra os dois números nunca divergirem.
 */
export function pesoDoAlimento(a: AlimentoDeTroca, gramasCru: number): string {
  if (a.produto !== undefined) return pesoDePesar(a.produto, gramasCru);
  const cru = Math.round(gramasCru);
  if (!a.pronto) return gramas(cru);
  if (a.pronto.fator === 1) return `${gramas(cru)} ${a.pronto.estado}`;
  return `${gramas(Math.max(5, Math.round((cru * a.pronto.fator) / 5) * 5))} ${a.pronto.estado}`;
}

/** O cru do alimento, dito cru quando muda no preparo. */
export function cruDoAlimento(a: AlimentoDeTroca, gramasCru: number): string {
  if (a.produto !== undefined) return pesoCru(a.produto, gramasCru);
  return a.pronto ? `${gramas(gramasCru)} cru` : gramas(gramasCru);
}

const numero = (n: number) => Math.round(n).toLocaleString("pt-BR");
/** O dia com esta troca (e só ela). */
export const oDiaFica = (o: Pick<OpcaoDeTroca, "kcalDia" | "proteinaDia">) => `O dia fica em ${numero(o.kcalDia)} kcal · ${numero(o.proteinaDia)} g de proteína`;
export const AVISO_SOMA = "Cada troca é conferida sozinha; duas trocas no mesmo dia somam.";

/**
 * O "Trocar por…" de um ingrediente da refeição: fechado, uma linha de 44 px; aberto, cada troca com o peso do prato
 * e o da panela, já nas porções dela (a mesma conta do ingrediente, só com a grama da troca). Sem troca, nada.
 */
export function TrocarPor({ nome, opcoes, receita, gramasDaReceita, porcoesDela, casal }: {
  nome: string;
  opcoes: OpcaoDeTroca[];
  receita: TReceita;
  gramasDaReceita: number; // o cru do ingrediente na panela inteira da receita
  porcoesDela: number;
  casal?: number;
}) {
  if (opcoes.length === 0) return null;
  const nota = opcoes[0].grupo.nota;
  return (
    <details>
      <summary className={`${LINK} cursor-pointer list-none gap-1 [&::-webkit-details-marker]:hidden ${PERFIL.marca.classes.rotulo}`}>
        Trocar por…
        <span aria-hidden="true">▾</span>
      </summary>
      <p className="pl-3 text-texto-secundario">{AVISO_SOMA}</p>
      {nota && <p className="pl-3 text-texto-secundario">{nota}</p>}
      <ul aria-label={`Trocas de ${nome}`} className="space-y-1 pb-1 pl-3">
        {opcoes.map((o) => {
          const daReceita = gramasDaReceita * o.fator;
          return (
            <li key={o.nome} className="flex flex-col">
              <span className="min-w-0 break-words">{o.nome}</span>
              <span className="tabular-nums text-texto-secundario">
                <PesosDoIngrediente
                  prato={pesoDoAlimento(o.alimento, (daReceita * porcoesDela) / receita.porcoes)}
                  panela={cruDoAlimento(o.alimento, gramasNaPanela(daReceita, receita.porcoes, porcoesDela, casal))}
                />
              </span>
              <span className="text-texto-secundario">{oDiaFica(o)}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

const MACRO = { proteina: "proteína", carboidrato: "carboidrato" } as const;

/** A lista de um grupo na Lista: uma porção de cada alimento, pronto e cru, todas equivalentes. */
export function ListaDeTroca({ grupo }: { grupo: GrupoDeTroca }) {
  return (
    <div className="space-y-3">
      <p className="text-texto-secundario">
        {`${grupo.nota ? `${grupo.nota} ` : ""}Uma porção de cada um vale o mesmo: perto de ${grupo.porcao.kcal.toLocaleString("pt-BR")} kcal e ${grupo.porcao.macro.toLocaleString("pt-BR")} g de ${MACRO[grupo.macro]}. Na refeição aberta, o "Trocar por…" já mostra a grama do seu prato.`}
      </p>
      <ul aria-label={grupo.nome} className={`${CARD} divide-y divide-divisoria px-3`}>
        {grupo.alimentos.map((a) => {
          const pronto = pesoDoAlimento(a, a.gramas);
          const cru = cruDoAlimento(a, a.gramas);
          return (
            <li key={a.produto ?? a.nome} className="flex min-h-toque flex-col justify-center py-2">
              <span className="min-w-0 break-words font-semibold">{nomeDoAlimento(CATALOGO, a)}</span>
              <span className="text-sm tabular-nums text-texto-secundario">
                {pronto === cru ? <span className="whitespace-nowrap">{pronto}</span> : (
                  <>
                    <span className="whitespace-nowrap">{`${pronto} ·`}</span> <span className="whitespace-nowrap">{cru}</span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
