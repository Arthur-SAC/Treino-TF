import type { Id, ItemRotina, Periodo } from "../../catalogo/tipos";
import { CARD } from "../../ui/estilos";
import { ItemLinha } from "../../ui/ItemLinha";

interface Props {
  periodo: Periodo;
  rotulo: string;
  itens: ItemRotina[];
  marcadas: ReadonlySet<Id>;
  noiteLivre?: boolean; // sexta, no período da noite livre do perfil
  onMarcar: (item: ItemRotina, feito: boolean) => void;
  onAbrir: (item: ItemRotina) => void;
}

function CheckFeito() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CardPeriodo({ periodo, rotulo, itens, marcadas, noiteLivre, onMarcar, onAbrir }: Props) {
  // O item opcional (E6, Task 12) aparece e marca, mas fica fora da conta e do "feito".
  const cobrados = itens.filter((i) => !i.opcional);
  const feitos = cobrados.filter((i) => marcadas.has(i.id)).length;
  const completo = cobrados.length > 0 && feitos === cobrados.length;
  const idTitulo = `periodo-${periodo}`;
  return (
    <section aria-labelledby={idTitulo} className={`${CARD} px-3 py-2`}>
      {noiteLivre && (
        <p className="mb-1 mt-1 rounded-xl bg-creme px-3 py-2 text-sm font-semibold text-concluido">Noite livre</p>
      )}
      <div className="flex items-baseline justify-between gap-2 py-1">
        <h2 id={idTitulo} className="text-base font-bold">
          {rotulo}
        </h2>
        {completo ? (
          <span className="flex shrink-0 items-center gap-1 self-center rounded-full bg-concluido py-0.5 pl-1.5 pr-2.5 text-xs font-semibold text-card">
            <CheckFeito />
            feito
          </span>
        ) : (
          cobrados.length > 0 && (
            <span className="shrink-0 text-xs text-texto-secundario">
              {feitos} de {cobrados.length}
            </span>
          )
        )}
      </div>
      {itens.length > 0 && (
        <ul className="divide-y divide-divisoria">
          {itens.map((item) => (
            <li key={item.id}>
              <ItemLinha
                item={item}
                feito={marcadas.has(item.id)}
                onMarcar={(f) => onMarcar(item, f)}
                onAbrir={() => onAbrir(item)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
