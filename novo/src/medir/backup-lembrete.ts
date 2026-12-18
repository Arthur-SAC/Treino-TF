import { diasEntre } from "../rotina/data";

// Os dados dela só existem no celular: sem backup recente, perder o aparelho é perder medidas e fotos.
// De quanto em quanto tempo pedir backup (não é número-alvo). A data do último fica no estado `ultimoBackupEm`.
export const INTERVALO_BACKUP_DIAS = 15;

/** Dias desde o último backup; `null` quando ela nunca fez ou a data guardada não é legível. No futuro: negativo. */
export function diasSemBackup(ultimo: string | null, hoje: string): number | null {
  if (!ultimo || !/^\d{4}-\d{2}-\d{2}$/.test(ultimo)) return null;
  const n = diasEntre(ultimo, hoje);
  return Number.isFinite(n) ? n : null;
}

/** Vence sem backup, com data ilegível, com data no futuro (relógio errado ou dado corrompido) e a partir de 15 dias. */
export function backupVencido(ultimo: string | null, hoje: string): boolean {
  const n = diasSemBackup(ultimo, hoje);
  return n === null || n < 0 || n >= INTERVALO_BACKUP_DIAS;
}
