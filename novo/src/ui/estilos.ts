/** A sombra do card, pra o que tem fundo de card mas outro arredondado (o campo de busca). */
export const SOMBRA_CARD = "shadow-[0_1px_6px_rgba(80,40,20,0.08)]";
export const CARD = `rounded-2xl bg-card ${SOMBRA_CARD}`;
/** A sombra da barra de abas: pra cima, porque a barra fica colada no rodapé (Task 26: nenhuma sombra literal fora daqui). */
export const SOMBRA_BARRA = "shadow-[0_-2px_10px_rgba(80,40,20,0.06)]";
/**
 * Toque de 44 px sem ocupar 44 px na linha (Task 26): uma área invisível centrada por cima do texto. Pra link curto
 * dentro de texto corrido que quebra linha (as alternativas do treino do dia), onde o min-h-toque abria um vão de
 * ~24 px entre as linhas. Onde houver lugar, o alvo continua com min-h-toque.
 */
export const TOQUE_INVISIVEL =
  "relative touch-manipulation select-none [-webkit-tap-highlight-color:transparent] before:absolute before:inset-x-0 before:top-1/2 before:min-h-toque before:-translate-y-1/2 active:opacity-70";
export const LINK =
  "inline-flex min-h-toque touch-manipulation select-none items-center rounded-lg px-1 text-sm font-semibold [-webkit-tap-highlight-color:transparent]";
/**
 * Afundar ao toque, pra o que não é `<Toque>` (link que é o próprio card, aba, chave): 44 px, sem atraso de
 * toque duplo nem realce do navegador, e parado com movimento reduzido. Link nunca vai dentro de `<Toque>`, que é botão.
 */
export const PRESSIONA =
  "min-h-toque touch-manipulation select-none [-webkit-tap-highlight-color:transparent] transition-transform duration-100 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";
/** Botão em pílula de 44 px (Aceitar / Agora não do nível, Confirmar da folha). A cor vem de quem usa. */
export const BOTAO_PILULA =
  "min-h-toque min-w-toque touch-manipulation select-none rounded-full px-4 text-sm font-semibold disabled:opacity-60 [-webkit-tap-highlight-color:transparent]";
