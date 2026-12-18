// Um regex só, final desde a E1. Vale pra todo rótulo visível e texto de notificação.
// O texto de Instrucao só aparece com a tela aberta e não passa por aqui.
export const EXPOE =
  /\bTRH\b|\bTH\b|horm|fertilidade|disforia|transi[çc][ãa]o|\btrans\b|intimidade|[íi]ntim|intimate|firmeza|sexo|sexual|safad|s[êe]men|lingerie|calcinha|suti[ãa]|silicone|estradiol|espironolactona|ciproterona|feminin|feminiz/i;

export function expoe(texto: string): boolean {
  return EXPOE.test(texto);
}
