// Política de imagens do mural (E5, Task 8):
// - No repositório (público): nenhuma imagem de terceiros e nenhuma foto dela. Os pinos do catálogo são texto,
//   nota e amostras de cor desenhadas em CSS, com `link` opcional pra página de origem.
// - O link abre fora do app (`target="_blank" rel="noopener noreferrer"`) e nunca vira miniatura embutida.
//   Hotlink de imagem do Pinterest ou de loja viola termos de uso, quebra offline e vaza o que ela vê.
// - As referências visuais dela (print do Pinterest, foto de roupa, foto de corte) entram pelo botão
//   "Adicionar do celular": são comprimidas no aparelho (lado maior 1280 px), ficam só no IndexedDB
//   (`imagensMural`) e entram no backup local. São cópia de uso pessoal, nunca publicada.
// - Foto do corpo dela continua só no Progresso (E4). O mural não pede foto dela.
// Por isso todo <img> daqui é `blob:` de uma imagem dela, pelo <FotoBlob> (o único que cria e revoga a URL).

import { useEffect, useRef, useState } from "react";
import type { Mural as TMural, Pino } from "../../catalogo/tipos";
import { adicionarImagem, removerImagem, restaurarImagem, useImagensDoMural } from "../../dados/mural";
import { pedirArmazenamentoPersistente } from "../../medir/foto";
import { useDesfazer } from "../../ui/Desfazer";
import { CARD, PRESSIONA } from "../../ui/estilos";
import { prenderTab } from "../../ui/foco";
import { useFechaNoVoltar, useMarcaFolhaAberta, useTravaRolagem } from "../../ui/Folha";
import { FotoBlob } from "../../ui/FotoBlob";
import { comprimirImagem } from "../../ui/imagem";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";

/** Lado maior das imagens do mural, em px (as fotos do corpo usam 1600). */
const LADO_MURAL = 1280;

const ITEM = "mb-2 break-inside-avoid";

interface Imagem {
  id: number;
  blob: Blob;
}

