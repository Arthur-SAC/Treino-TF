import type { Id } from "../catalogo/tipos";

/**
 * Pra onde o toque num guia leva: a tela do guia. A única montagem de `/guia/` (folha do atributo, camada "guias"
 * da Lista, busca e o bloco da posição); ninguém escreve o endereço à mão.
 */
export function rotaDoGuia(id: Id): string {
  return `/guia/${id}`;
}
