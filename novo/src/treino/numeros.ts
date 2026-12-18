// Leitura e escrita dos números digitados na sessão. Puro.

const KG = /^\d+(?:[.,]\d{1,2})?$/;
const INTEIRO = /^\d+$/;

/** kg digitado: vírgula ou ponto, 0 a 500, até 2 casas. */
export function lerKg(texto: string): number | "vazio" | "invalido" {
  const t = texto.trim();
  if (t === "") return "vazio";
  if (!KG.test(t)) return "invalido";
  const n = Number(t.replace(",", "."));
  return n >= 0 && n <= 500 ? n : "invalido";
}

/** Repetições digitadas: inteiro de 1 a 100. */
export function lerReps(texto: string): number | "vazio" | "invalido" {
  const t = texto.trim();
  if (t === "") return "vazio";
  if (!INTEIRO.test(t)) return "invalido";
  const n = Number(t);
  return n >= 1 && n <= 100 ? n : "invalido";
}

/** "42,5", "40". */
export function formatarKg(kg: number): string {
  return String(kg).replace(".", ",");
}

/** "40 × 10"; "10 reps" quando sem carga; "—" quando nunca foi feito. */
export function formatarUltima(u: { kg: number; reps: number } | null): string {
  if (!u) return "—";
  return u.kg === 0 ? `${u.reps} reps` : `${formatarKg(u.kg)} × ${u.reps}`;
}
