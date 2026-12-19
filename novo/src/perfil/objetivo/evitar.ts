// O que o objetivo manda evitar no treino. Vale pra TODO exercício do catálogo, preferido ou alternativa, na fase de
// cada treino que o usa (o que nenhum treino usa, em todas): o validador recusa nome ou id que case com um padrão
// daqui naquela fase, então o catálogo não consegue contrariar o objetivo.
// Fonte: docs/OBJETIVO.md §2 (coluna "O que evitar") e decisões dela registradas ao lado de cada linha.

import type { Id } from "@/catalogo/tipos";

export interface Evitar {
  padrao: RegExp; // testado contra o nome e o id já normalizados (minúsculas, sem acento, hífen vira espaço)
  porque: string;
  fases?: Id[]; // onde a regra vale; ausente = todas
}

export const EVITAR_NO_TREINO: Evitar[] = [
  {
    padrao: /\bpuxadas?\b|\bpuxador\b|\bpulley\b|pull ?down|barra fixa|graviton|pull ?ups?\b|chin ?ups?\b/,
    porque: "puxada vertical, qualquer pegada ou nome (pulley, barra fixa, graviton), alarga a dorsal (OBJETIVO §2 costas; decisão dela 2026-12-17)",
  },
  {
    // supino ou chest press só entram inclinados (peito de cima); plano, reto, declinado ou "na máquina" sem inclinação, não
    padrao: /^(?!.*inclinad).*(\bsupino\b|chest press)/,
    porque: "supino plano ou declinado deixa o peito quadrado; peito só de cima e do meio, inclinado (OBJETIVO §2 peito)",
  },
  { padrao: /desenvolvimento|\bmilitar\b|overhead|acima da cabeca|arnold/, porque: "carga acima da cabeça cresce o ombro (OBJETIVO §2 ombro)" },
  { padrao: /elevacao (lateral|frontal)|lateral raise|front raise/, porque: "elevação lateral ou frontal cresce o ombro (OBJETIVO §2 ombro)" },
  { padrao: /encolhimento|\bshrug/, porque: "encolhimento cresce o trapézio (OBJETIVO §2 ombro)" },
  { padrao: /remada alta|upright/, porque: "remada alta trabalha ombro e trapézio (OBJETIVO §2 ombro)" },
  // Braço (OBJETIVO §2: roscas, tríceps, pegada, carregamentos): nada na Fundação; a partir da Construção, leve e
  // pra força (decisão dela, 2026-12-17). "Leg curl" é a flexora (posterior da coxa), não braço: o (?<!leg ) deixa
  // passar. Pegada: o exercício de pegada (o nome começa por "pegada", hand grip, suspensão na barra), nunca a
  // palavra solta, que só descreve a pegada de outro exercício ("remada pegada neutra").
  {
    padrao:
      /\brosca\b|\bbiceps\b|\btriceps\b|(?<!leg )\bcurl\b|\bfrances\b|mergulho|paralelas?\b|\bdips?\b|^pegada\b|\bhand ?grip\b|suspensao na barra|dead ?hang|\bfarmer|fazendeiro|\bcarregamentos?\b|\bcarry\b/,
    porque: "braço (roscas, tríceps, pegada, carregamentos) fica de fora na Fundação; volta leve e pra força a partir da Construção (OBJETIVO §2)",
    fases: ["fundacao"],
  },
  {
    padrao: /\bobliquos?\b|russian twist|flexao lateral/,
    porque: "oblíquo com carga engrossa a cintura (OBJETIVO §2 cintura); a régua recusa qualquer oblíquo pelo nome, com ou sem carga",
  },
];

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_]/g, " ");

/** Os motivos pelos quais um exercício contraria o objetivo na fase dada (vazio = pode). */
export function contrariaObjetivo(e: { id: string; nome: string }, fase: Id): string[] {
  const textos = [normalizar(e.id), normalizar(e.nome)];
  return EVITAR_NO_TREINO.filter((x) => (!x.fases || x.fases.includes(fase)) && textos.some((t) => x.padrao.test(t))).map((x) => x.porque);
}
