import type { Fatia } from "@/catalogo/juntar";
import { AJUSTES } from "./ajustes";
import { ATRIBUTOS } from "./atributos";
import { FASES } from "./fases";
import { INSTRUCOES_MEDIDAS } from "./instrucoes-medidas";
import { AREAS, MURAIS } from "./lista-areas";
import { MEDIDAS_CATALOGO } from "./medidas";
import { CABELO } from "./cabelo";
import { COMIDA } from "./comida";
import { PELE } from "./pele";
import { PELOS } from "./pelos";
import { ESTILO } from "./estilo";
import { TRABALHO } from "./trabalho";
import { GINGADO } from "./gingado";
import { CONSULTAS } from "./consultas";
import { MOBILIDADE } from "./mobilidade";
import { SONO } from "./sono";
import { LEITURA_FATIA } from "./leitura";
import { DESENHO } from "./desenho";
import { RPG } from "./rpg";
import { CONTEUDO_AREA } from "./conteudo-area";
import { FINANCAS } from "./financas";
import { TREINO } from "./treino";
import { VOZ } from "./voz";

// O catálogo dela em fatias, uma por área (E6, Task 2; pre-flight G1/G28). Os nomes de área são ids dela: o motor
// nunca os vê (`juntar` e `paraMarkdown` recebem fatias e texto). A fatia provisória da E2 saiu na Task 25: todo item,
// instrução e produto mora na fatia da sua área. A ordem das chaves é a ordem da junção (conteudo.ts).
// `fases.ts` não é fatia: é a montagem das fases, que entra aqui junto com os atributos.
export const FATIAS = {
  atributos: { atributos: ATRIBUTOS, fases: FASES },
  treino: TREINO,
  comida: COMIDA,
  pele: PELE,
  cabelo: CABELO,
  pelos: PELOS,
  estilo: ESTILO,
  trabalho: TRABALHO,
  gingado: GINGADO,
  mobilidade: MOBILIDADE,
  sono: SONO,
  leitura: LEITURA_FATIA,
  desenho: DESENHO,
  rpg: RPG,
  conteudo: CONTEUDO_AREA,
  financas: FINANCAS,
  consultas: CONSULTAS,
  voz: VOZ,
  // Montada aqui com os arquivos da E4, que ficam onde estão (o perfil/index.ts lê deles FAIXAS_MEDIDA e os desenhos).
  medidas: { medidas: MEDIDAS_CATALOGO, instrucoes: INSTRUCOES_MEDIDAS },
  lista: { areas: AREAS, murais: MURAIS },
  ajustes: AJUSTES,
} satisfies Record<string, Fatia>;

export type AreaConteudo = keyof typeof FATIAS;
