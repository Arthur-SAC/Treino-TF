import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { Atributo, Id } from "../../catalogo/tipos";
import { nivelAtual, type ContextoAvaliacao } from "../../rotina/niveis";
import { SOMBRA_CARD } from "../../ui/estilos";
import { Icone } from "../../ui/icones";
import { usaMovimentoReduzido } from "../../ui/movimento";
import { COR_ATRIBUTO } from "../../ui/tema";
import { Toque } from "../../ui/Toque";

interface Props {
  atributos: Atributo[];
  ctx: ContextoAvaliacao | undefined; // enquanto carrega: nome sem nível (nada de "Nv 1" que vira "Nv 2")
  onAbrirAtributo: (id: Id) => void;
  pulsar?: Id; // o chip que acabou de subir de nível: pulsa uma vez (nada com movimento reduzido)
}

const PULSO = { scale: [1, 1.08, 1] };

// Carrossel de atributos: rola de lado com encaixe, sem barra de rolagem e sem estourar a página
// (o -mx-4 só ocupa o respiro da casca).
export function Chips({ atributos, ctx, onAbrirAtributo, pulsar }: Props) {
  const lista = useRef<HTMLUListElement>(null);
  const reduzido = usaMovimentoReduzido();

  // O chip que subiu entra na vista do carrossel (sem rolar a página).
  useEffect(() => {
    if (!pulsar || !lista.current) return;
    const chip = lista.current.querySelector<HTMLElement>(`[data-atributo="${pulsar}"]`);
    chip?.scrollIntoView?.({ behavior: reduzido ? "auto" : "smooth", block: "nearest", inline: "nearest" });
  }, [pulsar, reduzido]);

  if (atributos.length === 0) return null;
  return (
    <ul
      ref={lista}
      aria-label="Atributos da fase"
      className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {atributos.map((a) => {
        const nivel = ctx ? nivelAtual(a, ctx) : null;
        return (
          <motion.li
            key={a.id}
            data-testid="chip-atributo"
            data-atributo={a.id}
            className="shrink-0 snap-start"
            initial={false}
            animate={pulsar === a.id && !reduzido ? PULSO : { scale: 1 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <Toque
              onPress={() => onAbrirAtributo(a.id)}
              aria-label={nivel === null ? a.nome : `${a.nome}, nível ${nivel}`}
              // A cor do atributo vai no ícone, não numa borda (borda lateral em card arredondado vira meia-lua).
              className={`flex min-w-[6rem] items-center gap-2 rounded-2xl bg-card px-3 py-2 ${SOMBRA_CARD}`}
            >
              <span aria-hidden="true" style={{ color: COR_ATRIBUTO[a.cor] }}>
                <Icone id={`atributo:${a.id}`} className="h-5 w-5 [&>svg]:h-5 [&>svg]:w-5" />
              </span>
              <span className="leading-tight">
                <span className="block whitespace-nowrap text-xs text-texto-secundario">{a.nome}</span>
                <span className="block text-sm font-bold">{nivel === null ? " " : `Nv ${nivel}`}</span>
              </span>
            </Toque>
          </motion.li>
        );
      })}
    </ul>
  );
}
