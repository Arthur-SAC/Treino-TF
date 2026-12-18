import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Id } from "../catalogo";

interface Pendente {
  feito: boolean;
  seq: number;
  gravou: boolean; // a gravação terminou; só falta o banco mostrar
}

export interface Otimista {
  /** Banco + toques ainda não confirmados; `undefined` enquanto o banco carrega. */
  marcadas: ReadonlySet<Id> | undefined;
  /** Aplica na hora e grava; se a gravação falhar, o toque volta e `aoFalhar` é chamado. */
  alternar(id: Id, feito: boolean, aoFalhar?: () => void): void;
}

const SEM_PENDENTE: ReadonlyMap<Id, Pendente> = new Map();

/**
 * Núcleo do marcar otimista, pra qualquer tabela: o toque aparece no mesmo frame, por cima do que o banco diz
 * (`banco`, `undefined` enquanto carrega), até o banco confirmar. `chave` é o escopo do que se marca (o dia, a
 * semana): trocada, os pendentes da anterior somem, e resposta atrasada da anterior não mexe nos novos.
 * `gravar(id, feito, chave)` recebe a chave do toque. Toque que o banco já mostra (ou que já gravou e o banco
 * mudou depois) sai da lista.
 */
export function useOtimista(
  chave: string,
  banco: ReadonlySet<Id> | undefined,
  gravar: (id: Id, feito: boolean, chave: string) => Promise<void>,
): Otimista {
  const [estado, setEstado] = useState<{ chave: string; mapa: ReadonlyMap<Id, Pendente> }>(() => ({ chave, mapa: new Map() }));
  const mapa = estado.chave === chave ? estado.mapa : SEM_PENDENTE;
  const bancoAtual = useRef(banco);
  bancoAtual.current = banco;
  const chaveAtual = useRef(chave);
  chaveAtual.current = chave;
  const gravarAtual = useRef(gravar);
  gravarAtual.current = gravar;
  const seq = useRef(0);

  const editar = useCallback(
    (f: (m: Map<Id, Pendente>) => void) =>
      setEstado((e) => {
        // Resposta de uma gravação da chave anterior (ontem, semana passada) que chegou depois da virada:
        // a chave já é outra, e mexer aqui zeraria os toques pendentes da nova.
        if (chave !== chaveAtual.current) return e;
        const m = new Map(e.chave === chave ? e.mapa : SEM_PENDENTE);
        f(m);
        return { chave, mapa: m };
      }),
    [chave],
  );

  // O banco mudou: sai o que ele já mostra e o que já gravou (o banco é a verdade de novo).
  useEffect(() => {
    if (!banco) return;
    setEstado((e) => {
      if (e.chave !== chave || e.mapa.size === 0) return e;
      const m = new Map([...e.mapa].filter(([id, p]) => banco.has(id) !== p.feito && !p.gravou));
      return m.size === e.mapa.size ? e : { chave, mapa: m };
    });
  }, [banco, chave]);

  const alternar = useCallback(
    (id: Id, feito: boolean, aoFalhar?: () => void) => {
      const n = ++seq.current;
      editar((m) => m.set(id, { feito, seq: n, gravou: false }));
      gravarAtual.current(id, feito, chave).then(
        () =>
          editar((m) => {
            const p = m.get(id);
            if (p?.seq !== n) return;
            if (bancoAtual.current?.has(id) === feito) m.delete(id);
            else m.set(id, { ...p, gravou: true });
          }),
        () => {
          editar((m) => {
            if (m.get(id)?.seq === n) m.delete(id);
          });
          aoFalhar?.();
        },
      );
    },
    [chave, editar],
  );

  const marcadas = useMemo(() => {
    if (!banco || mapa.size === 0) return banco;
    const s = new Set(banco);
    for (const [id, p] of mapa) {
      if (p.feito) s.add(id);
      else s.delete(id);
    }
    return s as ReadonlySet<Id>;
  }, [banco, mapa]);

  return { marcadas, alternar };
}
