// Lido na hora (não é hook): serve em componente, em handler e fora do React.
// Só animação obedece; som não olha isto.
export function usaMovimentoReduzido(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches === true
    );
  } catch {
    return false;
  }
}
