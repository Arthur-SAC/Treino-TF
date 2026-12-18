import { useCallback, useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import type { Id } from "../catalogo/tipos";
import { Comemoracao } from "../ui/Comemoracao";

interface Festa {
  chave: number;
  item: Id; // o item cujo toque fechou o período (desfazê-lo tira a comemoração)
  texto: string;
}

/** A comemoração curta de período: nasce de um gesto (`comemorar`), nunca de olhar o banco. */
export function useFestaPeriodo(): { comemorar(item: Id, texto: string): void; tirar(item: Id): void; festa: ReactNode } {
  const [festa, setFesta] = useState<Festa | null>(null);
  const seq = useRef(0);
  const comemorar = useCallback((item: Id, texto: string) => setFesta({ chave: ++seq.current, item, texto }), []);
  const tirar = useCallback((item: Id) => setFesta((f) => (f?.item === item ? null : f)), []);
  return {
    comemorar,
    tirar,
    festa: (
      <AnimatePresence>
        {festa && (
          <Comemoracao
            key={festa.chave}
            tipo="periodo"
            texto={festa.texto}
            // Só fecha a própria: a que está saindo não apaga uma nova que já entrou.
            onFim={() => setFesta((f) => (f?.chave === festa.chave ? null : f))}
          />
        )}
      </AnimatePresence>
    ),
  };
}
