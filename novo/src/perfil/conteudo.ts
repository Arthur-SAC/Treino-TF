import { juntar } from "@/catalogo/juntar";
import type { Catalogo } from "@/catalogo/tipos";
// "./conteudo" resolveria pra este próprio arquivo: o índice das fatias é importado pelo caminho explícito.
import { FATIAS } from "./conteudo/index";
import { QUAL_COMPRAR } from "./conteudo/qual-comprar";

const juntado = juntar(...Object.values(FATIAS));

// O que comprar de cada produto mora num lugar só (conteudo/qual-comprar.ts) e entra aqui, depois de juntar as fatias.
export const CONTEUDO: Catalogo = {
  ...juntado,
  produtos: juntado.produtos.map((p) => (QUAL_COMPRAR[p.id] !== undefined ? { ...p, compra: QUAL_COMPRAR[p.id] } : p)),
};
