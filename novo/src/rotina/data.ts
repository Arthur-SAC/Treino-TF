// O relógio do app: só hojeISO, hojeDeMedir e agoraMs leem a hora. O resto é conta sobre a string,
// em UTC puro, pra o fuso nunca mexer no resultado.

const DIA_MS = 86_400_000;

function utc(data: string): number {
  const [a, m, d] = data.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const dois = (n: number) => String(n).padStart(2, "0");

const local = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

/** Data de hoje no fuso do aparelho (local, não UTC): AAAA-MM-DD. */
export function hojeISO(): string {
  return local(new Date());
}

/** O dia de medir começa às 4h: o celular aberto à meia-noite e vinte ainda está no dia anterior. */
const VIRADA_DE_MEDIR_MS = 4 * 3_600_000;

/** Data do dia de medir (local, agora − 4 h): a trava, o adiar e o que /medir grava leem só por aqui. */
export function hojeDeMedir(): string {
  return local(new Date(Date.now() - VIRADA_DE_MEDIR_MS));
}

/** O instante agora, em ms (descanso e lembretes). */
export function agoraMs(): number {
  return Date.now();
}

/** Nome do dia pelo índice de `diaSemana` (0 = domingo): "Segunda · Treino de pernas". */
export const NOME_DIA_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

/** "2026-12-15" → "15/12". */
export const diaMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

/** 0 = domingo. */
export function diaSemana(data: string): number {
  return new Date(utc(data)).getUTCDay();
}

export function somarDias(data: string, n: number): string {
  return iso(utc(data) + n * DIA_MS);
}

/** Inteiro: ate − de. */
export function diasEntre(de: string, ate: string): number {
  return Math.round((utc(ate) - utc(de)) / DIA_MS);
}

function segunda(data: string): number {
  const dia = diaSemana(data);
  return utc(data) - ((dia + 6) % 7) * DIA_MS;
}

/** Semana ISO 8601 ("AAAA-Www"), segunda a domingo, com o ano da semana. */
export function semanaISO(data: string): string {
  const quinta = segunda(data) + 3 * DIA_MS; // a quinta decide o ano da semana
  const ano = new Date(quinta).getUTCFullYear();
  const semana1 = segunda(`${ano}-01-04`); // a semana 1 contém 4 de janeiro
  const n = Math.round((segunda(data) - semana1) / (7 * DIA_MS)) + 1;
  return `${ano}-W${dois(n)}`;
}

function segundaDaSemana(semana: string): number {
  const m = /^(\d{4})-W(\d{2})$/.exec(semana);
  if (!m) throw new Error(`Semana inválida: "${semana}"`);
  return segunda(`${m[1]}-01-04`) + (Number(m[2]) - 1) * 7 * DIA_MS;
}

/** Segunda-feira (`AAAA-MM-DD`) da semana ISO "AAAA-Www"; formato errado lança `Semana inválida: "<x>"`. */
export function inicioDaSemanaISO(semana: string): string {
  return iso(segundaDaSemana(semana));
}

/** Semanas de `de` até `ate` ("AAAA-Www"); negativo se `ate` vier antes. */
export function semanasEntre(de: string, ate: string): number {
  return Math.round((segundaDaSemana(ate) - segundaDaSemana(de)) / (7 * DIA_MS));
}

/** Meio-dia local de uma data AAAA-MM-DD (pra alimentar funções que pedem Date). */
export function dataDeISO(data: string): Date {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}
