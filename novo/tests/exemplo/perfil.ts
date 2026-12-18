import type { Perfil } from "@/catalogo/perfil";
import { CONTEUDO, FIGURA } from "./conteudo";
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

// "Calendário, não dado": a data de partida só ancora os testes de tela na mesma semana.
const PARTIDA_DATA = "2026-12-16";

export const PERFIL: Perfil = {
  catalogo: CONTEUDO,
  partida: { data: PARTIDA_DATA, medidas: { massa: 77, "volta-cintura": 93, "volta-quadril": 100, "volta-ombro": 110 } },
  expoe: (t) => /\bsegredo\b/i.test(t),
  contrariaObjetivo: (e) => ([e.id, e.nome].some((t) => normalizar(t).includes("proibido")) ? ["proibido no exemplo"] : []),
  academias: { ids: ACADEMIAS, nomes: NOMES_ACADEMIA, padrao: ACADEMIA_PADRAO },
  grupos: GRUPOS,
  medidas: { ids: MEDIDAS, unidade: UNIDADE_MEDIDA, pesoCorporal: MEDIDA_PESO_CORPORAL },
  faseInicial: FASE_INICIAL,
  faseDaGrande: FASE_DA_GRANDE,
  periodos: { ids: PERIODOS, rotulos: ROTULOS_PERIODO, noiteLivre: PERIODO_NOITE_LIVRE },
  marca: MARCA,
  icones: Object.fromEntries(CONTEUDO.atributos.map((a) => [`atributo:${a.id}`, '<circle cx="12" cy="12" r="8"/>'])),
  textos: { chegouLa: "Etapa final cumprida", verba: "Cuidado e jogo" },
  atributoComida: ATRIBUTO_COMIDA,
  metas: { cadencia: { pesoDias: 7, fitaEFotosDias: 21 }, perdaKgSemana: [0.3, 0.4], verbaCuidadoMes: 150 }, // 7 é calendário, não dado
  medir: {
    // "direito" só aqui, pra o teste do motor acusar um lado escrito à mão na tela.
    fotos: { instrucao: "i-registrar-fotos", figura: FIGURA, lado: "direito" },
    fita: { instrucao: "i-registrar-fita", figura: FIGURA },
    faixas: { massa: [32, 240], "volta-cintura": [45, 155], "volta-quadril": [65, 175], "volta-ombro": [74, 167] },
    minutos: { pesagem: 3, completo: 18 },
  },
  progresso: {
    destaque: { medida: "volta-cintura", rotulo: "Volta 1" },
    razao: { num: "volta-cintura", den: "volta-quadril", rotulo: "V1 ÷ V2" },
    resumo: [{ rotulo: "Volta 2", medidas: ["volta-quadril"] }, { rotulo: "Volta 2 / 3", medidas: ["volta-quadril", "volta-ombro"] }],
  },
};
