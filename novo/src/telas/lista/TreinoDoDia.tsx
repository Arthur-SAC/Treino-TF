import { Fragment } from "react";
import { Link } from "react-router-dom";
import { CATALOGO } from "../../catalogo";
import type { Treino } from "../../catalogo/tipos";
import { prescricaoEmTexto } from "../../treino/linhas";
import { CARD, PRESSIONA, TOQUE_INVISIVEL } from "../../ui/estilos";

const nome = new Map(CATALOGO.exercicios.map((e) => [e.id, e.nome]));

// O treino do dia, só pra ver: cada exercício com a prescrição e as alternativas. Nada aqui marca nem abre sessão;
// "Começar treino" leva à sessão, que é onde se registra.
export function TreinoDoDia({ treino }: { treino: Treino }) {
  return (
    <div className="space-y-3">
      <p className="text-texto-secundario">{treino.nome}</p>
      <ul aria-label="Exercícios" className={`${CARD} divide-y divide-divisoria px-3`}>
        {treino.exercicios.map((p, i) => (
          <li key={`${p.exercicio}-${i}`} className="py-1">
            <Link to={`/exercicio/${p.exercicio}`} className={`${PRESSIONA} flex items-center gap-3`}>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{nome.get(p.exercicio)}</span>
                <span className="block text-sm text-texto-secundario">{prescricaoEmTexto(p)}</span>
              </span>
              <span aria-hidden="true" className="text-texto-secundario">
                ›
              </span>
            </Link>
            {/* Uma caixa por alternativa (flex-wrap): a linha quebra entre itens e o "ou"/"·" vai junto do item que ele
                apresenta, nunca pendurado no fim da linha de cima. O toque de 44 px é a área invisível do TOQUE_INVISIVEL
                (Task 26): com min-h-toque cada linha ganhava ~24 px de vão. */}
            <p data-alternativas className="flex flex-wrap items-center gap-x-1 pb-1.5 text-sm leading-6 text-texto-secundario">
              {p.alternativas.map((id, i) => (
                <Fragment key={id}>
                  {/* Espaço só pro texto lido (leitor de tela): no flex, texto só de espaço não ocupa lugar; o vão é o gap. */}
                  {i > 0 && " "}
                  <span className="flex min-w-0 items-center">
                    <span className="whitespace-pre">{i === 0 ? "ou " : "· "}</span>
                    <Link to={`/exercicio/${id}`} className={`${TOQUE_INVISIVEL} flex min-w-0 items-center font-semibold text-texto`}>
                      {nome.get(id)}
                    </Link>
                  </span>
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <Link
        to={`/treino/${treino.id}`}
        className={`${PRESSIONA} flex w-full items-center justify-center rounded-2xl bg-acao px-4 text-base font-bold text-card`}
      >
        Começar treino
      </Link>
    </div>
  );
}
