import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL } from "@perfil";
import { ehData } from "../rotina/data";
import { lerEstado } from "./estado";
import { CHAVE_INICIO_RAMPA } from "./inicio-rampa";
import { lerDatasMarcadas } from "./marcacoes";

// A rampa do sono no banco (E6, Task 14c; revisão): a única leitura e a única gravação. O `<BlocoSono>` lê e grava
// o início, e o `marcar` do item de luz também grava (o início e a chave moram em `inicio-rampa.ts` e saem daqui pelo
// mesmo caminho); o planejador da Task 23 lê pela mesma `lerRampaDoSono` e passa o resultado pela mesma
// `situacaoDaRampa` (rotina/sono.ts), pra a hora da notificação bater com a tela.

export { CHAVE_INICIO_RAMPA, garantirInicioRampa } from "./inicio-rampa";

/** O que a rampa precisa do banco: o início (ou `null`, ausente ou inválido) e as noites de luz apagada marcadas. */
export interface RampaDoSono {
  inicio: string | null;
  noites: string[];
}

export async function lerRampaDoSono(): Promise<RampaDoSono> {
  const itemLuz = PERFIL.sono?.itemLuz;
  const [inicio, noites] = await Promise.all([
    lerEstado<unknown>(CHAVE_INICIO_RAMPA, null),
    itemLuz === undefined ? Promise.resolve([]) : lerDatasMarcadas(itemLuz),
  ]);
  return { inicio: ehData(inicio) ? inicio : null, noites };
}

/** A rampa do banco, reativa; `undefined` enquanto carrega. */
export function useRampaDoSono(): RampaDoSono | undefined {
  return useLiveQuery(lerRampaDoSono, []);
}
