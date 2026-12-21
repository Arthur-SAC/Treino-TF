import type { Perfil } from "@/catalogo/perfil";
import { minutosDoDia } from "@/rotina/data";
import { CONTEUDO } from "./conteudo";
import { desenhoFita, desenhoFotos } from "./conteudo/desenhos-medidas";
import { FAIXAS_MEDIDA } from "./conteudo/medidas";
import { expoe } from "./discricao";
import { DESENHOS_ATRIBUTO } from "./icones";
import { MARCA } from "./marca";
import { contrariaObjetivo } from "./objetivo/evitar";
import { CADENCIA, KCAL_DIA_POR_FASE, NIVEL_AGORA_NAO_DIAS, PROTEINA_G, PARTIDA, PAUSA_TRABALHO, PERDA_KG_SEMANA, SONO_RAMPA, VERBA_CUIDADO_MES, VERBA_CUIDADO_POR_NIVEL_PELE, VERBA_ESTILO_MES, VOZ_HZ } from "./objetivo/metas";
import { ORDEM_POSICOES } from "./conteudo/trabalho";
import {
  ACADEMIA_PADRAO, ACADEMIAS, ACADEMIAS_RENOMEADAS, ATRIBUTO_COMIDA, FASE_DA_GRANDE, FASE_INICIAL, GRUPOS, MEDIDA_PESO_CORPORAL, MEDIDAS, NOMES_ACADEMIA,
  PERIODO_NOITE_LIVRE, PERIODOS, ROTULOS_PERIODO, UNIDADE_MEDIDA,
} from "./vocabulario";

export type Academia = (typeof ACADEMIAS)[number];
export type Grupo = (typeof GRUPOS)[number];
export type IdMedida = (typeof MEDIDAS)[number];
export type Periodo = (typeof PERIODOS)[number];
export type Cor = keyof typeof MARCA.coresAtributo;

// Os lembretes dela (E6, Task 22; G7: um lembrete por coisa). PC e leitura saem da rampa do sono (metas.sonoRampa).
// Água (item "agua-do-dia", 3 L no dia) e lanche antes do treino (item "lanche-pre", seg–sex) ligados na Task 6.
// Janela da água (Task 6, carry da T22): o planejador toca a água na janela da pausa. Dia útil: a do expediente
// (sexta até 13:00, antes do treino; o treino e o lanche carregam a água da tarde). Sábado e domingo não têm
// expediente nem pausa (o item da pausa é só de dia útil): a janela é a mesma manhã e vai até as 18:00, a parte
// mais quente do dia. A pausa não muda com isso.
// Revisão da E6 (decisão dela, 2026-12-19): pausa e água num aviso só nos dias de pausa (seg–sex: a água vai no texto da
// pausa; sábado e domingo, ou com a pausa desligada, a água toca sozinha), e nada às 06:00 no fim de semana (a manhã só
// de segunda a sexta: o guia do sono manda dormir mais no sábado e no domingo).
const LEMBRETES: NonNullable<Perfil["lembretes"]> = {
  padrao: {
    geral: true,
    porTipo: {
      manha: { ligado: true, hora: "06:00" }, // mobilidade antes do trabalho; só seg–sex (diasPorTipo)
      pausa: { ligado: true, intervaloMin: PAUSA_TRABALHO.intervaloMin }, // levantar a cada pausa no expediente
      // seg–qui: depois do lanche no carro (16:00) e da voz no carro parado (até 10 min, VOZ_MIN_DIA); sexta em horaPorDia
      // (sem voz: lanche 13:45, treino 14:15). Revisão do lote 4, 2026-12-21: antes 16:15, no meio da voz.
      treino: { ligado: true, hora: "16:25" },
      pc: { ligado: true },
      ler: { ligado: true },
      medir: { ligado: true, hora: "06:05" }, // em jejum, antes do café
      beber: { ligado: true, intervaloMin: 60 }, // de hora em hora na janela da água
      // no carro, na saída do trabalho (16:00), antes da voz e do treino (decisão dela, 2026-12-21: nunca no expediente,
      // ela tem vergonha de comer lá); sexta em horaPorDia
      lanchar: { ligado: true, hora: "16:00" },
    },
  },
  itens: { manha: "mobilidade-quadril", pausa: "como-sentar", pc: "pc-desligado", ler: "leitura", beber: "agua-do-dia", lanchar: "lanche-pre" },
  pausa: { inicio: PAUSA_TRABALHO.inicio, fim: "16:00", fimPorDia: { 0: "18:00", 5: "13:00", 6: "18:00" } }, // sexta termina mais cedo; sáb/dom só a água
  horaPorDia: { treino: { 5: "14:15" }, lanchar: { 5: "13:45" } }, // sexta: saída às 13:00, lanche no carro uns 45 min antes do treino das 14:30
  diasPorTipo: { manha: [1, 2, 3, 4, 5] },
  beberNaPausa: true,
};

