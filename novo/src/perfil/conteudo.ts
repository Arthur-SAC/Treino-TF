import type { Catalogo } from "@/catalogo/tipos";
import { ATRIBUTOS } from "./conteudo/atributos";
import { EXERCICIOS_INFERIOR, INSTRUCOES_INFERIOR } from "./conteudo/exercicios-inferior";
import { EXERCICIOS_SUPERIOR, INSTRUCOES_SUPERIOR } from "./conteudo/exercicios-superior";
import { FASES } from "./conteudo/fases";
import { INSTRUCOES } from "./conteudo/instrucoes";
import { INSTRUCOES_MEDIDAS } from "./conteudo/instrucoes-medidas";
import { ITENS } from "./conteudo/itens";
import { AREAS, CARDAPIOS, MURAIS, PRODUTOS, RECEITAS } from "./conteudo/lista";
import { MEDIDAS_CATALOGO } from "./conteudo/medidas";
import { TREINOS } from "./conteudo/treinos";

export const CONTEUDO: Catalogo = {
  fases: FASES,
  atributos: ATRIBUTOS,
  itens: ITENS,
  exercicios: [...EXERCICIOS_INFERIOR, ...EXERCICIOS_SUPERIOR],
  treinos: TREINOS,
  medidas: MEDIDAS_CATALOGO,
  instrucoes: { ...INSTRUCOES, ...INSTRUCOES_INFERIOR, ...INSTRUCOES_SUPERIOR, ...INSTRUCOES_MEDIDAS },
  produtos: PRODUTOS,
  receitas: RECEITAS,
  cardapios: CARDAPIOS,
  areas: AREAS,
  murais: MURAIS,
};
