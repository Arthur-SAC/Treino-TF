import { useCallback, useMemo, useRef, useState } from "react";
import { CATALOGO } from "@/catalogo";
import type { Atributo, Id } from "@/catalogo/tipos";
import {
  aceitarNivel, comemoracaoVista, desfazerAceite, desfazerSilencio, desfazerVolta, niveisEfetivos, silenciarNivel, useEstadoNiveis,
  voltarNivel, type LidoNiveis,
} from "@/dados/niveis";
import { ofertaDeNivel, type ContextoAvaliacao, type OfertaDeNivel } from "./niveis";

export interface Subiu {
  atributo: Atributo;
  nivel: number;
}

export interface NivelAceito {
  /** O estado gravado; indefinido enquanto carrega (ou recalcula). */
  estado: LidoNiveis | undefined;
  /** O nível que vale de cada atributo do catálogo; indefinido enquanto carrega. */
  niveis: Record<Id, number> | undefined;
  /** A pergunta da vez: subir (nível pronto) ou voltar (critério deixou de valer), um atributo por vez. */
  oferta: OfertaDeNivel | null;
  /** O último nível aceito que ela ainda não viu comemorar (gravado: sobrevive a fechar o app); some no `visto()`. */
  subiu: Subiu | null;
  /** Aceita `nivel` (o seguinte ao aceito). Devolve o desfazer, ou null se nada mudou (toque duplo). */
  aceitar(a: Atributo, nivel: number): Promise<(() => Promise<void>) | null>;
  /** Volta pro `nivel` (um abaixo do aceito). Devolve o desfazer, ou null se nada mudou. */
  voltar(a: Atributo, nivel: number): Promise<(() => Promise<void>) | null>;
  /** "Agora não" (subir) ou "Manter" (voltar): silencia a pergunta pelos dias do perfil. Devolve o desfazer. */
  silenciar(a: Atributo, tipo: OfertaDeNivel["tipo"]): Promise<() => Promise<void>>;
  visto(): void;
}

/**
 * Subir e voltar de nível pedem a palavra dela (decisões de 2026-12-21): critério cumprido acima do aceito vira
 * "Aceitar / Agora não"; critério que deixou de valer vira "Voltar / Manter". Nada muda sozinho. A comemoração nasce
 * do "Aceitar" e fica gravada até ela ver. Nada é decidido enquanto a ctx ou o estado não chegaram.
 */
export function useNivelAceito(atributos: Atributo[], ctx: ContextoAvaliacao | undefined, hoje: string): NivelAceito {
  const estado = useEstadoNiveis(hoje);
  const niveis = useMemo(() => (estado ? niveisEfetivos(estado) : undefined), [estado]);
  const oferta = useMemo(() => (ctx && estado ? ofertaDeNivel(atributos, ctx, estado) : null), [atributos, ctx, estado]);
  // A vista some na hora (sem esperar o banco devolver a chave apagada): nada de a comemoração voltar por um instante.
  const [vista, setVista] = useState<string | null>(null);
  const atributoComemorado = estado?.comemorar?.atributo;
  const nivelComemorado = estado?.comemorar?.nivel;
  const subiu = useMemo(() => {
    if (atributoComemorado === undefined || nivelComemorado === undefined || vista === `${atributoComemorado}@${nivelComemorado}`) return null;
    const a = CATALOGO.atributos.find((x) => x.id === atributoComemorado);
    return a ? { atributo: a, nivel: nivelComemorado } : null;
  }, [atributoComemorado, nivelComemorado, vista]);
  const subiuAgora = useRef(subiu);
  subiuAgora.current = subiu;

  const aceitar = useCallback(async (a: Atributo, nivel: number) => {
    const antes = await aceitarNivel(a.id, nivel);
    return antes ? () => desfazerAceite(a.id, nivel, antes) : null;
  }, []);

  const voltar = useCallback(async (a: Atributo, nivel: number) => {
    const antes = await voltarNivel(a.id, nivel);
    return antes ? () => desfazerVolta(a.id, nivel, antes) : null;
  }, []);

  const silenciar = useCallback(
    async (a: Atributo, tipo: OfertaDeNivel["tipo"]) => {
      const s = tipo === "subir" ? "agoraNao" : "manter";
      const antes = await silenciarNivel(a.id, hoje, s);
      return () => desfazerSilencio(a.id, hoje, antes, s);
    },
    [hoje],
  );

  const visto = useCallback(() => {
    const s = subiuAgora.current;
    if (!s) return;
    setVista(`${s.atributo.id}@${s.nivel}`);
    void comemoracaoVista({ atributo: s.atributo.id, nivel: s.nivel }).catch((e: unknown) => console.error(e));
  }, []);
  return { estado, niveis, oferta, subiu, aceitar, voltar, silenciar, visto };
}
