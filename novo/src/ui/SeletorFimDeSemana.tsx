import { trocarFimDeSemana } from "../dados/fim-de-semana";
import type { Variante } from "../rotina/fim-de-semana";
import { useDesfazer } from "./Desfazer";
import { SOMBRA_CARD } from "./estilos";
import { AVISO_FALHA_AO_SALVAR } from "./texto";
import { Toque } from "./Toque";

/**
 * O seletor A/B do fim de semana, o mesmo no Início e na Compras: os mesmos rótulos e a mesma troca pontual da
 * semana (`trocarFimDeSemana`), então os dois mostram sempre a mesma variante. Quem chama só o mostra com a
 * variante já carregada (nada aparece escolhido enquanto carrega).
 */
export function SeletorFimDeSemana({ semana, variante }: { semana: string; variante: Variante }) {
  const { avisar } = useDesfazer();
  return (
    <div role="group" aria-label="Qual fim de semana" className="grid grid-cols-2 gap-2">
      {(["A", "B"] as const).map((v) => (
        <Toque
          key={v}
          aria-pressed={variante === v}
          onPress={() => {
            if (v !== variante) trocarFimDeSemana(semana, v).catch(() => avisar(AVISO_FALHA_AO_SALVAR));
          }}
          className={`rounded-2xl px-3 py-2 text-center text-sm font-bold transition-colors duration-150 motion-reduce:transition-none ${
            variante === v ? "bg-acao text-card" : `bg-card text-texto ${SOMBRA_CARD}`
          }`}
        >
          Fim de semana {v}
        </Toque>
      ))}
    </div>
  );
}
