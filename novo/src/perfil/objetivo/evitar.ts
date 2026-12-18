// O que o objetivo manda evitar no treino. Vale pra TODO exercício do catálogo, preferido ou alternativa:
// o validador recusa nome ou id que case com qualquer padrão daqui, então o catálogo não consegue contrariar o objetivo.
// Fonte: docs/OBJETIVO.md §2 (coluna "O que evitar") e decisões dela registradas ao lado de cada linha.

export interface Evitar {
  padrao: RegExp; // testado contra o nome e o id já normalizados (minúsculas, sem acento, hífen vira espaço)
  porque: string;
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
  // Braço: proibido na Fundação pelo objetivo revisto em 2026-12 ("fica de fora: braço"). O OBJETIVO.md §2/§8 ainda
  // prevê roscas e tríceps leves na Construção; se ela decidir assim, a E6 torna esta regra dependente da fase.
  // "Leg curl" é a flexora (posterior da coxa), não braço: o (?<!leg ) deixa passar.
  {
    padrao: /\brosca\b|\bbiceps\b|\btriceps\b|(?<!leg )\bcurl\b|\bfrances\b|mergulho|paralelas?\b|\bdips?\b/,
    porque: "braço fica de fora na Fundação (objetivo revisto em 2026-12: \"fica de fora: braço\")",
  },
  {
    padrao: /\bobliquos?\b|russian twist|flexao lateral/,
    porque: "oblíquo com carga engrossa a cintura (OBJETIVO §2 cintura); a régua recusa qualquer oblíquo pelo nome, com ou sem carga",
  },
];

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_]/g, " ");

/** Os motivos pelos quais um exercício contraria o objetivo (vazio = pode). */
export function contrariaObjetivo(e: { id: string; nome: string }): string[] {
  const textos = [normalizar(e.id), normalizar(e.nome)];
  return EVITAR_NO_TREINO.filter((x) => textos.some((t) => x.padrao.test(t))).map((x) => x.porque);
}
