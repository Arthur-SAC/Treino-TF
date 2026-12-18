import type { Area, Catalogo, Id, Secao } from "../catalogo/tipos";

/** Slug de rota de cada dia, sem acento; índice = `getDay` (0 = domingo). O nome visível é o `NOME_DIA_SEMANA`. */
export const DIAS_SLUG: string[] = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];

/** A primeira área (na ordem do catálogo) que tem o atributo. */
export function areaDoAtributo(c: Catalogo, atributo: Id): Area | undefined {
  return c.areas.find((a) => a.atributos.includes(atributo));
}

/** A primeira área (na ordem do catálogo) que tem a seção. */
export function areaDaSecao(c: Catalogo, secao: Secao): Area | undefined {
  return c.areas.find((a) => a.secoes.includes(secao));
}

/** A área cuja camada mostra o produto: a do atributo dele, desde que tenha a seção Produtos. */
export function areaDoProduto(c: Catalogo, atributo: Id): Area | undefined {
  const area = areaDoAtributo(c, atributo);
  return area?.secoes.includes("produtos") ? area : undefined;
}
