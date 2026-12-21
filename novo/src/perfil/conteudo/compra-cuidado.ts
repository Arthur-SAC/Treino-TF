import type { Id, Produto } from "@/catalogo/tipos";

// Ordem da primeira compra de cuidado (correção do objetivo, 2026-12-21). Antes, a 1ª semana pedia tudo de uma vez:
// R$ 582 com o aparador, R$ 382 acima da verba de R$ 200. Agora a primeira compra vem em fila (`Produto.depoisDe`):
// o produto de um mês só aparece na Compras quando os do mês anterior já foram comprados, ou pulados com "Não quero",
// num mês que passou. Só vale pra primeira compra: a reposição corre pelo `duraDias` de cada um.
//
// A conta (o teste em tests/perfil/compra-cuidado.test.ts trava): no mês em que um grupo entra, o preço dele mais a
// reposição média por mês de tudo o que já foi comprado antes (preço × 30,44 ÷ dias do ciclo de reposição, em semanas
// inteiras) cabe na verba de cuidado do nível da Pele: R$ 200 no N1, R$ 250 do N2 em diante.
//
// - 1º mês: o que mais rende pro objetivo e o que mais custa perto da reposição (protetores, sabonete, hidratante com
//   ureia, desodorante, shampoo anticaspa e a touca, que é compra única e só cabe no começo): ~R$ 197.
// - 2º: creme depilatório e máscara. 3º: finalizador. 4º: shampoo comum (até lá, o que já tiver em casa).
// - N2 da Pele: o sérum das dobras primeiro e o gel da noite no mês seguinte. Os dois juntos dão ~R$ 290 no mês; o gel
//   antes do sérum também passa (o sérum entraria em cima da reposição do gel). Nessa ordem, os dois cabem nos 250.
// - O aparador (~R$ 290) fica fora da fila e entra já na 1ª semana (decisão dela, 2026-12-21: compra única, uma vez
//   só, e o pelo é o que mais pesa agora). Nesse mês o cuidado passa da verba de propósito; a instrução dele diz isso.
// - A reposição sozinha passa da verba em alguns meses: em mês de 5 segundas, os dois protetores (ciclo de 4 semanas)
//   vêm duas vezes. A média do N1 é ~R$ 187 por mês, mas um mês ruim chega perto de R$ 300. Isso não sai com fila.
export const ORDEM_COMPRA_CUIDADO: readonly (readonly Id[])[] = [
  ["protetor", "protetor-corpo", "sabonete-rosto", "hidratante-corpo", "desodorante", "shampoo-anticaspa", "touca-cetim"],
  ["creme-depilatorio", "mascara-cabelo"],
  ["finalizador"],
  ["shampoo"],
  ["niacinamida"], // N2 da Pele (nivelMin 2)
  ["adapaleno"], // N2 da Pele (nivelMin 2)
];

/** O `depoisDe` de cada produto de cuidado pela ordem acima (o do 1º mês e quem não está na ordem ficam como estão). */
export function naFilaDoCuidado(produtos: Produto[]): Produto[] {
  return produtos.map((p) => {
    const mes = ORDEM_COMPRA_CUIDADO.findIndex((ids) => ids.includes(p.id));
    return mes > 0 ? { ...p, depoisDe: [...ORDEM_COMPRA_CUIDADO[mes - 1]] } : p;
  });
}
