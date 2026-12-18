import type { ItemRotina } from "../catalogo/tipos";
import { Check } from "./Check";
import { Toque } from "./Toque";

interface Props {
  item: ItemRotina;
  feito: boolean;
  onMarcar: (feito: boolean) => void;
  onAbrir: () => void;
}

// Linha de item: o check (à esquerda) é a única parte que marca; o resto da linha só abre.
// Os dois são botões irmãos, nunca um dentro do outro.
export function ItemLinha({ item, feito, onMarcar, onAbrir }: Props) {
  return (
    <div className="flex items-center gap-1">
      <Check feito={feito} onChange={onMarcar} rotulo={item.nome} />
      <Toque
        onPress={onAbrir}
        aria-label={`Abrir ${item.nome}`}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pr-1"
      >
        <span className="min-w-0 flex-1">
          <span className={`block break-words text-base ${feito ? "text-concluido" : "text-texto"}`}>{item.nome}</span>
          {item.resumo && <span className="block break-words text-sm text-texto-secundario">{item.resumo}</span>}
        </span>
        <span data-testid="seta" aria-hidden="true" className="shrink-0 px-1 text-xl leading-none text-texto-secundario">
          ›
        </span>
      </Toque>
    </div>
  );
}
