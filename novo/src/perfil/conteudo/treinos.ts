import type { PrescricaoExercicio, Treino } from "@/catalogo/tipos";
import { TREINOS_FASES } from "./treinos-fases";

// Fonte única de séries, repetições e descanso. A instrução do exercício não repete esses números.
// Alternativas: mesmo grupo, aparelho diferente da preferida; máquina ou polia primeiro, peso livre por último.
// Semana da Fundação: baixo na seg, qua e sex; cima na ter e qui (costas, peito de cima, ombro de trás e core; sem ombro de lado pesado e sem braço).
// As faixas semanais por grupo e o teto da sessão moram em objetivo/metas.ts; tests/perfil/objetivo-treino.test.ts confere.
// Costas só com remadas (dica de meio das costas e escápula) e extensão lombar: nenhuma puxada vertical (decisão dela, 2026-12-17).

// Funções, não constantes: cada treino ganha o seu objeto, sem referência compartilhada.
const ponte = (): PrescricaoExercicio => ({
  exercicio: "ponte-unilateral", alternativas: ["ponte-unilateral-banco"],
  series: 2, repsMin: 10, repsMax: 12, descansoS: 45, ladoExtra: "direito",
});
const hipThrust = (): Pick<PrescricaoExercicio, "exercicio" | "alternativas"> => ({ exercicio: "hip-thrust-maquina", alternativas: ["hip-thrust", "ponte-barra-chao"] });

export const TREINOS_FUNDACAO: Treino[] = [
  {
    id: "inferior-a", nome: "Inferior A", diaSemana: 1, fase: "fundacao",
    exercicios: [
      ponte(),
      { ...hipThrust(), series: 4, repsMin: 8, repsMax: 12, descansoS: 120, parciaisNaUltima: true },
      { exercicio: "leg-press", alternativas: ["leg-press-horizontal"], series: 3, repsMin: 10, repsMax: 12, descansoS: 120, parciaisNaUltima: true },
      { exercicio: "abdutora", alternativas: ["abducao-polia"], series: 3, repsMin: 15, repsMax: 20, descansoS: 60 },
      { exercicio: "adutora", alternativas: ["aducao-polia"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "flexora-sentada", alternativas: ["flexora-deitada"], series: 4, repsMin: 10, repsMax: 12, descansoS: 90 },
    ],
  },
  {
    id: "superior-a", nome: "Superior A", diaSemana: 2, fase: "fundacao",
    exercicios: [
      { exercicio: "remada-baixa", alternativas: ["remada-unilateral-polia", "remada-unilateral-halter"], series: 3, repsMin: 10, repsMax: 12, descansoS: 90 },
      { exercicio: "supino-inclinado-maquina", alternativas: ["supino-inclinado-halteres"], series: 3, repsMin: 8, repsMax: 12, descansoS: 90 },
      { exercicio: "extensao-lombar-45", alternativas: ["extensao-lombar-chao"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "face-pull", alternativas: ["crucifixo-inverso-maquina"], series: 2, repsMin: 15, repsMax: 20, descansoS: 60 },
      { exercicio: "pallof-polia", alternativas: ["elevacao-quadril-prancha-lateral"], series: 2, repsMin: 10, repsMax: 12, descansoS: 60 },
    ],
  },
  {
    id: "inferior-b", nome: "Inferior B", diaSemana: 3, fase: "fundacao",
    exercicios: [
      ponte(),
      { ...hipThrust(), series: 3, repsMin: 10, repsMax: 15, descansoS: 90 },
      { exercicio: "leg-press-horizontal", alternativas: ["leg-press", "agachamento-bulgaro"], series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true },
      { exercicio: "flexora-deitada", alternativas: ["flexora-sentada", "stiff-halteres"], series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true },
      { exercicio: "abdutora", alternativas: ["abducao-polia"], series: 3, repsMin: 15, repsMax: 20, descansoS: 60 },
      { exercicio: "coice-polia", alternativas: ["coice-caneleira"], series: 2, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "cadeira-extensora", alternativas: ["extensao-caneleira"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
    ],
  },
  {
    id: "superior-b", nome: "Superior B", diaSemana: 4, fase: "fundacao",
    exercicios: [
      { exercicio: "remada-maquina", alternativas: ["remada-baixa", "remada-unilateral-halter"], series: 3, repsMin: 8, repsMax: 12, descansoS: 90 },
      { exercicio: "crucifixo-polia-baixo", alternativas: ["crucifixo-inclinado-halteres"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "extensao-lombar-45", alternativas: ["extensao-lombar-chao"], series: 2, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "crucifixo-inverso-polia", alternativas: ["crucifixo-inverso-maquina"], series: 2, repsMin: 15, repsMax: 20, descansoS: 60 },
      { exercicio: "dead-bug", alternativas: ["perdigueiro"], series: 2, repsMin: 8, repsMax: 10, descansoS: 45 },
    ],
  },
  {
    id: "inferior-c", nome: "Inferior C", diaSemana: 5, fase: "fundacao",
    exercicios: [
      ponte(),
      { ...hipThrust(), series: 4, repsMin: 8, repsMax: 12, descansoS: 120, parciaisNaUltima: true },
      { exercicio: "leg-press", alternativas: ["leg-press-horizontal", "agachamento-goblet"], series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true },
      { exercicio: "cadeira-extensora", alternativas: ["extensao-caneleira"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
      { exercicio: "abdutora", alternativas: ["abducao-polia"], series: 3, repsMin: 15, repsMax: 20, descansoS: 60 },
      { exercicio: "adutora", alternativas: ["aducao-polia"], series: 3, repsMin: 12, repsMax: 15, descansoS: 60 },
    ],
  },
];

/** Todos os treinos: os 5 da Fundação (ids da E3, fixos) e os das outras fases (treinos-fases.ts). */
export const TREINOS: Treino[] = [...TREINOS_FUNDACAO, ...TREINOS_FASES];
