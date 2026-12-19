import { Link } from "react-router-dom";
import { CATALOGO } from "../../catalogo";
import { guiasDosAtributos } from "../../catalogo/consultas";
import type { Atributo } from "../../catalogo/tipos";
import { nivelAtual, type ContextoAvaliacao } from "../../rotina/niveis";
import { rotaDoGuia } from "../../rotina/rota-guia";
import { CARD, PRESSIONA, SOMBRA_CARD } from "../../ui/estilos";
import { COR_ATRIBUTO } from "../../ui/tema";
import { LinhaCriterio } from "./LinhaCriterio";

interface Props {
  atributo: Atributo;
  ctx: ContextoAvaliacao | undefined;
  hoje: string;
}

/**
 * Os guias do atributo, cada um um link pra tela dele. Tocar navega sem fechar a folha (contrato da `<Folha>`:
 * nunca `navigate()` no `onFechar`), com `replace`: o guia toma o lugar da entrada que a folha empilhou, e o voltar
 * dele cai no Início sem deixar entrada morta no histórico.
 */
function GuiasDoAtributo({ atributo }: { atributo: Atributo }) {
  const guias = guiasDosAtributos(CATALOGO, [atributo.id]);
  if (guias.length === 0) return null;
  return (
    <>
      <h3 id={`guias-${atributo.id}`} className="mt-4 font-titulo text-lg">
        Guias
      </h3>
      <ul aria-labelledby={`guias-${atributo.id}`} className={`${CARD} mt-2 divide-y divide-divisoria px-3`}>
        {guias.map((g) => (
          <li key={g.id}>
            <Link to={rotaDoGuia(g.id)} replace className={`${PRESSIONA} flex items-center gap-3 py-2`}>
              <span className="min-w-0 flex-1 break-words font-semibold leading-snug">{g.titulo}</span>
              <span aria-hidden="true" className="text-texto-secundario">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Conteúdo da folha do atributo: o nível atual, a escada inteira, o que falta pra subir e os guias. */
export function FolhaAtributo({ atributo, ctx, hoje }: Props) {
  if (!ctx) return <p className="py-4 text-sm text-texto-secundario">Carregando…</p>;
  const cor = COR_ATRIBUTO[atributo.cor];
  const atual = nivelAtual(atributo, ctx);
  const niveis = [...atributo.niveis].sort((a, b) => a.numero - b.numero);

  return (
    <div className="pb-2">
      <p className="text-sm font-bold" style={{ color: cor }}>
        Nível {atual} de {niveis.length}
      </p>
      <ol className="mt-3 space-y-2">
        {niveis.map((n) => {
          const eAtual = n.numero === atual;
          const passou = n.numero < atual;
          return (
            <li
              key={n.numero}
              aria-current={eAtual ? "step" : undefined}
              className={`rounded-2xl px-3 py-2 ${eAtual ? `bg-card ${SOMBRA_CARD}` : ""}`}
            >
              <div className="flex min-h-toque items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    eAtual || passou ? "text-card" : "border-trilho text-texto-secundario"
                  }`}
                  style={eAtual || passou ? { backgroundColor: cor, borderColor: cor } : undefined}
                >
                  {passou ? "✓" : n.numero}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-tight">
                    Nv {n.numero} · {n.nome}
                  </span>
                  {eAtual && (
                    <span className="block text-xs font-bold uppercase tracking-widest" style={{ color: cor }}>
                      você está aqui
                    </span>
                  )}
                </span>
              </div>
              {/* Acima do atual: o que falta. No atual e abaixo: o que valeu, com o "Desfazer" do declarado. */}
              {n.criterios.length > 0 && (
                <ul className="ml-11 divide-y divide-divisoria">
                  {n.criterios.map((c) => (
                    <LinhaCriterio key={c.id} criterio={c} ctx={ctx} hoje={hoje} cor={cor} />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      <GuiasDoAtributo atributo={atributo} />
    </div>
  );
}
