import { useEffect, useRef, type FocusEvent } from "react";
import { Check } from "../ui/Check";
import { centralizarAoFocar } from "../ui/foco";
import { usaMovimentoReduzido } from "../ui/movimento";
import { formatarKg, formatarUltima } from "./numeros";
import { valoresAoMarcar, type Linha } from "./linhas";
import type { Campo, ErroLinha } from "./useSessao";

// Grade da linha: # | última vez | kg | reps | ✓ (o cabeçalho do bloco usa a mesma).
// Colunas fixas 1,5 + 3,5 + 3 rem + 44 px + 4 vãos de 0,25 rem = 188 px: a 320 px de tela (256 px
// úteis no card) sobram 68 px pra "última vez", que quebra em "42,5" / "× 10" quando não cabe.
export const GRADE_LINHA = "grid grid-cols-[1.5rem_minmax(0,1fr)_3.5rem_3rem_44px] items-center gap-x-1";

const CAMPO =
  "min-h-toque w-full min-w-0 rounded-lg bg-creme px-1 text-center text-base font-semibold tabular-nums text-texto outline-none placeholder:font-normal placeholder:text-texto-secundario focus:ring-2 focus:ring-acao";

const LADO = { direito: { letra: "D", rotulo: "só direita" }, esquerdo: { letra: "E", rotulo: "só esquerda" } } as const;

// Focar seleciona o número (digitar troca) e centraliza o campo acima do teclado e da barra de descanso.
const aoFocar = (e: FocusEvent<HTMLInputElement>) => {
  e.currentTarget.select();
  centralizarAoFocar(e.currentTarget);
};

interface Props {
  linha: Linha;
  /** O exercício atual do bloco: a linha feita em outro mostra o nome dela. */
  exercicioDoBloco: string;
  erro: ErroLinha | null;
  onEditar(campo: Campo, texto: string): void;
  onSoltar(campo: Campo): void;
  onMarcar(feito: boolean): void;
}

/** "42,5 × 10": em tela estreita quebra entre o peso e as repetições, nunca corta. */
function UltimaVez({ ultima }: { ultima: Linha["ultima"] }) {
  const texto = formatarUltima(ultima);
  const i = texto.indexOf(" × ");
  return (
    <div data-testid="ultima-vez" className="flex min-w-0 flex-wrap gap-x-1 text-sm leading-tight text-texto-secundario tabular-nums">
      {i < 0 ? (
        <span className="whitespace-nowrap">{texto}</span>
      ) : (
        <>
          <span className="whitespace-nowrap">{texto.slice(0, i)}</span>{" "}
          <span className="whitespace-nowrap">{texto.slice(i + 1)}</span>
        </>
      )}
    </div>
  );
}

export function LinhaSerie({ linha, exercicioDoBloco, erro, onEditar, onSoltar, onMarcar }: Props) {
  const kgRef = useRef<HTMLInputElement>(null);
  const repsRef = useRef<HTMLInputElement>(null);
  const reduzido = usaMovimentoReduzido();
  const n = linha.ordem + 1;
  const nome = linha.exercicio.nome;

  // Não marcou: foca o campo que falta (a cada tentativa).
  useEffect(() => {
    if (!erro) return;
    (erro.campo === "kg" ? kgRef : repsRef).current?.focus();
  }, [erro]);

  // O check que não vai marcar não toca o som da série.
  const vaiMarcar = linha.feito || !("falta" in valoresAoMarcar(linha));
  const lado = linha.lado ? LADO[linha.lado] : null;
  const outro = linha.feito && linha.exercicio.id !== exercicioDoBloco;

  return (
    <div
      data-testid={`linha-${linha.prescricao}-${linha.ordem}`}
      className={`rounded-xl px-1 py-0.5 ${linha.feito ? "bg-concluido-fundo" : ""} ${reduzido ? "" : "transition-colors duration-200"}`}
    >
      <div className={GRADE_LINHA}>
        <div className="flex justify-center text-sm font-bold tabular-nums">
          {lado ? (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-concluido px-0.5 text-xs text-card">
              <span aria-hidden="true">{`${lado.letra}${n}`}</span>
              <span className="sr-only">{lado.rotulo}</span>
            </span>
          ) : (
            n
          )}
        </div>
        <UltimaVez ultima={linha.ultima} />
        <input
          ref={kgRef}
          aria-label={`kg, série ${n} de ${nome}`}
          inputMode="decimal"
          enterKeyHint="next"
          autoComplete="off"
          value={linha.kgTexto}
          placeholder={linha.ultima ? formatarKg(linha.ultima.kg) : ""}
          onFocus={aoFocar}
          onChange={(e) => onEditar("kg", e.target.value)}
          onBlur={() => onSoltar("kg")}
          className={CAMPO}
        />
        <input
          ref={repsRef}
          aria-label={`repetições, série ${n} de ${nome}`}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="next"
          autoComplete="off"
          value={linha.repsTexto}
          placeholder={linha.ultima ? String(linha.ultima.reps) : ""}
          onFocus={aoFocar}
          onChange={(e) => onEditar("reps", e.target.value)}
          onBlur={() => onSoltar("reps")}
          className={CAMPO}
        />
        <Check feito={linha.feito} onChange={onMarcar} rotulo={`Série ${n} de ${nome}`} som={vaiMarcar ? "serie" : null} />
      </div>
      {(outro || linha.parciais || erro) && (
        <div className="space-y-0.5 pb-1 pl-[1.75rem] text-xs leading-snug">
          {outro && <p className="break-words text-texto-secundario">{nome}</p>}
          {linha.parciais && <p className="font-semibold text-concluido">+ parciais</p>}
          {erro && (
            <p role="alert" className="font-semibold text-acao">
              {erro.texto}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
