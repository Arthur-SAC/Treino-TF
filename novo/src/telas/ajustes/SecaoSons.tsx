import { useEffect, useState, type KeyboardEvent } from "react";
import { useEstadoOuCarregando } from "../../dados/estado";
import { PRESSIONA } from "../../ui/estilos";
import { definirPreferenciaSom, SOM_PADRAO, tocarSom } from "../../ui/som";
import { Toque } from "../../ui/Toque";
import { Secao } from "./Secao";

// Teclas que mexem no controle de volume: só elas tocam o som de amostra ao soltar.
const TECLAS_DO_VOLUME = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/**
 * Chave "Sons do app" e volume. Lê o `estado` (o `iniciarSom` liga a gravação a ele); grava só por
 * `definirPreferenciaSom`. `SOM_PADRAO` é lido aqui dentro, nunca no topo do módulo (P24).
 */
export function SecaoSons() {
  const ligado = useEstadoOuCarregando<boolean>("som:ligado", SOM_PADRAO.ligado);
  const guardado = useEstadoOuCarregando<number>("som:volume", SOM_PADRAO.volume);
  // Enquanto arrasta, o controle segue o dedo; o banco alcança um instante depois.
  const [arrastando, setArrastando] = useState<number | undefined>(undefined);
  const volume = arrastando ?? guardado;

  useEffect(() => {
    if (arrastando !== undefined && guardado !== undefined && Math.abs(guardado - arrastando) < 1e-9) setArrastando(undefined);
  }, [guardado, arrastando]);

  const carregado = ligado !== undefined && volume !== undefined;
  const porcento = volume === undefined ? 0 : Math.round(volume * 100);

  return (
    <Secao titulo="Sons">
      <button
        type="button"
        role="switch"
        aria-checked={ligado === true}
        disabled={!carregado}
        onClick={() => carregado && definirPreferenciaSom({ ligado: !ligado, volume })}
        className={`${PRESSIONA} flex w-full items-center justify-between gap-3 text-left font-semibold`}
      >
        <span>Sons do app</span>
        <span
          aria-hidden="true"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${ligado ? "bg-acao" : "bg-trilho"}`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-card shadow transition-[left] duration-200 motion-reduce:transition-none ${ligado ? "left-6" : "left-1"}`}
          />
        </span>
      </button>
      {/* Antes de ler, a linha do volume já ocupa o lugar: quem chegou por #backup não vê o backup descer. */}
      {!carregado && <div aria-hidden="true" data-testid="linha-volume" className="min-h-toque" />}
      {carregado && ligado && (
        <div className="flex items-center gap-3">
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={100}
            step={10}
            value={porcento}
            onChange={(e) => {
              const v = Number(e.target.value) / 100;
              setArrastando(v);
              definirPreferenciaSom({ ligado: true, volume: v });
            }}
            // Soltar toca uma vez, no volume novo, pra ela ouvir.
            onPointerUp={() => tocarSom("check")}
            onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => TECLAS_DO_VOLUME.has(e.key) && tocarSom("check")}
            className="min-h-toque min-w-0 flex-1 accent-acao"
          />
          <span className="w-8 shrink-0 text-right font-semibold tabular-nums">{porcento}</span>
          <Toque onPress={() => tocarSom("check")} className="shrink-0 rounded-xl bg-creme px-3 text-center text-sm font-bold">
            Ouvir
          </Toque>
        </div>
      )}
      <p className="text-xs text-texto-secundario">Os sons saem pelo volume de mídia do celular. Eles tocam mesmo com as animações reduzidas.</p>
    </Secao>
  );
}
