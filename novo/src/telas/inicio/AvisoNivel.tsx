import { useState } from "react";
import type { OfertaDeNivel } from "../../rotina/niveis";
import { BOTAO_PILULA, CARD } from "../../ui/estilos";
import { Icone } from "../../ui/icones";
import { COR_ATRIBUTO } from "../../ui/tema";

// Mesma janela do <Check>: o aviso do nível seguinte nasce no lugar do que ela acabou de tocar; um toque duplo
// nervoso não aceita (nem adia) o seguinte sem ela ter lido.
const TRAVA_MS = 300;
const agoraMonotonico = () => (typeof performance !== "undefined" ? performance.now() : 0);

/** O instante do último toque num botão de nível da tela (o Início guarda um; começa em -Infinity). */
export type TravaDeNivel = { current: number };

/**
 * Um toque só por botão, e nada nos TRAVA_MS depois de um toque em qualquer botão de nível da mesma tela (o do aviso
 * seguinte ainda não foi lido). Quem usa troca a `key` quando o nível muda. A ação devolve se deu certo: se não deu
 * (falha ao salvar, ou nada mudou), o botão solta pra ela tentar de novo.
 */
export function useToqueUnico(trava: TravaDeNivel): { tocou: boolean; tocar: (acao: () => Promise<boolean>) => void } {
  const [tocou, setTocou] = useState(false);
  return {
    tocou,
    tocar: (acao) => {
      const agora = agoraMonotonico();
      if (tocou || agora - trava.current < TRAVA_MS) return;
      trava.current = agora;
      setTocou(true);
      void acao().then(
        (ok) => {
          if (!ok) setTocou(false);
        },
        () => setTocou(false),
      );
    },
  };
}

interface Props {
  oferta: OfertaDeNivel;
  /** Aceitar (subir) ou voltar um nível. Devolve se mudou. */
  onMudar: () => Promise<boolean>;
  /** "Agora não" (subir) ou "Manter" (voltar). Devolve se gravou. */
  onSilenciar: () => Promise<boolean>;
  trava: TravaDeNivel;
}

/**
 * A pergunta de nível no Início (decisões dela, 2026-12-21: nada muda sozinho).
 * - subir: "{Atributo}: Nv N pronto", Aceitar / Agora não;
 * - voltar: o critério do nível aceito deixou de valer; "Voltar pro Nv N" / Manter. Sem culpa: é deixar mais leve.
 * Um toque basta: os dois botões travam até a pergunta trocar (quem usa troca a `key` por atributo, nível e tipo).
 */
export function AvisoNivel({ oferta, onMudar, onSilenciar, trava }: Props) {
  const { atributo, nivel, tipo } = oferta;
  const nome = atributo.niveis.find((n) => n.numero === nivel)?.nome;
  const { tocou, tocar } = useToqueUnico(trava);
  const subir = tipo === "subir";
  const titulo = subir ? `${atributo.nome}: Nv ${nivel} pronto` : `${atributo.nome}: quer deixar mais leve?`;
  return (
    <section aria-label={titulo} className={`${CARD} p-3`}>
      <h2 className="flex items-center gap-2 font-semibold leading-tight">
        <span aria-hidden="true" style={{ color: COR_ATRIBUTO[atributo.cor] }}>
          <Icone id={`atributo:${atributo.id}`} className="h-5 w-5 [&>svg]:h-5 [&>svg]:w-5" />
        </span>
        {titulo}
      </h2>
      <p className="mt-1 text-sm text-texto-secundario">
        {subir
          ? `Você cumpriu o que o Nv ${nivel}${nome ? ` · ${nome}` : ""} pede. Aceitando, o que vem com ele entra no app.`
          : `Nestes dias não deu pra manter o que o Nv ${nivel + 1} pede. Dá pra voltar pro Nv ${nivel}${nome ? ` · ${nome}` : ""} por enquanto; quando der de novo, o app avisa.`}
      </p>
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={tocou} onClick={() => tocar(onSilenciar)} className={`${BOTAO_PILULA} text-texto-secundario`}>
          {subir ? "Agora não" : "Manter"}
        </button>
        <button type="button" disabled={tocou} onClick={() => tocar(onMudar)} className={`${BOTAO_PILULA} bg-acao text-card`}>
          {subir ? "Aceitar" : `Voltar pro Nv ${nivel}`}
        </button>
      </div>
    </section>
  );
}
