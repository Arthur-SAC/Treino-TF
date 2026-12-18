import { CARD } from "../ui/estilos";
import { formatarKg } from "./numeros";
import type { Resumo } from "./resumo";

interface Props {
  resumo: Resumo;
  onVoltar(): void;
}

// O fim do treino: duração (só a de uma sessão plausível), séries, volume e o que subiu (por exercício: máquina e barra nunca se comparam).
export function ResumoSessao({ resumo, onVoltar }: Props) {
  return (
    <section aria-labelledby="titulo-resumo" className={`${CARD} space-y-3 p-4`}>
      <h2 id="titulo-resumo" className="font-titulo text-2xl leading-tight">
        Resumo do treino
      </h2>
      <dl className={`grid ${resumo.duracaoMin === null ? "grid-cols-2" : "grid-cols-3"} gap-2 text-center`}>
        {resumo.duracaoMin !== null && (
          <div>
            <dt className="text-xs text-texto-secundario">Duração</dt>
            <dd className="text-base font-bold tabular-nums">{resumo.duracaoMin} min</dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-texto-secundario">Séries</dt>
          <dd className="text-base font-bold tabular-nums">
            {resumo.seriesFeitas} de {resumo.seriesTotal}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-texto-secundario">Volume</dt>
          <dd className="text-base font-bold tabular-nums">
            {formatarKg(resumo.volumeKg)} kg
          </dd>
        </div>
      </dl>
      {resumo.subiu.length > 0 && (
        <ul className="space-y-1">
          {resumo.subiu.map((s) => (
            <li key={s.exercicio} className="rounded-xl bg-concluido-fundo px-3 py-2 text-sm font-semibold text-concluido">
              Subiu: {s.nome} {formatarKg(s.antes)} → {formatarKg(s.agora)} kg
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onVoltar}
        className="min-h-toque w-full touch-manipulation select-none rounded-2xl bg-acao px-4 py-3 text-base font-bold text-card [-webkit-tap-highlight-color:transparent]"
      >
        Voltar ao Início
      </button>
    </section>
  );
}
