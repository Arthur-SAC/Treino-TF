import type { Perfil } from "@/catalogo/perfil";
import { CONTEUDO, FIGURA, POSICOES } from "./conteudo";
import { MARCA } from "./marca";
import {
  ACADEMIA_PADRAO, ACADEMIAS, ATRIBUTO_COMIDA, FASE_DA_GRANDE, FASE_INICIAL, GRUPOS, MEDIDA_PESO_CORPORAL, MEDIDAS, NOMES_ACADEMIA,
  PERIODO_NOITE_LIVRE, PERIODOS, ROTULOS_PERIODO, UNIDADE_MEDIDA,
} from "./vocabulario";

// Perfil de exemplo: o projeto "motor" do Vitest e o tsconfig.novo-motor.json apontam @perfil pra cá.
// Exporta o mesmo que o motor pode ler de um perfil (PERFIL e os tipos derivados), nada mais.

export type Academia = (typeof ACADEMIAS)[number];
export type Grupo = (typeof GRUPOS)[number];
export type IdMedida = (typeof MEDIDAS)[number];
export type Periodo = (typeof PERIODOS)[number];
export type Cor = keyof typeof MARCA.coresAtributo;

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// O que o objetivo do exemplo manda evitar: uma regra em todas as fases e uma só na etapa um (E6: regra por fase).
const EVITAR: { termo: string; porque: string; fases?: string[] }[] = [
  { termo: "proibido", porque: "proibido no exemplo" },
  { termo: "pendulo", porque: "pêndulo só depois da etapa um", fases: ["etapa-um"] },
];

// "Calendário, não dado": a data de partida só ancora os testes de tela na mesma semana.
const PARTIDA_DATA = "2026-12-16";

export const PERFIL: Perfil = {
  catalogo: CONTEUDO,
  partida: { data: PARTIDA_DATA, medidas: { massa: 77, "volta-cintura": 93, "volta-quadril": 100, "volta-ombro": 110 } },
  expoe: (t) => /\bsegredo\b/i.test(t),
  contrariaObjetivo: (e, fase) =>
    EVITAR.filter((x) => (!x.fases || x.fases.includes(fase)) && [e.id, e.nome].some((t) => normalizar(t).includes(x.termo))).map((x) => x.porque),
  // Revisão da E6: o exemplo renomeia duas academias antigas ("velha" → "norte", "antiga" → "sul"), pelo resumoDoId,
  // pra exercitar o upgrade v6 e o restaurar do backup.
  academias: { ids: ACADEMIAS, nomes: NOMES_ACADEMIA, padrao: ACADEMIA_PADRAO, renomeadas: { d40d7c83: "norte", "04cb364d": "sul" } },
  grupos: GRUPOS,
  medidas: { ids: MEDIDAS, unidade: UNIDADE_MEDIDA, pesoCorporal: MEDIDA_PESO_CORPORAL },
  faseInicial: FASE_INICIAL,
  faseDaGrande: FASE_DA_GRANDE,
  periodos: { ids: PERIODOS, rotulos: ROTULOS_PERIODO, noiteLivre: PERIODO_NOITE_LIVRE },
  marca: MARCA,
  icones: Object.fromEntries(CONTEUDO.atributos.map((a) => [`atributo:${a.id}`, '<circle cx="12" cy="12" r="8"/>'])),
  textos: { chegouLa: "Etapa final cumprida", verba: "Cuidado e jogo", revisarAoChegar: "Conferir tudo de novo nesta etapa", praVoces: "Pra fazer em dupla" },
  atributoComida: ATRIBUTO_COMIDA,
  diaDasCompras: 6, // sábado: sábado e domingo já mostram a semana seguinte
  metas: {
    cadencia: { pesoDias: 7, fitaEFotosDias: 21 }, // 7 é calendário, não dado
    perdaKgSemana: [0.3, 0.4],
    verbaCuidadoMes: 150,
    sonoRampa: { inicio: "00:40", alvo: "23:10", passoMin: 10, diasPraAvancar: 4, leituraMin: 20 },
    vozHz: [150, 205],
    nivelAgoraNaoDias: 5, // não é 7 (o dela): o teste do motor acusa um 7 escrito à mão
  },
  medir: {
    // "direito" só aqui, pra o teste do motor acusar um lado escrito à mão na tela.
    fotos: { instrucao: "i-registrar-fotos", figura: FIGURA, lado: "direito" },
    fita: { instrucao: "i-registrar-fita", figura: FIGURA },
    faixas: { massa: [32, 240], "volta-cintura": [45, 155], "volta-quadril": [65, 175], "volta-ombro": [74, 167] },
    minutos: { pesagem: 3, completo: 18 },
  },
  // A posição da vez (E6, Task 11c): começa 08:20 e troca a cada 40 min (horário do exemplo, não o dela).
  posicoes: { ordem: POSICOES.map(([id]) => id), inicioMin: 8 * 60 + 20, intervaloMin: 40 },
  // A rampa do sono (E6, Task 14c) conta as noites marcadas neste item (da véspera, no período da noite livre).
  sono: { itemLuz: "apagar-luz" },
  // Os lembretes (E6, Task 22): horários do exemplo, não os dela. A pausa começa na mesma hora das posições.
  lembretes: {
    padrao: {
      geral: true,
      porTipo: {
        manha: { ligado: true, hora: "06:40" },
        pausa: { ligado: true, intervaloMin: 40 },
        treino: { ligado: true, hora: "17:00" },
        pc: { ligado: true },
        ler: { ligado: true },
        medir: { ligado: true, hora: "06:10" },
        beber: { ligado: true, intervaloMin: 100 },
        lanchar: { ligado: true, hora: "16:30" },
      },
    },
    itens: { manha: "alongar-cedo", pausa: "pausa", pc: "tela-desligada", ler: "ler-pagina", beber: "copo-cheio", lanchar: "petisco-antes" },
    pausa: { inicio: "08:20", fim: "15:00", fimPorDia: { 5: "12:00" } },
    horaPorDia: { treino: { 5: "15:30" }, lanchar: { 5: "15:00" } },
  },
  // O guia do "Não perturbe" de /ajustes (E6, Task 24): o do exemplo, não o dela.
  instrucoesDeTela: { naoPerturbe: "guia-quieto" },
  progresso: {
    destaque: { medida: "volta-cintura", rotulo: "Volta 1" },
    razao: { num: "volta-cintura", den: "volta-quadril", rotulo: "V1 ÷ V2" },
    resumo: [{ rotulo: "Volta 2", medidas: ["volta-quadril"] }, { rotulo: "Volta 2 / 3", medidas: ["volta-quadril", "volta-ombro"] }],
  },
};
