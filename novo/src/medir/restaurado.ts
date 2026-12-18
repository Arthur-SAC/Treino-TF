// "Backup restaurado." sobrevive à trava: restaurar pode tirar o adiamento ou o peso da semana, e a trava leva
// pra /medir no mesmo instante. O sinal fica no sessionStorage por 1 minuto e a abertura de /medir mostra.
import { agoraMs } from "../rotina/data";

const CHAVE = "trein-novo:restauradoEm";
const VALE_MS = 60_000;

export function marcarRestaurado(): void {
  try {
    sessionStorage.setItem(CHAVE, String(agoraMs()));
  } catch {
    // sem sessionStorage, só a tela de Ajustes diz
  }
}

/** Restaurou há menos de 1 minuto? Só lê; quem mostrou apaga com `esquecerRestaurado`. */
export function acabouDeRestaurar(): boolean {
  try {
    const em = Number(sessionStorage.getItem(CHAVE));
    return em > 0 && agoraMs() - em >= 0 && agoraMs() - em < VALE_MS;
  } catch {
    return false;
  }
}

export function esquecerRestaurado(): void {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    // nada a apagar
  }
}
