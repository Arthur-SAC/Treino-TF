import { createContext, useContext, useState, type ReactNode } from "react";
import type { Instrucao } from "../catalogo/tipos";
import { CronometroPasso } from "./CronometroPasso";
import { Desenho } from "./Desenho";
import { PERFIL } from "@perfil";

/** O nível dos títulos das seções: h2 por padrão; h3 quando a tela já tem um h2 por cima da instrução (Task 26). */
const NivelTitulo = createContext<2 | 3>(2);

function Secao({ titulo, children, destaque = false }: { titulo: string; children: ReactNode; destaque?: boolean }) {
  const Titulo = useContext(NivelTitulo) === 3 ? "h3" : "h2";
  return (
    <section className={`relative rounded-2xl bg-card py-2.5 pr-3 text-sm leading-relaxed ${destaque ? "pl-5" : "pl-3"}`}>
      {/* Destaque: barra reta por dentro do card (borda lateral num card arredondado vira meia-lua). */}
      {destaque && <span aria-hidden="true" data-testid="barra-destaque" className="absolute bottom-3 left-2 top-3 w-1 rounded-full bg-concluido" />}
      <Titulo className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${destaque ? "text-concluido" : PERFIL.marca.classes.rotulo}`}>{titulo}</Titulo>
      {/* O texto da instrução: só aparece com a tela aberta e não passa pelo `expoe` (pode ter nome real, E6). As
          varreduras de discrição pulam este nó; o título da seção, o bloco do alvo e o título da tela continuam nelas. */}
      <div data-texto-instrucao>{children}</div>
    </section>
  );
}

interface Props {
  instrucao: Instrucao;
  nota?: { academia: string; texto: string }; // ajuste do aparelho na academia dela
  /** Só o ajuste do aparelho e os passos, com o resto atrás do "Ver tudo". */
  recolhivel?: boolean;
  /** O bloco do alvo do item (E6: `<BlocoDoAlvo>`), logo depois de "Pra que serve"; sempre visível, mesmo recolhida. */
  bloco?: ReactNode;
  /**
   * Sem a seção "pra vocês" (E6, Task 13, rodada 1): as telas do exercício abrem na academia, com gente em volta.
   * O texto continua no item aberto e nos guias, que ela abre em casa.
   */
  semPraVoces?: boolean;
  /** 3 quando a tela já tem um h2 que nomeia a instrução (o produto): as seções ficam um nível abaixo dele. */
  nivelTitulo?: 2 | 3;
}

// A única renderização de `Instrucao` no app (spec §5.3). O "quanto" não entra aqui:
// é a <EtiquetaQuanto> no topo da tela. Sem vídeo na E6 (rodada própria, com o Processo de vídeo).
export function InstrucaoCompleta({ instrucao, nota, recolhivel = false, bloco, semPraVoces = false, nivelTitulo = 2 }: Props) {
  const [aberta, setAberta] = useState(false);
  const tudo = !recolhivel || aberta;
  const esperas = instrucao.esperas ?? [];

  return (
    <NivelTitulo.Provider value={nivelTitulo}>
      <div className="space-y-2">
        {tudo && (
          <Secao titulo="Pra que serve">
            <p>{instrucao.praQueServe}</p>
          </Secao>
        )}
        {bloco}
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
          {/* O desenho vem antes dos passos (Task 26): ela olha a posição e depois lê. */}
          {instrucao.figura && (
            <div className="mb-2">
              <Desenho svg={instrucao.figura} titulo={`Desenho: ${instrucao.titulo ?? "como fazer"}`} />
            </div>
          )}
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
            {/* O título é do perfil (G27): o motor não escreve pra quem é. */}
            {!semPraVoces && instrucao.praVoces && PERFIL.textos.praVoces && (
              <Secao titulo={PERFIL.textos.praVoces}>
                <p>{instrucao.praVoces}</p>
              </Secao>
            )}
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
    </NivelTitulo.Provider>
  );
}
