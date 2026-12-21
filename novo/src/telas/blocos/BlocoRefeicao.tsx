import { useId, type ReactNode } from "react";
import { CATALOGO } from "../../catalogo";
import { gramasNaPanela, refeicaoDoDia, totaisDoDia } from "../../catalogo/cardapio";
import { trocasDoIngrediente } from "../../catalogo/trocas";
import type { Momento } from "../../catalogo/tipos";
import { useAncoraFimDeSemana } from "../../dados/fim-de-semana";
import { porcoes } from "../../lista/camadas";
import { useDia } from "../../rotina/useDia";
import { NOME_MOMENTO } from "../lista/CardapioDoDia";
import { NOME_PRODUTO, PesosDoIngrediente, pesoCru, pesoDePesar } from "../lista/Receita";
import { TrocarPor } from "../lista/Trocas";
import { PERFIL } from "@perfil";

const numero = (n: number) => n.toLocaleString("pt-BR");

function Caixa({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-2xl bg-card px-3 py-2.5 text-sm leading-relaxed">
      <h2 id={id} className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${PERFIL.marca.classes.rotulo}`}>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/**
 * O prato do momento no dia, dentro do item aberto: cada ingrediente com o peso de pesar ("no prato", pronto quando
 * muda no preparo, pelas porções dela) e a panela crua ("na panela", o que se compra e cozinha). O "no prato" sai do
 * `Produto.pronto` (E6: o `noPrato` por receita saiu). Nada aparece antes de a fase e a âncora do fim de semana
 * carregarem: nunca um prato que vira outro. Lote 5: o ingrediente de um grupo de troca ganha o "Trocar por…", só com as
 * trocas que mantêm o dia dentro dos limites do perfil (é consulta: o cardápio e a compra não mudam).
 */
export function BlocoRefeicao({ momento, hoje }: { momento: Momento; hoje: string }) {
  const dia = useDia(hoje);
  const ancora = useAncoraFimDeSemana();
  // O lugar do bloco existe desde o primeiro quadro (Task 26): os passos embaixo não pulam quando o prato chega.
  if (!dia || !ancora) return <div aria-hidden="true" data-testid="bloco-refeicao-reserva" className="min-h-[14rem] rounded-2xl bg-card" />;

  const { receitas, livre } = refeicaoDoDia(CATALOGO, dia.fase.id, hoje, momento, ancora);
  if (livre) {
    return (
      <Caixa titulo="Noite livre">
        <p>Sexta à noite não tem prato no cardápio: nada pra pesar.</p>
      </Caixa>
    );
  }

  const titulo = `${NOME_MOMENTO[momento]} de hoje`;
  if (receitas.length === 0) {
    return (
      <Caixa titulo={titulo}>
        <p>O cardápio desta fase não tem prato pra este momento hoje.</p>
      </Caixa>
    );
  }

  const kcal = receitas.reduce((s, r) => s + r.receita.kcalPorcao * r.porcoes, 0);
  const proteina = receitas.reduce((s, r) => s + r.receita.proteinaPorcao * r.porcoes, 0);
  const doDia = totaisDoDia(CATALOGO, dia.fase.id, hoje, ancora);

  return (
    <Caixa titulo={titulo}>
      <div className="space-y-2">
        {receitas.map(({ receita, porcoes: n, casal }, k) => (
          <div key={`${receita.id}-${k}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-semibold">{receita.nome}</span>
              <span className="text-texto-secundario">{porcoes(n)}</span>
            </div>
            <ul aria-label={`Ingredientes: ${receita.nome}`} className="divide-y divide-divisoria">
              {receita.ingredientes.map((ing, j) => (
                <li key={`${ing.produto}-${j}`} className="flex flex-col py-1.5">
                  <span className="min-w-0 break-words">{NOME_PRODUTO.get(ing.produto)}</span>
                  {/* Cabe numa linha ou quebra depois do "·", nunca no meio do número. */}
                  <span className="tabular-nums text-texto-secundario">
                    <PesosDoIngrediente
                      prato={pesoDePesar(ing.produto, (ing.gramas * n) / receita.porcoes)}
                      panela={pesoCru(ing.produto, gramasNaPanela(ing.gramas, receita.porcoes, n, casal))}
                    />
                  </span>
                  <TrocarPor
                    nome={NOME_PRODUTO.get(ing.produto) ?? ing.produto}
                    opcoes={trocasDoIngrediente(CATALOGO, PERFIL.metas.trocas, dia.fase.id, doDia, receita, ing.produto, n)}
                    receita={receita}
                    gramasDaReceita={ing.gramas}
                    porcoesDela={n}
                    casal={casal}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="font-semibold">{`Nesta refeição: ${numero(kcal)} kcal · ${numero(proteina)} g de proteína`}</p>
        <p className="text-texto-secundario">{`No dia: ${numero(doDia.kcal)} kcal · ${numero(doDia.proteina)} g de proteína`}</p>
      </div>
    </Caixa>
  );
}
