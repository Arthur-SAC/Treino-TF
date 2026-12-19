import { diasEntre, ehData, minutosDoDia } from "./data";

// `ehData` mora em rotina/data.ts; daqui sai pelo mesmo nome (o contrato da 14c).
export { ehData };

// A rampa do sono (E6, Task 14c; pre-flight G9). Puro: a rampa chega por parâmetro (o bloco passa
// `PERFIL.metas.sonoRampa`), e nenhum horário mora aqui. Horários "HH:MM" de uma noite podem passar da meia-noite
// (começar 00:40 e chegar a 23:10): as contas medem a noite a partir do meio-dia, pra ela ficar crescente.

const DIA_MIN = 24 * 60;
const MEIO_DIA_MIN = 12 * 60;

/** "HH:MM" → minutos desde o meio-dia (00:40 vem depois de 23:10). */
function daNoite(hhmm: string): number {
  return (minutosDoDia(hhmm) - MEIO_DIA_MIN + DIA_MIN) % DIA_MIN;
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Minutos desde o meio-dia → "HH:MM". */
function hora(minNoite: number): string {
  const min = (((minNoite + MEIO_DIA_MIN) % DIA_MIN) + DIA_MIN) % DIA_MIN;
  return `${dois(Math.floor(min / 60))}:${dois(min % 60)}`;
}

/** A hora de deitar: cada semana cumprida adianta `passoMin` a partir de `inicio`, e para no `alvo`. */
export function horaDeDormir(rampa: { inicio: string; alvo: string; passoMin: number }, semanasCumpridas: number): string {
  return hora(Math.max(daNoite(rampa.alvo), daNoite(rampa.inicio) - semanasCumpridas * rampa.passoMin));
}

/**
 * Semanas completas desde `inicioRampa` (de 7 dias, a 1ª começa nele) com pelo menos `diasPraAvancar` noites de luz
 * apagada. A semana em curso só conta quando fecha; semana fraca não avança, mas não zera as outras. `diasFeitos` já
 * chega pela data da noite (a marca da 00:30 é da noite anterior, por `hojeDaNoite`).
 */
export function semanasCumpridas(rampa: { diasPraAvancar: number }, inicioRampa: string, hoje: string, diasFeitos: string[]): number {
  if (!ehData(inicioRampa)) return 0; // início gravado errado: como se a rampa começasse hoje
  const fechadas = Math.max(0, Math.floor(diasEntre(inicioRampa, hoje) / 7));
  const porSemana = new Array<number>(fechadas).fill(0);
  for (const dia of new Set(diasFeitos)) {
    const d = diasEntre(inicioRampa, dia);
    if (d < 0) continue;
    const s = Math.floor(d / 7);
    if (s < fechadas) porSemana[s]++;
  }
  return porSemana.filter((n) => n >= rampa.diasPraAvancar).length;
}

/** A hora em que o PC desliga e a leitura começa: `leituraMin` antes de deitar. */
export function horaPcDesliga(horaDeDeitar: string, leituraMin: number): string {
  return hora(daNoite(horaDeDeitar) - leituraMin);
}

export interface SituacaoRampa {
  /** Semana da rampa em que `hoje` cai (0 = a primeira). */
  semana: number;
  cumpridas: number;
  /** Noites feitas na semana de agora, até `hoje`. */
  nestaSemana: number;
  deitar: string;
  pc: string;
  noAlvo: boolean;
}

/**
 * Tudo o que a tela e o planejador (Task 23) mostram da rampa, pela mesma conta. Sem `inicioRampa` (o bloco nunca
 * abriu) ou com um inválido, é a semana 0: a hora do início da rampa, nenhuma noite contada.
 */
export function situacaoDaRampa(
  rampa: { inicio: string; alvo: string; passoMin: number; diasPraAvancar: number; leituraMin: number },
  inicioRampa: string | null,
  hoje: string,
  diasFeitos: string[],
): SituacaoRampa {
  const valido = ehData(inicioRampa);
  const cumpridas = valido ? semanasCumpridas(rampa, inicioRampa, hoje, diasFeitos) : 0;
  const semana = valido ? Math.max(0, Math.floor(diasEntre(inicioRampa, hoje) / 7)) : 0;
  const nestaSemana = valido
    ? new Set(
        diasFeitos.filter((d) => {
          const k = diasEntre(inicioRampa, d);
          return k >= semana * 7 && k < semana * 7 + 7 && d <= hoje;
        }),
      ).size
    : 0;
  const deitar = horaDeDormir(rampa, cumpridas);
  return { semana, cumpridas, nestaSemana, deitar, pc: horaPcDesliga(deitar, rampa.leituraMin), noAlvo: deitar === rampa.alvo };
}
