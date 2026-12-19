import { ehData } from "../rotina/data";
import { gravarEstadoSeAusente } from "./estado";

// O início da rampa do sono (pre-flight G9), num módulo à parte pra `dados/marcacoes.ts` gravar sem importar
// `dados/sono.ts` (que lê as marcações): nada de import circular. `dados/sono.ts` reexporta os dois.

export const CHAVE_INICIO_RAMPA = "sono:inicioRampa";

/**
 * Padrão de `sono:inicioRampa`: a primeira data em que o bloco do sono abriu ou em que o item de luz
 * (`PERFIL.sono.itemLuz`) foi marcado, o que vier antes. Grava só se ausente ou inválido, numa transação, e nunca
 * troca uma data válida. O planejador nunca grava (sem início, a conta é a da semana 0).
 */
export async function garantirInicioRampa(hoje: string): Promise<void> {
  await gravarEstadoSeAusente(CHAVE_INICIO_RAMPA, hoje, ehData);
}