export const PERFIL: Perfil = {
  catalogo: CONTEUDO,
  partida: PARTIDA,
  expoe,
  contrariaObjetivo,
  academias: { ids: ACADEMIAS, nomes: NOMES_ACADEMIA, padrao: ACADEMIA_PADRAO, renomeadas: ACADEMIAS_RENOMEADAS },
  grupos: GRUPOS,
  medidas: { ids: MEDIDAS, unidade: UNIDADE_MEDIDA, pesoCorporal: MEDIDA_PESO_CORPORAL },
  faseInicial: FASE_INICIAL,
  faseDaGrande: FASE_DA_GRANDE,
  periodos: { ids: PERIODOS, rotulos: ROTULOS_PERIODO, noiteLivre: PERIODO_NOITE_LIVRE },
  marca: MARCA,
  icones: DESENHOS_ATRIBUTO,
  textos: {
    chegouLa: "Você chegou lá", // título da comemoração grande
    verba: "Cuidado", // rótulo da verba de cuidado da Compras (pele, cabelo, pelos)
    verbaSeparada: "Estilo", // rótulo da verba própria do estilo (decisão dela, 2026-12-21)
    revisarAoChegar: "Revisar com o seu corpo de agora", // aviso das fases depois da TH (decisão dela, 2026-12-17)
    praVoces: "Pra vocês duas", // título da seção de praVoces das instruções
  },
  atributoComida: ATRIBUTO_COMIDA,
  diaDasCompras: 0, // ela faz as compras no domingo, pra semana que começa na segunda (2026-12-18)
  lembretes: LEMBRETES,
  sono: { itemLuz: "luz-apagada" }, // Task 14: as noites da rampa e o "feito" da noite contam pela luz apagada
  // As 7 posições da vez (Task 11): trocam no começo da pausa e a cada pausa, a mesma conta do lembrete.
  posicoes: { ordem: ORDEM_POSICOES, inicioMin: minutosDoDia(PAUSA_TRABALHO.inicio), intervaloMin: PAUSA_TRABALHO.intervaloMin },
  instrucoesDeTela: { naoPerturbe: "i-nao-perturbe" }, // o guia do Não perturbe em /ajustes (conteudo/ajustes.ts)
  metas: { cadencia: CADENCIA, perdaKgSemana: PERDA_KG_SEMANA, verbaCuidadoMes: VERBA_CUIDADO_MES,
    // A verba de cuidado sobe com o nível da Pele (N2: 250) e o estilo tem a dele (decisão dela, 2026-12-21).
    verbaCuidadoPorNivel: { atributo: "pele", degraus: [{ nivelMin: 2, limite: VERBA_CUIDADO_POR_NIVEL_PELE[1] }] },
    verbaSeparada: { limite: VERBA_ESTILO_MES, atributos: ["estilo"] },
    sonoRampa: SONO_RAMPA, vozHz: VOZ_HZ,
    // Lote 5: nenhuma troca da lista de troca tira o dia do piso de proteína nem passa do teto de kcal da fase.
    trocas: { proteinaMin: PROTEINA_G[0], kcalMax: Object.fromEntries(Object.entries(KCAL_DIA_POR_FASE).map(([f, [, teto]]) => [f, teto])) },
    nivelAgoraNaoDias: NIVEL_AGORA_NAO_DIAS }, // subir de nível: avisa, ela aceita; "Agora não" espera 7 dias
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
