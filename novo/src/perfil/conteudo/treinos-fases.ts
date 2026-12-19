import type { PrescricaoExercicio, Treino } from "@/catalogo/tipos";

// Os treinos da Construção em diante (E6, Task 4). A semana continua a da Fundação: baixo na seg, qua e sex; cima na
// ter e qui. O que muda da Fundação:
// - peso livre vira o preferido (OBJETIVO §8 item 3): hip thrust com barra, búlgaro, goblet, stiff, supino inclinado
//   com halteres e remada com halter; máquina ou polia ficam de alternativa;
// - o braço entra leve e pra força (roscas e tríceps, poucas séries, repetições de força, sem parciais);
// - o glúteo passa da faixa da Fundação pra da Construção: abdutora nos dias de cima também e extensão de quadril
//   com viés de glúteo na quinta.
// Um desenho só, com as séries por fase (SERIES): a Preparação repete a Construção (OBJETIVO §5: "o treino continua o
// da Construção"); Adaptação, Forma e Manutenção são a melhor estimativa de hoje, com menos volume e a mesma carga
// pesada (as fases têm revisarAoChegar). Todo treino de baixo tem id `inferior-*` (o critério inferior-n2 conta por
// esse prefixo). As faixas por grupo estão em objetivo/metas.ts (SERIES_SEMANA_POR_FASE) e o teste confere.

type Chave =
  | "htA" | "bulgaroA" | "legPressA" | "abdA" | "flexoraA"
  | "htB" | "stiffB" | "coiceB" | "abdB" | "adutB"
  | "htC" | "gobletC" | "extensoraC" | "abdC" | "adutC"
  | "remadaA" | "supinoA" | "lombarA" | "roscaA" | "tricepsA" | "abdSupA" | "facePullA"
  | "remadaB" | "supinoB" | "crucifixoB" | "roscaB" | "tricepsB" | "gluteoSupB" | "antirrotacaoB";
type Series = Record<Chave, number>;

export const FASES_COM_DESENHO = ["construcao", "preparacao", "adaptacao", "forma", "manutencao"] as const;
export type FaseComDesenho = (typeof FASES_COM_DESENHO)[number];

const CONSTRUCAO: Series = {
  htA: 4, bulgaroA: 3, legPressA: 4, abdA: 4, flexoraA: 4,
  htB: 4, stiffB: 3, adutB: 3, coiceB: 3, abdB: 5,
  htC: 4, gobletC: 4, extensoraC: 4, abdC: 4, adutC: 3,
  remadaA: 3, supinoA: 3, lombarA: 3, roscaA: 3, tricepsA: 3, abdSupA: 3, facePullA: 2,
  remadaB: 4, supinoB: 4, crucifixoB: 4, roscaB: 3, tricepsB: 3, gluteoSupB: 4, antirrotacaoB: 2,
};

export const SERIES: Record<FaseComDesenho, Series> = {
  construcao: CONSTRUCAO,
  preparacao: CONSTRUCAO,
  // Ano 1 da TH: segurar o músculo com carga pesada e ~2/3 do volume.
  adaptacao: {
    htA: 3, bulgaroA: 2, legPressA: 3, abdA: 4, flexoraA: 3,
    htB: 3, stiffB: 2, adutB: 2, coiceB: 2, abdB: 4,
    htC: 3, gobletC: 3, extensoraC: 3, abdC: 4, adutC: 2,
    remadaA: 3, supinoA: 2, lombarA: 2, roscaA: 2, tricepsA: 2, abdSupA: 0, facePullA: 2,
    remadaB: 3, supinoB: 3, crucifixoB: 2, roscaB: 2, tricepsB: 2, gluteoSupB: 3, antirrotacaoB: 2,
  },
  // Anos 1–3: glúteo em manutenção alta, costas e postura na faixa cheia.
  forma: {
    htA: 4, bulgaroA: 2, legPressA: 3, abdA: 4, flexoraA: 3,
    htB: 4, stiffB: 2, adutB: 2, coiceB: 3, abdB: 4,
    htC: 4, gobletC: 3, extensoraC: 3, abdC: 4, adutC: 2,
    remadaA: 3, supinoA: 3, lombarA: 3, roscaA: 2, tricepsA: 2, abdSupA: 3, facePullA: 2,
    remadaB: 3, supinoB: 3, crucifixoB: 3, roscaB: 2, tricepsB: 2, gluteoSupB: 3, antirrotacaoB: 2,
  },
  // Manter o construído com o menor volume que ainda segura (glúteo médio nunca abaixo de 12).
  manutencao: {
    htA: 3, bulgaroA: 2, legPressA: 2, abdA: 4, flexoraA: 3,
    htB: 3, stiffB: 2, adutB: 2, coiceB: 2, abdB: 4,
    htC: 3, gobletC: 2, extensoraC: 2, abdC: 4, adutC: 2,
    remadaA: 3, supinoA: 2, lombarA: 2, roscaA: 2, tricepsA: 2, abdSupA: 0, facePullA: 2,
    remadaB: 2, supinoB: 2, crucifixoB: 2, roscaB: 2, tricepsB: 2, gluteoSupB: 2, antirrotacaoB: 2,
  },
};

type Molde = Omit<PrescricaoExercicio, "series"> & { chave: Chave };
const m = (chave: Chave, exercicio: string, alternativas: string[], repsMin: number, repsMax: number, descansoS: number, extra: Partial<PrescricaoExercicio> = {}): Molde =>
  ({ chave, exercicio, alternativas, repsMin, repsMax, descansoS, ...extra });

