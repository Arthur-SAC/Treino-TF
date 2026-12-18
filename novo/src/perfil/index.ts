import type { Perfil } from "@/catalogo/perfil";
import { CONTEUDO } from "./conteudo";
import { desenhoFita, desenhoFotos } from "./conteudo/desenhos-medidas";
import { FAIXAS_MEDIDA } from "./conteudo/medidas";
import { expoe } from "./discricao";
import { DESENHOS_ATRIBUTO } from "./icones";
import { MARCA } from "./marca";
import { contrariaObjetivo } from "./objetivo/evitar";
import { CADENCIA, PARTIDA, PERDA_KG_SEMANA, VERBA_CUIDADO_MES } from "./objetivo/metas";
import {
  ACADEMIA_PADRAO, ACADEMIAS, ATRIBUTO_COMIDA, FASE_DA_GRANDE, FASE_INICIAL, GRUPOS, MEDIDA_PESO_CORPORAL, MEDIDAS, NOMES_ACADEMIA,
  PERIODO_NOITE_LIVRE, PERIODOS, ROTULOS_PERIODO, UNIDADE_MEDIDA,
} from "./vocabulario";

export type Academia = (typeof ACADEMIAS)[number];
export type Grupo = (typeof GRUPOS)[number];
export type IdMedida = (typeof MEDIDAS)[number];
export type Periodo = (typeof PERIODOS)[number];
export type Cor = keyof typeof MARCA.coresAtributo;

export const PERFIL: Perfil = {
  catalogo: CONTEUDO,
  partida: PARTIDA,
  expoe,
  contrariaObjetivo,
  academias: { ids: ACADEMIAS, nomes: NOMES_ACADEMIA, padrao: ACADEMIA_PADRAO },
  grupos: GRUPOS,
  medidas: { ids: MEDIDAS, unidade: UNIDADE_MEDIDA, pesoCorporal: MEDIDA_PESO_CORPORAL },
  faseInicial: FASE_INICIAL,
  faseDaGrande: FASE_DA_GRANDE,
  periodos: { ids: PERIODOS, rotulos: ROTULOS_PERIODO, noiteLivre: PERIODO_NOITE_LIVRE },
  marca: MARCA,
  icones: DESENHOS_ATRIBUTO,
  textos: { chegouLa: "Você chegou lá", verba: "Cuidado e estilo" }, // título da comemoração grande; rótulo da verba da Compras
  atributoComida: ATRIBUTO_COMIDA,
  metas: { cadencia: CADENCIA, perdaKgSemana: PERDA_KG_SEMANA, verbaCuidadoMes: VERBA_CUIDADO_MES },
  medir: {
    fotos: { instrucao: "i-medir-fotos", figura: desenhoFotos(), lado: "esquerdo" },
    fita: { instrucao: "i-medir-fita", figura: desenhoFita() },
    faixas: FAIXAS_MEDIDA,
    minutos: { pesagem: 2, completo: 25 },
  },
  progresso: {
    destaque: { medida: "cinturaFina", rotulo: "Cintura" },
    razao: { num: "cinturaFina", den: "quadril", rotulo: "C ÷ Q" },
    resumo: [
      { rotulo: "Quadril", medidas: ["quadril"] },
      { rotulo: "Cintura no umbigo", medidas: ["cinturaUmbigo"] },
      { rotulo: "Coxa E / D", medidas: ["coxaE", "coxaD"] },
    ],
  },
};

// Só para os testes do perfil (novo/tests/perfil/ e os que fixam conteúdo dela); o motor lê PERFIL.
export * from "./objetivo/metas";
export { EVITAR_NO_TREINO, contrariaObjetivo, type Evitar } from "./objetivo/evitar";
export { EXPOE, expoe } from "./discricao";
