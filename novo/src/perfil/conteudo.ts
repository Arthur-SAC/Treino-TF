import { juntar } from "@/catalogo/juntar";
import type { Catalogo } from "@/catalogo/tipos";
// "./conteudo" resolveria pra este próprio arquivo: o índice das fatias é importado pelo caminho explícito.
import { FATIAS } from "./conteudo/index";

export const CONTEUDO: Catalogo = juntar(...Object.values(FATIAS));