// A ponte do lado direito abre todo treino de baixo, em toda fase (OBJETIVO §5), e não entra nas faixas.
const ponte = (): PrescricaoExercicio => ({
  exercicio: "ponte-unilateral", alternativas: ["ponte-unilateral-banco"], series: 2, repsMin: 10, repsMax: 12, descansoS: 45, ladoExtra: "direito",
});
const hipThrust = (chave: Chave, repsMin: number, repsMax: number) =>
  m(chave, "hip-thrust", ["hip-thrust-maquina", "ponte-barra-chao"], repsMin, repsMax, 120, { parciaisNaUltima: true });

interface Dia { letra: "a" | "b" | "c"; parte: "inferior" | "superior"; nome: string; diaSemana: number; moldes: Molde[] }

const DIAS: Dia[] = [
  {
    letra: "a", parte: "inferior", nome: "Inferior A", diaSemana: 1,
    moldes: [
      hipThrust("htA", 6, 10),
      m("bulgaroA", "agachamento-bulgaro", ["leg-press-horizontal"], 8, 12, 90),
      m("legPressA", "leg-press", ["agachamento-goblet"], 10, 12, 90, { parciaisNaUltima: true }),
      m("abdA", "abdutora", ["abducao-polia"], 12, 20, 45),
      m("flexoraA", "flexora-sentada", ["flexora-deitada"], 8, 12, 75, { parciaisNaUltima: true }), // sentada: mais ganho que a deitada (Maeo 2021)
    ],
  },
  {
    letra: "a", parte: "superior", nome: "Superior A", diaSemana: 2,
    moldes: [
      m("remadaA", "remada-unilateral-halter", ["remada-unilateral-polia", "remada-maquina"], 8, 12, 90),
      m("supinoA", "supino-inclinado-halteres", ["supino-inclinado-maquina"], 6, 10, 90),
      m("lombarA", "extensao-lombar-45", ["extensao-lombar-chao"], 10, 15, 60),
      m("roscaA", "rosca-martelo", ["rosca-polia"], 6, 10, 75),
      m("tricepsA", "triceps-corda", ["triceps-coice-halter"], 6, 10, 75),
      m("abdSupA", "abdutora", ["abducao-polia"], 12, 20, 45),
      m("facePullA", "face-pull", ["crucifixo-inverso-maquina"], 12, 20, 60),
    ],
  },
  {
    letra: "b", parte: "inferior", nome: "Inferior B", diaSemana: 3,
    moldes: [
      hipThrust("htB", 8, 12),
      m("stiffB", "stiff-halteres", ["stiff-barra", "flexora-sentada"], 8, 12, 120),
      m("coiceB", "coice-polia", ["coice-caneleira"], 10, 15, 45),
      m("abdB", "abdutora", ["abducao-polia"], 15, 20, 45),
      m("adutB", "adutora", ["aducao-polia"], 10, 15, 60),
    ],
  },
  {
    letra: "b", parte: "superior", nome: "Superior B", diaSemana: 4,
    moldes: [
      m("remadaB", "remada-halteres-banco", ["remada-maquina"], 8, 12, 90),
      m("supinoB", "supino-inclinado-halteres", ["supino-inclinado-maquina"], 8, 12, 90),
      m("crucifixoB", "crucifixo-polia-baixo", ["crucifixo-inclinado-halteres"], 10, 15, 60),
      m("roscaB", "rosca-alternada", ["rosca-polia"], 6, 10, 60),
      m("tricepsB", "triceps-testa-halteres", ["triceps-corda"], 6, 10, 60),
      m("gluteoSupB", "extensao-45-gluteo", ["pull-through-polia"], 10, 15, 60),
      // antirrotação: transverso e cintura sem oblíquo com carga (OBJETIVO §2); descanso do braço em 60 s pra caber no miolo
      m("antirrotacaoB", "pallof-polia", ["elevacao-quadril-prancha-lateral"], 10, 12, 60),
    ],
  },
  {
    letra: "c", parte: "inferior", nome: "Inferior C", diaSemana: 5,
    moldes: [
      hipThrust("htC", 6, 10),
      m("gobletC", "agachamento-goblet", ["leg-press"], 8, 12, 90),
      m("extensoraC", "cadeira-extensora", ["extensao-caneleira"], 12, 15, 45),
      m("abdC", "abdutora", ["abducao-polia"], 12, 20, 45),
      m("adutC", "adutora", ["aducao-polia"], 10, 15, 60),
    ],
  },
];

/** Id do treino de uma fase: `inferior-construcao-a`, `superior-forma-b`… */
export const idDoTreino = (parte: "inferior" | "superior", fase: FaseComDesenho, letra: string) => `${parte}-${fase}-${letra}`;

function treinosDa(fase: FaseComDesenho): Treino[] {
  const s = SERIES[fase];
  return DIAS.map((d) => ({
    id: idDoTreino(d.parte, fase, d.letra), nome: d.nome, diaSemana: d.diaSemana, fase,
    exercicios: [
      ...(d.parte === "inferior" ? [ponte()] : []),
      ...d.moldes.filter((x) => s[x.chave] > 0).map(({ chave, ...p }) => ({ ...p, alternativas: [...p.alternativas], series: s[chave] })),
    ],
  }));
}

export const TREINOS_FASES: Treino[] = FASES_COM_DESENHO.flatMap(treinosDa);
