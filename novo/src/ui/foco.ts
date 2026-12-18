const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mantém o Tab dentro de `caixa` (dialog modal): do último volta pro primeiro e vice-versa;
 * foco que estava fora entra pelo começo (ou pelo fim, com Shift). Chame no `keydown`.
 */
export function prenderTab(e: KeyboardEvent, caixa: HTMLElement | null): void {
  if (e.key !== "Tab" || !caixa) return;
  const alvos = Array.from(caixa.querySelectorAll<HTMLElement>(FOCAVEIS));
  e.preventDefault();
  if (alvos.length === 0) return;
  const atual = document.activeElement as HTMLElement | null;
  const i = atual ? alvos.indexOf(atual) : -1;
  const dentro = atual !== null && caixa.contains(atual);
  let proximo: HTMLElement;
  if (e.shiftKey) proximo = i <= 0 ? alvos[alvos.length - 1] : alvos[i - 1];
  else if (i === -1) proximo = dentro ? (alvos.find((el) => atual!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? alvos[0]) : alvos[0];
  else proximo = i === alvos.length - 1 ? alvos[0] : alvos[i + 1];
  proximo.focus();
}

/**
 * Põe o campo focado (ou `alvo`, o grupo que precisa aparecer com ele) no meio da área visível. No celular o teclado abre depois do foco e encolhe a
 * área visível: centraliza na hora e de novo quando o teclado termina de abrir (resize do
 * visualViewport, até 1 s depois), pra o campo não ficar atrás do teclado nem de uma barra fixa.
 */
export function centralizarAoFocar(el: HTMLElement, alvo: HTMLElement = el): void {
  const centralizar = () => {
    if (document.activeElement === el) alvo.scrollIntoView?.({ block: "center" });
  };
  centralizar();
  const vv = typeof window !== "undefined" ? window.visualViewport : null;
  if (!vv) return;
  const parar = () => {
    vv.removeEventListener("resize", centralizar);
    clearTimeout(t);
  };
  const t = setTimeout(parar, 1000);
  vv.addEventListener("resize", centralizar);
  el.addEventListener("blur", parar, { once: true });
}
