import { PERFIL } from "@perfil";
import { diaSemana, inicioDaSemanaISO, semanaISO, somarDias } from "../rotina/data";

// Semanas da lista e das compras ("AAAA-Www", segunda a domingo). A conversão semana → segunda-feira
// é a de rotina/data.ts: aqui só se anda em cima dela.

/** Posição na semana ISO: segunda = 0 … domingo = 6. */
const posicao = (dia: number) => (dia + 6) % 7;

/**
 * A semana que a Compras mostra em `hoje`: do dia das compras do perfil até o domingo, já é a seguinte (comprar no
 * domingo marca na semana em que a comida vai ser comida); antes dele, a do calendário. Segunda = sem antecipar.
 */
export function semanaDasCompras(hoje: string, diaDasCompras: number = PERFIL.diaDasCompras): string {
  const antecipa = posicao(diaDasCompras) > 0 && posicao(diaSemana(hoje)) >= posicao(diaDasCompras);
  return semanaISO(antecipa ? somarDias(hoje, 7) : hoje);
}

/** As 7 datas `AAAA-MM-DD` da semana, de segunda a domingo. */
export function diasDaSemanaISO(semana: string): string[] {
  const segunda = inicioDaSemanaISO(semana);
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}

/** `AAAA-MM` da segunda-feira: a semana que atravessa o mês conta no mês em que começa. */
export function mesDaSemana(semana: string): string {
  return inicioDaSemanaISO(semana).slice(0, 7);
}

/** A semana `n` semanas depois (negativo volta). */
export function semanaSeguinte(semana: string, n = 1): string {
  return semanaISO(somarDias(inicioDaSemanaISO(semana), 7 * n));
}

/** "14 a 20/12"; a semana que atravessa o mês mostra os dois: "28/12 a 3/1". Sem zero à esquerda. */
export function rotuloDaSemana(semana: string): string {
  const dias = diasDaSemanaISO(semana);
  const [, mesIni, diaIni] = dias[0].split("-").map(Number);
  const [, mesFim, diaFim] = dias[6].split("-").map(Number);
  return mesIni === mesFim ? `${diaIni} a ${diaFim}/${mesFim}` : `${diaIni}/${mesIni} a ${diaFim}/${mesFim}`;
}
