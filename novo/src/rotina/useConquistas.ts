import { useCallback, useEffect, useRef, useState } from "react";
import type { Catalogo, Fase, Id } from "@/catalogo/tipos";
import { apagarEstado, gravarEstado, lerEstado, useEstadoOuCarregando } from "@/dados/estado";
import { PERFIL } from "@perfil";
import { progressoFase, type ContextoAvaliacao } from "./niveis";

export interface Conquista {
  tipo: "fase" | "grande";
  texto: string;
  subtexto: string;
}

const FASE_DA_GRANDE = PERFIL.faseDaGrande;
const CHAVE_GRANDE = "comemorado:chegou-la";
const chaveFase = (id: Id) => `comemorado:fase:${id}`;

/**
 * Dono das chaves `comemorado:<conquista>`: cada conquista comemora uma vez na vida.
 * - grande (`PERFIL.textos.chegouLa`): quando a fase da grande do perfil fecha com a ctx carregada e sem a chave;
 *   grava a chave AO MOSTRAR, então reabrir, recarregar ou desfazer e declarar de novo nunca repete.
 * - média (fase): só pelo gesto de avançar (`comemorarFase`), nunca de olhar o banco.
 *   Saindo da fase da grande não há média: a grande já veio. Desfazer o avanço (`desfazerFase`) devolve
 *   a média: um toque errado desfeito não rouba a comemoração do avanço de verdade.
 * Uma por vez (a grande fura a fila); `visto()` tira a da frente.
 * `faseAtual` indefinida = ainda carregando (nada é decidido).
 */
export function useConquistas(
  c: Catalogo,
  faseAtual: Id | undefined,
  ctx: ContextoAvaliacao | undefined,
): {
  mostrar: Conquista | null;
  comemorarFase(saiu: Fase, entrou: Fase): void;
  desfazerFase(saiu: Fase): void;
  visto(qual?: Conquista): void;
} {
  const [fila, setFila] = useState<{ c: Conquista; de?: Id }[]>([]);
  const jaFoi = useRef(new Set<string>()); // chaves gravadas nesta sessão (o banco pode ainda não ter devolvido)
  const grandeGravada = useEstadoOuCarregando<string | null>(CHAVE_GRANDE, null);

  const fase = c.fases.find((f) => f.id === FASE_DA_GRANDE);
  const cumpriu = faseAtual === FASE_DA_GRANDE && ctx !== undefined && fase !== undefined && progressoFase(fase, ctx) === 1;

  useEffect(() => {
    if (!cumpriu || !fase || grandeGravada === undefined || grandeGravada !== null) return;
    if (jaFoi.current.has(CHAVE_GRANDE)) return;
    jaFoi.current.add(CHAVE_GRANDE);
    void gravarEstado(CHAVE_GRANDE, ctx!.hoje).catch(() => {}); // sem gravar, ainda assim não repete nesta sessão
    setFila((f) => [{ c: { tipo: "grande", texto: PERFIL.textos.chegouLa, subtexto: `Todos os critérios da ${fase.nome} cumpridos.` } }, ...f]);
  }, [cumpriu, fase, grandeGravada, ctx]);

  // Avanço em curso por fase: `token` anula a checagem assíncrona de um avanço já desfeito;
  // `criou` diz se foi ESTE avanço que gravou a chave (só esse pode apagá-la).
  const avancos = useRef(new Map<Id, { token: number; criou: boolean }>());
  const seq = useRef(0);

  const comemorarFase = useCallback((saiu: Fase, entrou: Fase) => {
    // G20: chegando numa fase marcada como estimativa, o aviso do perfil vai junto. Saindo da fase da grande não há
    // média (a grande já veio), mas o aviso de revisar ainda precisa chegar: vira um aviso só, com a mesma chave e o
    // mesmo desfazer da média.
    const revisar = entrou.revisarAoChegar && PERFIL.textos.revisarAoChegar ? PERFIL.textos.revisarAoChegar : "";
    if (saiu.id === FASE_DA_GRANDE && !revisar) return;
    const conquista: Conquista =
      saiu.id === FASE_DA_GRANDE
        ? { tipo: "fase", texto: `Começa ${entrou.nome}`, subtexto: revisar }
        : { tipo: "fase", texto: `${saiu.nome} concluída`, subtexto: `Começa ${entrou.nome}${revisar ? `. ${revisar}` : ""}` };
    const chave = chaveFase(saiu.id);
    if (jaFoi.current.has(chave)) {
      // Já comemorada (ex.: avança, volta, avança de novo): este avanço não criou a chave, então
      // desfazê-lo não pode apagá-la. Sai a entrada do avanço anterior (o `criou: true` dele).
      avancos.current.delete(saiu.id);
      return;
    }
    jaFoi.current.add(chave);
    const token = ++seq.current;
    const vale = () => avancos.current.get(saiu.id)?.token === token;
    avancos.current.set(saiu.id, { token, criou: false });
    void (async () => {
      if ((await lerEstado<string | null>(chave, null)) !== null || !vale()) return;
      await gravarEstado(chave, true);
      if (!vale()) {
        await apagarEstado(chave); // desfez enquanto gravava
        return;
      }
      avancos.current.set(saiu.id, { token, criou: true });
      setFila((f) => [...f, { c: conquista, de: saiu.id }]);
    })().catch(() => {});
  }, []);

  // Com `qual`, só tira se ela ainda é a da frente: uma que está saindo não derruba a que entrou.
  const visto = useCallback((qual?: Conquista) => setFila((f) => (qual && f[0]?.c !== qual ? f : f.slice(1))), []);

  // Desfez o avanço: a média dele sai (na tela ou na fila) e, se foi este avanço que gravou a chave,
  // ela é apagada. Um avanço que já achou a chave gravada (comemorado antes) não apaga nada.
  const desfazerFase = useCallback((saiu: Fase) => {
    const a = avancos.current.get(saiu.id);
    avancos.current.delete(saiu.id); // anula a checagem que ainda estiver em curso
    if (!a) return;
    const chave = chaveFase(saiu.id);
    jaFoi.current.delete(chave);
    setFila((f) => f.filter((x) => x.de !== saiu.id));
    if (a.criou) void apagarEstado(chave).catch(() => {});
  }, []);

  return { mostrar: fila[0]?.c ?? null, comemorarFase, desfazerFase, visto };
}
