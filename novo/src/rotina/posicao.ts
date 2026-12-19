import type { Id } from "../catalogo/tipos";
import { diasEntre, minutosDoDia } from "./data";

// A posição da vez (E6, Task 11c; pre-flight G8). Puro: a ordem, o início e o intervalo chegam por parâmetro
// (o bloco passa os do perfil; a Task 23 troca o intervalo pelo configurado na pausa, e o planejador passa o mesmo,
// pra o "Agora:" da notificação bater com a tela). Nada de horário ou data de perfil mora aqui.

/**
 * Âncora de calendário do motor (uma segunda-feira qualquer, longe no passado): só serve pra numerar os dias e
 * fazer cada dia começar numa posição diferente do anterior. Não é data de ninguém; trocar muda só em qual
 * posição cada dia começa.
 */
const ANCORA = "2000-01-03";

const mod = (x: number, n: number) => ((x % n) + n) % n;

/**
 * A posição de agora e a seguinte. `seq` = a pausa do dia (antes de `inicioMin`, a primeira); cada dia anda uma
 * posição em relação ao anterior, então dias seguidos nunca começam na mesma (com 2 ou mais posições). O "depois"
 * é a seguinte na ordem, com volta ao início.
 */
export function posicaoDaVez(
  p: { ordem: readonly Id[]; inicioMin: number; intervaloMin: number },
  data: string,
  hhmm: string,
): { agora: Id; depois: Id } {
  const n = p.ordem.length;
  const seq = Math.max(0, Math.floor((minutosDoDia(hhmm) - p.inicioMin) / p.intervaloMin));
  const dia = diasEntre(ANCORA, data);
  const idx = mod(dia + seq, n);
  return { agora: p.ordem[idx], depois: p.ordem[(idx + 1) % n] };
}

const dois = (n: number) => String(n).padStart(2, "0");

/** A hora local ("HH:MM") de um instante em ms (quem chama lê o instante de `agoraMs()`). */
export function hhmmDe(ms: number): string {
  const d = new Date(ms);
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