/** O mural em duas colunas: as imagens dela no topo (a mais nova primeiro), depois os pinos do catálogo. */
export function Mural({ mural }: { mural: TMural }) {
  const imagens = useImagensDoMural(mural.id);
  const { avisar } = useDesfazer();
  const entrada = useRef<HTMLInputElement>(null);
  const adicionar = useRef<HTMLButtonElement>(null);
  const [salvando, setSalvando] = useState(false);
  const [aberta, setAberta] = useState<Imagem | null>(null);

  async function receber(arquivo: File | undefined) {
    if (!arquivo) return; // fechou a galeria sem escolher
    setSalvando(true);
    try {
      await adicionarImagem(mural.id, await comprimirImagem(arquivo, LADO_MURAL));
      void pedirArmazenamentoPersistente();
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(id: number) {
    try {
      const linha = await removerImagem(id);
      adicionar.current?.focus(); // a miniatura que abriu a tela cheia sumiu
      if (linha) avisar("Imagem removida", () => void restaurarImagem(linha).catch(() => avisar(AVISO_FALHA_AO_SALVAR)));
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <button
          ref={adicionar}
          type="button"
          disabled={salvando}
          onClick={() => entrada.current?.click()}
          className={`${PRESSIONA} ${CARD} px-4 font-semibold disabled:opacity-60`}
        >
          {salvando ? "Salvando" : "Adicionar do celular"}
        </button>
        <p className="min-w-0 flex-1 text-sm text-texto-secundario">Fica só neste celular e entra no backup.</p>
      </div>
      {/* O botão acima é quem aciona: o input some da tela, do Tab e do leitor de tela. */}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        data-testid="entrada-mural"
        hidden
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = ""; // a mesma imagem pode ser escolhida de novo
          void receber(arquivo);
        }}
      />
      {/* Enquanto o banco carrega, nada: os pinos não aparecem sozinhos pra depois descerem com as imagens. */}
      {imagens && (
        <ul aria-label="Pinos" className="columns-2 gap-2">
          {imagens.map((img, i) => (
            // A mesma `ul` mistura imagens (id numérico) e pinos (id do catálogo): o prefixo evita chave repetida.
            <li key={`img-${img.id}`} data-id={img.id} className={ITEM}>
              {/* min-h-24 reserva a altura antes da URL nascer: as colunas não pulam quando a imagem chega. */}
              <button
                type="button"
                aria-label={`Abrir imagem ${i + 1} de ${imagens.length}`}
                onClick={() => setAberta(img)}
                className={`${PRESSIONA} block min-h-24 w-full overflow-hidden rounded-2xl bg-card`}
              >
                <FotoBlob blob={img.blob} chave={img.id} alt="" loading="lazy" decoding="async" className="block h-auto min-h-24 w-full object-cover" />
              </button>
            </li>
          ))}
          {mural.pinos.map((p) => (
            <li key={`pino-${p.id}`} className={ITEM}>
              <CartaoPino pino={p} />
            </li>
          ))}
        </ul>
      )}
      {aberta && <TelaCheia imagem={aberta} onFechar={() => setAberta(null)} onRemover={() => void remover(aberta.id)} />}
    </div>
  );
}

function CartaoPino({ pino }: { pino: Pino }) {
  const miolo = (
    <>
      <span className="block p-3">
        <span className="block font-semibold leading-snug">
          {pino.titulo}
          {pino.link && (
            <>
              <span aria-hidden="true" className="text-texto-secundario">
                {" ↗"}
              </span>
              <span className="sr-only"> (abre fora do app)</span>
            </>
          )}
        </span>
        {pino.nota && <span className="block text-sm text-texto-secundario">{pino.nota}</span>}
      </span>
      {pino.cores && pino.cores.length > 0 && (
        <span aria-hidden="true" className="flex h-20">
          {pino.cores.map((cor, i) => (
            // A mesma cor pode repetir no pino: a chave leva o índice.
            <span key={`${cor}-${i}`} data-amostra className="flex-1" style={{ backgroundColor: cor }} />
          ))}
        </span>
      )}
    </>
  );
  if (!pino.link) return <div className={`${CARD} overflow-hidden`}>{miolo}</div>;
  return (
    <a href={pino.link} target="_blank" rel="noopener noreferrer" className={`${PRESSIONA} ${CARD} block overflow-hidden`}>
      {miolo}
    </a>
  );
}

/**
 * Tela cheia da imagem dela: camada modal da escada (z-[60]); o toast do "Desfazer" (z-[65]) fica por cima.
 * Fecha no ✕, no Escape e no voltar do Android; prende o Tab; devolve o foco à miniatura.
 */
function TelaCheia({ imagem, onFechar, onRemover }: { imagem: Imagem; onFechar: () => void; onRemover: () => void }) {
  const fechar = useFechaNoVoltar(true, onFechar);
  const caixa = useRef<HTMLDivElement>(null);
  const botaoFechar = useRef<HTMLButtonElement>(null);
  useTravaRolagem(true);
  useMarcaFolhaAberta(true); // ela cobre a barra de abas: o "Desfazer" desce pro pé da tela, como com a folha

  useEffect(() => {
    const quemAbriu = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    botaoFechar.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
      else prenderTab(e, caixa.current);
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      if (quemAbriu?.isConnected) quemAbriu.focus();
    };
  }, [fechar]);

  return (
    <div
      ref={caixa}
      role="dialog"
      aria-modal="true"
      aria-label="Imagem do mural"
      className="fixed inset-0 z-[60] flex flex-col bg-texto pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[env(safe-area-inset-top)] text-card"
    >
      <div className="flex justify-end px-2 pt-1">
        <button
          ref={botaoFechar}
          type="button"
          aria-label="Fechar"
          onClick={fechar}
          className="inline-flex min-h-toque min-w-toque touch-manipulation select-none items-center justify-center rounded-full text-xl [-webkit-tap-highlight-color:transparent]"
        >
          ✕
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-2">
        <FotoBlob blob={imagem.blob} chave={imagem.id} alt="Imagem do mural" decoding="async" className="max-h-full max-w-full object-contain" />
      </div>
      <div className="px-4 pt-3">
        <button
          type="button"
          onClick={() => {
            fechar();
            onRemover();
          }}
          className="min-h-toque w-full touch-manipulation select-none rounded-xl bg-card px-4 font-semibold text-texto [-webkit-tap-highlight-color:transparent]"
        >
          Remover
        </button>
      </div>
    </div>
  );
}
