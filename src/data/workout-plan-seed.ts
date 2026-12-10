import type { WorkoutTemplate } from "../lib/db";

// ═══════════════════════════════════════════════════════════════════════════
// CICLO 1 — ADAPTAÇÃO — Chun-Li macia (spec 2026-09-23), na Smartfit Jardins
// desde 2026-11-09. Mesma divisão da variação: Inferior A · Superior A ·
// Inferior B · Superior B · Inferior C, abdutora de máquina em 3 dias.
// Adaptação é a rampa até a variação: os mesmos exercícios e a mesma ordem da
// semana de 5 dias (spec 2026-12-10 §3.3), com UMA série a menos em todo
// exercício de 4 séries e sem o último item do miolo de cada dia. Nenhum grupo
// passa do volume da variação (tests/data/semana-cinco-dias.test.ts).
// Aquecimento, preparação e alongamento entram iguais: o hábito vem antes do
// volume.
// Todo item com máquina, polia, banco ou barra tem `substitutoId` pro
// "Ocupado"/"Não tem aqui" (tests/data/substitutos.test.ts).
// MÁQUINA PRIMEIRO (decisão dela, 2026-11-09): onde a máquina ou a polia rende
// igual, ela é o exercício e o peso livre é o plano B — ver cycles-seed.ts.
// `durationMin` = estimarDuracaoMin (session-duration.ts), nunca à mão; o miolo
// de força fica ≤ 60 min (estimarMioloMin).
// Os ids são os de sempre: o histórico de sessões dela aponta pra eles.
// ═══════════════════════════════════════════════════════════════════════════
export const WORKOUT_PLAN: WorkoutTemplate[] = [
  {
    id: "seg-gluteo-mobilidade",
    name: "◆Inferior A · Glúteo + coxa da frente",
    dayOfWeek: 1,
    durationMin: 51,
    cycle: "adaptacao",
    purpose: "Hoje é projeção do glúteo e a frente da coxa: o bumbum que passa da linha da coxa e a perna grossa da Chun-Li.",
    exercises: [
      { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "4min", restSec: 0, block: "aquecimento", notes: "Aquece leve" },
      { exerciseId: "aquecimento-inferior", sets: 1, repsTarget: "5min", restSec: 0, block: "aquecimento" },
      { exerciseId: "hip-thrust-maquina", sets: 3, repsTarget: "8-12", restSec: 90, block: "maquina", preparacao: true, substitutoId: "hip-thrust-barra", notes: "O maior construtor de projeção. Suba a carga quando as 12 saírem fácil" },
      { exerciseId: "leg-press-pes-medios", sets: 3, repsTarget: "10-12", restSec: 90, block: "maquina", substitutoId: "agachamento-goblet", notes: "Pés no MEIO da plataforma: é a frente da coxa" },
      { exerciseId: "abdutor-maquina", sets: 3, repsTarget: "15-20", restSec: 45, block: "maquina", substitutoId: "abducao-quadril-polia", notes: "Glúteo médio — a largura do quadril de frente" },
      { exerciseId: "agachamento-bulgaro", sets: 3, repsTarget: "10-12 cada", restSec: 75, block: "solo", substitutoId: "step-up-gluteo", notes: "Comece com 2 halteres de 6 kg. Passada longa, peso no calcanhar da frente, lado mais fraco primeiro." },
      { exerciseId: "alongamento-inferior", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" },
    ],
  },
  {
    id: "ter-cintura-costas",
    name: "Superior A · Peito de cima + costas + braço",
    dayOfWeek: 2,
    durationMin: 57,
    cycle: "adaptacao",
    purpose: "Hoje é o tronco da Chun-Li: peito cheio em cima, meio das costas firme e braço com força — sem alargar ombro.",
    exercises: [
      { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "4min", restSec: 0, block: "aquecimento" },
      { exerciseId: "aquecimento-superior", sets: 1, repsTarget: "5min", restSec: 0, block: "aquecimento" },
      { exerciseId: "supino-inclinado-maquina", sets: 3, repsTarget: "8-12", restSec: 75, block: "maquina", preparacao: true, substitutoId: "supino-inclinado-halteres", notes: "Peito de CIMA — é ele que enche o decote" },
      { exerciseId: "remada-baixa-maquina", sets: 3, repsTarget: "10-12", restSec: 75, block: "maquina", substitutoId: "remada-unilateral-halter", notes: "Pegada neutra, cotovelos rentes ao corpo: espessura no meio das costas, sem abrir" },
      { exerciseId: "crucifixo-polia", sets: 3, repsTarget: "12-15", restSec: 60, block: "solo", substitutoId: "cross-over-cabo", notes: "De baixo pra cima: é o peito de cima" },
      { exerciseId: "face-pull-polia", sets: 2, repsTarget: "15-20", restSec: 45, block: "solo", substitutoId: "face-pull", notes: "Postura: ombro pra trás = peito projetado" },
      { exerciseId: "rosca-polia", sets: 3, repsTarget: "10-12", restSec: 60, block: "solo", substitutoId: "rosca-martelo" },
      { exerciseId: "triceps-polia-corda", sets: 3, repsTarget: "10-12", restSec: 60, block: "solo", substitutoId: "triceps-testa-barra-w" },
      { exerciseId: "alongamento-superior", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" },
    ],
  },
  {
    id: "qua-mobilidade-danca",
    name: "◆Inferior B · Glúteo médio + coxa",
    dayOfWeek: 3,
    durationMin: 56,
    cycle: "adaptacao",
    purpose: "Hoje é a lateral do quadril e a coxa por dentro e pela frente: o que abre a silhueta vista de frente.",
    exercises: [
      { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "4min", restSec: 0, block: "aquecimento" },
      { exerciseId: "aquecimento-inferior", sets: 1, repsTarget: "5min", restSec: 0, block: "aquecimento" },
      { exerciseId: "hip-thrust-maquina-leve", sets: 2, repsTarget: "15", restSec: 30, block: "aquecimento", substitutoId: "ponte-gluteo-band", notes: "Leve, só pra acordar o glúteo antes do resto" },
      { exerciseId: "abdutor-maquina", sets: 3, repsTarget: "15-20", restSec: 45, block: "maquina", preparacao: true, substitutoId: "abdutor-band-em-pe", notes: "Tronco um pouco inclinado pra frente: puxa pra parte de cima do glúteo" },
      { exerciseId: "cadeira-extensora", sets: 3, repsTarget: "12-15", restSec: 60, block: "maquina", substitutoId: "step-up-gluteo" },
      { exerciseId: "adutora-maquina", sets: 3, repsTarget: "15", restSec: 45, block: "maquina", substitutoId: "agachamento-sumo" },
      { exerciseId: "flexora-sentada", sets: 3, repsTarget: "10-12", restSec: 60, block: "maquina", substitutoId: "flexora-em-pe", notes: "O posterior vem daqui, não do stiff — é o que deixa a dobra do glúteo nítida" },
      { exerciseId: "agachamento-goblet", sets: 3, repsTarget: "10-12", restSec: 75, block: "solo", notes: "Padrão de levantar: halter contra o peito, cotovelos pra baixo" },
      { exerciseId: "alongamento-inferior", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" },
    ],
  },
  {
    id: "qui-gluteo-coxa",
    name: "Superior B · Força de levantar",
    dayOfWeek: 4,
    durationMin: 64,
    cycle: "adaptacao",
    purpose: "Hoje é a força de carregar: pegada, braço e costas médias, com a lombar protegida.",
    exercises: [
      { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "4min", restSec: 0, block: "aquecimento" },
      { exerciseId: "aquecimento-superior", sets: 1, repsTarget: "5min", restSec: 0, block: "aquecimento" },
      { exerciseId: "supino-inclinado-maquina", sets: 3, repsTarget: "8-12", restSec: 75, block: "maquina", preparacao: true, substitutoId: "supino-inclinado-halteres" },
      { exerciseId: "voador-maquina", sets: 3, repsTarget: "12-15", restSec: 60, block: "maquina", substitutoId: "crucifixo-polia" },
      { exerciseId: "remada-polia-unilateral", sets: 3, repsTarget: "10-12 cada", restSec: 60, block: "solo", substitutoId: "remada-unilateral-halter" },
      { exerciseId: "face-pull-polia", sets: 2, repsTarget: "15-20", restSec: 45, block: "solo", substitutoId: "face-pull" },
      { exerciseId: "rosca-polia", sets: 3, repsTarget: "10-12", restSec: 60, block: "solo", substitutoId: "rosca-barra-w" },
      { exerciseId: "triceps-polia-corda", sets: 3, repsTarget: "10-12", restSec: 60, block: "solo", substitutoId: "triceps-testa-barra-w" },
      { exerciseId: "carregamento-frontal", sets: 3, repsTarget: "20m", restSec: 60, block: "solo", notes: "Peso contra o PEITO, tronco ereto — o movimento de erguer alguém" },
      { exerciseId: "alongamento-superior", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" },
    ],
  },
  {
    id: "sex-peitoral-postura",
    name: "◆Inferior C · Glúteo máximo + posterior",
    dayOfWeek: 5,
    durationMin: 65,
    cycle: "adaptacao",
    purpose: "Hoje é o glúteo que passa da linha da coxa e a dobra de baixo nítida: projeção, com o posterior na medida.",
    exercises: [
      { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "4min", restSec: 0, block: "aquecimento" },
      { exerciseId: "aquecimento-inferior", sets: 1, repsTarget: "5min", restSec: 0, block: "aquecimento" },
      { exerciseId: "hip-thrust-maquina", sets: 3, repsTarget: "8-12", restSec: 90, block: "maquina", preparacao: true, substitutoId: "hip-thrust-barra", notes: "Carga média, reps altas, pausa de 1 s no topo" },
      { exerciseId: "flexora-sentada", sets: 3, repsTarget: "10-12", restSec: 60, block: "maquina", substitutoId: "flexora-em-pe", notes: "O posterior vem daqui, não do stiff — é o que deixa a dobra do glúteo nítida" },
      { exerciseId: "abdutor-maquina", sets: 3, repsTarget: "15-20", restSec: 45, block: "maquina", substitutoId: "abducao-quadril-polia" },
      { exerciseId: "cadeira-extensora", sets: 3, repsTarget: "12-15", restSec: 60, block: "maquina", substitutoId: "agachamento-goblet" },
      { exerciseId: "adutora-maquina", sets: 3, repsTarget: "15", restSec: 45, block: "maquina", substitutoId: "agachamento-sumo" },
      { exerciseId: "pull-through-polia", sets: 3, repsTarget: "12-15", restSec: 60, block: "solo", substitutoId: "kettlebell-swing", notes: "Quadril pra trás, braços soltos; quem puxa o cabo é o glúteo, não as costas" },
      { exerciseId: "extensao-45-gluteo", sets: 3, repsTarget: "12-15", restSec: 45, block: "solo", substitutoId: "ponte-gluteo-bola", notes: "Costas arredondadas de leve e pés virados pra fora: o glúteo faz a subida, não a lombar" },
      { exerciseId: "alongamento-inferior", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" },
    ],
  },
];
