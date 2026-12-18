import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Atributo, Id } from "@/catalogo/tipos";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { nivelAtual, type ContextoAvaliacao } from "./niveis";

export interface Subiu {
  atributo: Atributo;
  nivel: number;
}

const chave = (id: Id) => `nivel:${id}`;

/**
 * Compara o nível de cada atributo com a marca registrada (`nivel:<id>`) e diz quem subiu.
 * A marca é o maior nível já comemorado: nunca desce. O nível mostrado pode cair (critério que
 * regrediu de verdade), mas voltar a ele não comemora de novo; só passar da marca comemora.
 * Sem registro: grava em silêncio (a primeira abertura não comemora). Maior que a marca: `subiu`, e
 * o registro só é gravado no `visto()` (quando ela viu): fechar o app antes de ver não perde a
 * comemoração. Um de cada vez, na ordem dos atributos; o próximo só depois do `visto()`.
 * Nada é decidido enquanto a ctx ou os registros não chegaram.
 */
export function useSubiuDeNivel(atributos: Atributo[], ctx: ContextoAvaliacao | undefined): { subiu: Subiu | null; visto(): void } {
  const ids = atributos.map((a) => a.id).join(",");
  const lidos = useLiveQuery(async () => {
    const lista = ids ? ids.split(",") : [];
    const valores = await Promise.all(lista.map((id) => lerEstado<number | null>(chave(id), null)));
    return { ids, valores: Object.fromEntries(lista.map((id, i) => [id, valores[i]])) as Record<Id, number | null> };
  }, [ids]);

  const [subiu, setSubiu] = useState<Subiu | null>(null);
  const subiuAgora = useRef(subiu);
  subiuAgora.current = subiu;
  // O que já mandamos gravar e o banco ainda não devolveu: a próxima passada não repete.
  const gravados = useRef<Record<Id, number>>({});

  useEffect(() => {
    if (!ctx || !lidos || lidos.ids !== ids) return;
    const registrado = (id: Id) => gravados.current[id] ?? lidos.valores[id];
    const gravar = (id: Id, n: number) => {
      gravados.current[id] = n;
      void gravarEstado(chave(id), n).catch(() => {
        delete gravados.current[id]; // tenta de novo na próxima passada
      });
    };

    // A pendente mudou de nível antes de ser vista: some (desfez) ou é refeita abaixo com o nível novo.
    // O registro não mudou (só grava no visto), então a comparação abaixo continua valendo.
    let pendente = subiu;
    if (pendente && nivelAtual(pendente.atributo, ctx) !== pendente.nivel) {
      pendente = null;
      setSubiu(null);
    }

    for (const a of atributos) {
      const n = nivelAtual(a, ctx);
      const r = registrado(a.id);
      if (r === null || r === undefined) {
        gravar(a.id, n);
      } else if (n > r && pendente === null) {
        // A guarda contra detectar de novo é o próprio `subiu` em memória até o visto.
        pendente = { atributo: a, nivel: n };
        setSubiu(pendente);
      }
    }
  }, [ctx, lidos, ids, atributos, subiu]);

  // O banco alcançou o que gravamos: o registro local sai da frente.
  useEffect(() => {
    if (!lidos) return;
    for (const [id, n] of Object.entries(gravados.current)) if (lidos.valores[id] === n) delete gravados.current[id];
  }, [lidos]);

  const visto = useCallback(() => {
    const s = subiuAgora.current;
    if (!s) return;
    subiuAgora.current = null;
    gravados.current[s.atributo.id] = s.nivel; // a próxima passada já vê o registro novo
    void gravarEstado(chave(s.atributo.id), s.nivel).catch(() => {
      delete gravados.current[s.atributo.id];
    });
    setSubiu(null);
  }, []);
  return { subiu, visto };
}
