/**
 * Pede ao navegador pra não apagar o banco quando faltar espaço no aparelho (sem isso, o Chrome do Android pode
 * limpar o site inteiro). Pedido na abertura do app, depois de guardar foto e depois de restaurar. Nunca rejeita.
 */
export async function pedirArmazenamentoPersistente(): Promise<void> {
  try {
    if (await navigator.storage?.persisted?.()) return;
    await navigator.storage?.persist?.();
  } catch {
    // sem a permissão, segue como está
  }
}
