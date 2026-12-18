/** A sombra do card, pra o que tem fundo de card mas outro arredondado (o campo de busca). */
export const SOMBRA_CARD = "shadow-[0_1px_6px_rgba(80,40,20,0.08)]";
export const CARD = `rounded-2xl bg-card ${SOMBRA_CARD}`;
export const LINK =
  "inline-flex min-h-toque touch-manipulation select-none items-center rounded-lg px-1 text-sm font-semibold [-webkit-tap-highlight-color:transparent]";
/**
 * Afundar ao toque, pra o que não é `<Toque>` (link que é o próprio card, aba, chave): 44 px, sem atraso de
 * toque duplo nem realce do navegador, e parado com movimento reduzido. Link nunca vai dentro de `<Toque>`, que é botão.
 */
export const PRESSIONA =
  "min-h-toque touch-manipulation select-none [-webkit-tap-highlight-color:transparent] transition-transform duration-100 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";
