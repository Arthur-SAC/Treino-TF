import { useState, type ReactNode } from "react";
import type { Instrucao } from "../catalogo/tipos";
import { CronometroPasso } from "./CronometroPasso";
import { PERFIL } from "@perfil";

function Secao({ titulo, children, destaque = false }: { titulo: string; children: ReactNode; destaque?: boolean }) {
  return (
    <section className={`relative rounded-2xl bg-card py-2.5 pr-3 text-sm leading-relaxed ${destaque ? "pl-5" : "pl-3"}`}>
      {/* Destaque: barra reta por dentro do card (borda lateral num card arredondado vira meia-lua). */}
      {destaque && <span aria-hidden="true" data-testid="barra-destaque" className="absolute bottom-3 left-2 top-3 w-1 rounded-full bg-concluido" />}
      <h2 className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${destaque ? "text-concluido" : PERFIL.marca.classes.rotulo}`}>{titulo}</h2>
      {children}
    </section>
  );
}

interface Props {
  instrucao: Instrucao;
  nota?: { academia: string; texto: string }; // ajuste do aparelho na academia dela
  /** Só o ajuste do aparelho e os passos, com o resto atrás do "Ver tudo". */
  recolhivel?: boolean;
}

// A única renderização de `Instrucao` no app (spec §5.3). O "quanto" não entra aqui:
// é a <EtiquetaQuanto> no topo da tela. Sem vídeo nesta entrega (a E6 acrescenta).
export function InstrucaoCompleta({ instrucao, nota, recolhivel = false }: Props) {
  const [aberta, setAberta] = useState(false);
  const tudo = !recolhivel || aberta;
  const esperas = instrucao.esperas ?? [];

  return (
    <div className="space-y-2">
      {tudo && (
        <Secao titulo="Pra que serve">
          <p>{instrucao.praQueServe}</p>
        </Secao>
      )}
      {(instrucao.ajusteAparelho || nota) && (
        <Secao titulo="Ajuste do aparelho">
          {instrucao.ajusteAparelho && <p>{instrucao.ajusteAparelho}</p>}
          {nota && (
            <p>
              <span className="font-semibold">Na {nota.academia}:</span> {nota.texto}
            </p>
          )}
        </Secao>
      )}
      <Secao titulo="Passo a passo">
        <ol className="list-decimal space-y-1 pl-5">
          {instrucao.passos.map((passo, i) => (
            <li key={i}>
              {passo}
              {esperas
                .filter((e) => e.passo === i)
                .map((e, k) => (
                  <div key={k}>
                    <CronometroPasso segundos={e.segundos} />
                  </div>
                ))}
            </li>
          ))}
        </ol>
      </Secao>
      {tudo && (
        <>
          <Secao titulo="Pra render mais" destaque>
            <p>{instrucao.praRenderMais}</p>
            {instrucao.evidenciaFraca && (
              <span className="mt-1 inline-block rounded-full bg-concluido/10 px-2 py-0.5 text-xs font-semibold text-concluido">
                evidência fraca
              </span>
            )}
          </Secao>
          <Secao titulo="Como saber se está certo">
            <p>{instrucao.comoSaberSeEstaCerto}</p>
          </Secao>
          {instrucao.errosComuns.length > 0 && (
            <Secao titulo="Erros comuns">
              <ul className="list-disc space-y-1 pl-5">
                {instrucao.errosComuns.map((erro, i) => (
                  <li key={i}>{erro}</li>
                ))}
              </ul>
            </Secao>
          )}
          <Secao titulo="Como adaptar">
            <p>
              <span className="font-semibold">Mais fácil:</span> {instrucao.adaptar.maisFacil}
            </p>
            <p>
              <span className="font-semibold">Mais difícil:</span> {instrucao.adaptar.maisDificil}
            </p>
          </Secao>
        </>
      )}
      {recolhivel && (
        <button
          type="button"
          aria-expanded={aberta}
          onClick={() => setAberta(!aberta)}
          className={`min-h-toque w-full touch-manipulation select-none rounded-2xl px-4 text-center text-sm font-semibold [-webkit-tap-highlight-color:transparent] ${PERFIL.marca.classes.rotulo}`}
        >
          {aberta ? "Ver menos" : "Ver tudo"}
        </button>
      )}
    </div>
  );
}
