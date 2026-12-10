import { useLiveQuery } from "dexie-react-hooks";
import type { ModoCaminhada } from "../lib/objetivo";
import { lerAdesao, type AdesaoDetalhada } from "../lib/adesao";

/** A adesão dos últimos `dias` dias, viva. `undefined` enquanto o banco não
 *  respondeu — quem mostra card espera, pra não piscar um veredito com zeros. */
export function useAdesao(hoje: string, dias: number, alvoSono: string, modo: ModoCaminhada): AdesaoDetalhada | undefined {
  return useLiveQuery(() => lerAdesao(hoje, dias, alvoSono, modo), [hoje, dias, alvoSono, modo]);
}
