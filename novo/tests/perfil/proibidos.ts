import type { Fatia } from "@/catalogo/juntar";

// Guarda de dado pessoal (G19, repo público). Os termos proibidos (cidade, estado, serviço de saúde, DDD, valores
// dela) vêm de REVISAO_PROIBIDOS, separados por `;`, e NUNCA são escritos num arquivo do repo, nem num teste. Sem a
// variável, os testes que usam esta guarda ficam pulados (`it.skipIf(!HA_PROIBIDOS)`); o controlador roda com ela
// antes de cada commit de conteúdo.

export const PROIBIDOS: readonly string[] = (process.env.REVISAO_PROIBIDOS ?? "")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

export const HA_PROIBIDOS = PROIBIDOS.length > 0;

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Palavra inteira: nem letra nem dígito colado antes ou depois (um termo curto não casa dentro de outra palavra).
const REGEX = PROIBIDOS.map((p) => new RegExp(`(?<![\\p{L}\\p{N}])${escapar(p)}(?![\\p{L}\\p{N}])`, "iu"));

/**
 * Quantos termos proibidos o texto contém, por palavra inteira e sem diferenciar maiúscula. Devolve só a contagem,
 * pra a falha do teste nunca imprimir o termo no log.
 */
export function quantosProibidos(texto: string): number {
  return REGEX.filter((r) => r.test(texto)).length;
}

/**
 * Os rótulos visíveis de uma fatia (nome e resumo dos itens, nome dos produtos, título das instruções e guias, nome do
 * atributo, dos níveis e dos critérios, nome e resumo da área e nome da fase), cada um com um id de onde veio
 * ("item:<id>.nome"). A mensagem de falha usa só o id, nunca o texto: o rótulo pode ter o termo.
 */
export function rotulosDaFatia(f: Fatia): { id: string; texto: string }[] {
  return [
    ...(f.itens ?? []).flatMap((i) => [{ id: `item:${i.id}.nome`, texto: i.nome }, { id: `item:${i.id}.resumo`, texto: i.resumo }]),
    ...(f.produtos ?? []).map((p) => ({ id: `produto:${p.id}.nome`, texto: p.nome })),
    ...Object.entries(f.instrucoes ?? {}).map(([id, i]) => ({ id: `instrucao:${id}.titulo`, texto: i.titulo ?? "" })),
    // Task 26: o que a Lista e o Início mostram do atributo, da área e da fase também é rótulo visível.
    ...(f.atributos ?? []).flatMap((a) => [
      { id: `atributo:${a.id}.nome`, texto: a.nome },
      ...a.niveis.flatMap((n) => [
        { id: `atributo:${a.id}.nivel${n.numero}`, texto: n.nome },
        ...n.criterios.map((c) => ({ id: `criterio:${c.id}`, texto: c.descricao })),
      ]),
    ]),
    ...(f.areas ?? []).flatMap((a) => [{ id: `area:${a.id}.nome`, texto: a.nome }, { id: `area:${a.id}.resumo`, texto: a.resumo }]),
    ...(f.fases ?? []).flatMap((x) => [{ id: `fase:${x.id}.nome`, texto: x.nome }, ...x.criteriosSaida.map((c) => ({ id: `criterio:${c.id}`, texto: c.descricao }))]),
  ];
}
