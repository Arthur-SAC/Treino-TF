// O relógio do app: só hojeISO, hojeDeMedir, hojeDaNoite, passouDaManha e agoraMs leem a hora. O resto é conta sobre
// a string, em UTC puro, pra o fuso nunca mexer no resultado.

const DIA_MS = 86_400_000;

function utc(data: string): number {
  const [a, m, d] = data.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Hora "HH:MM" de 00:00 a 23:59 (a única regra de hora do app: perfil, configuração, planejador e telas). */
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "HH:MM" → minutos desde a meia-noite. Quem chama garante o formato (`HHMM`). */
export function minutosDoDia(hhmm: string): number {
  return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
}

/**
 * "AAAA-MM-DD" e um dia que existe no calendário? O `Date.parse` sozinho rolava a data impossível pro mês seguinte
 * (31/02 → 03/03); a volta pelo UTC desfaz isso. A rampa do sono e o backup usam esta.
 */
export function ehData(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const local = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

/** A data local (AAAA-MM-DD) de um instante dado (puro; o planejador dos lembretes recebe o instante pronto). */
export const dataLocal = (d: Date): string => local(d);

/** Data de hoje no fuso do aparelho (local, não UTC): AAAA-MM-DD. */
export function hojeISO(): string {
  return local(new Date());
}

/** O dia de medir começa às 4h: o celular aberto à meia-noite e vinte ainda está no dia anterior. */
const VIRADA_DE_MEDIR_MS = 4 * 3_600_000;

/** Data do dia de medir (local, agora − 4 h): a trava, o adiar e o que /medir grava leem só por aqui. */
export function hojeDeMedir(): string {
  return dataDeMedir(Date.now());
}

/** A data do dia de medir de um instante dado (puro): a mesma conta de `hojeDeMedir`, pros lembretes (Task 23). */
export function dataDeMedir(ms: number): string {
  return depoisDaVirada(ms);
}

/** A data local com a virada das 4h (Task 26: a conta que dataDeMedir e dataDaNoite repetiam). */
function depoisDaVirada(ms: number): string {
  return local(new Date(ms - VIRADA_DE_MEDIR_MS));
}

/**
 * Data da noite (local, agora − 4 h, a mesma virada do dia de medir): a luz apagada à 00:30 da sexta é da noite de
 * quinta. Só o Início e o item aberto leem, e só pros itens do período de antes de dormir (`PERFIL.periodos.noiteLivre`);
 * o resto do dia segue `hojeISO`. Pre-flight G9, E6 Task 14c.
 */
export function hojeDaNoite(): string {
  return dataDaNoite(Date.now());
}

/** A data da noite de um instante dado (puro): a mesma conta de `hojeDaNoite`, pro planejador dos lembretes (Task 22). */
export function dataDaNoite(ms: number): string {
  return depoisDaVirada(ms);
}

/** Hora (local) em que a manhã do jejum acaba: dali até a virada das 4h, medir fica pra amanhã cedo. */
export const FIM_DA_MANHA_H = 11;

/** Já passou da manhã do dia de medir (das 11h até as 4h da madrugada seguinte). */
export function passouDaManha(): boolean {
  const h = new Date().getHours();
  return h >= FIM_DA_MANHA_H || h * 3_600_000 < VIRADA_DE_MEDIR_MS;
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
