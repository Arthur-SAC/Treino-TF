// Único lugar dos números-alvo do app. Nenhum outro arquivo define meta.
import type { IdMedida } from "@/catalogo/tipos";

export const PARTIDA = {
  data: "2026-12-16",
  medidas: {
    peso: 95.5, pescoco: 40, ombro: 125, busto: 105, sobBusto: 98,
    cinturaFina: 102, cinturaUmbigo: 109, quadril: 112,
    coxaE: 69, coxaD: 68, bracoE: 32, bracoD: 35,
  } satisfies Record<IdMedida, number>,
} as const;

export const METAS_FASE = {
  fundacao: { cinturaFinaMax: 88, pesoMax: 87, treinosMinSemana: 4, semanasSeguidas: 8 },
  construcao: { cinturaFinaMax: 86, quadrilMin: 115, razaoCinturaQuadrilMax: 0.77 },
} as const;

export const METAS_NIVEL = {
  cintura: [96, 90, 86, 82], // N2..N5
  superiorOmbroMax: [118, 115], // N2, N3
  inferior: {
    treinosMinSemana: 3,
    semanasSeguidas: 4,
    hipThrustFator: [0.5, 1], // barra
    hipThrustMaquinaFator: [0.5, 1], // estimativa a calibrar: ponto de partida igual ao da barra
    hipThrustReps: 8,
    quadrilMin: 114, // um passo antes da saída da Construção (115)
  },
  mobilidadeBorboletaMaxCm: 10,
  mobilidadePonteS: 60,
  sono: ["00:00", "23:30", "23:00"], // N2..N4
  desenho: { dias: 4, janelaDias: 28 },
} as const;

export const HABITO = { dias: 24, janelaDias: 28 } as const; // item de todo dia
export const HABITO_UTIL = { dias: 16, janelaDias: 28 } as const; // item só de dia útil

// Glúteo na Fundação, em duas contas: a abdução (abdutora, abdução na polia) é glúteo MÉDIO, largura do quadril;
// hip thrust e coice são glúteo MÁXIMO, projeção. A ponte de um lado só é preparo do lado direito e não conta.
// - Máximo 12–16: fase 1 é volume moderado e técnica (objetivo revisto em 2026-12, Fundação). As faixas do
//   OBJETIVO §8 item 3 (máximo 18–22, médio 15–21) são o alvo da Construção (E6), não desta fase.
// - Médio 9–12: OBJETIVO §2 "abdutora 3x/semana", evitando "volume simbólico de abdução": 3 séries em cada um
//   dos 3 dias de baixo.
// Honesto: a soma (hoje 13 + 9 = 22) passa dos 14–20 de glúteo do objetivo de 2026-12, que contava tudo junto.
export const SERIES_GLUTEO_MAXIMO_FUNDACAO = [12, 16] as const;
export const SERIES_GLUTEO_MEDIO_FUNDACAO = [9, 12] as const;
/** Glúteo inteiro (máximo + médio) por semana na Fundação: a soma das duas faixas acima. */
export const SERIES_GLUTEO_SEMANA = [
  SERIES_GLUTEO_MAXIMO_FUNDACAO[0] + SERIES_GLUTEO_MEDIO_FUNDACAO[0],
  SERIES_GLUTEO_MAXIMO_FUNDACAO[1] + SERIES_GLUTEO_MEDIO_FUNDACAO[1],
] as const;

// Faixas semanais da Fundação por grupo (o `grupo` do exercício), em séries. Valem pra preferida e pra qualquer
// alternativa. Fonte: docs/OBJETIVO.md §2 (peças do corpo) e §8 item 3 (faixas semanais).
export const SERIES_SEMANA_FUNDACAO = {
  gluteo: SERIES_GLUTEO_MAXIMO_FUNDACAO,
  "gluteo-medio": SERIES_GLUTEO_MEDIO_FUNDACAO,
  coxa: [14, 18], // quadríceps 14–18 (decisão C3, 2026-12-10: "mais coxa e bunda")
  adutor: [5, 8], // adutor ~6
  posterior: [5, 8], // §8 diz 6–8; o brief de 2026-12-17 abriu pra 5. Com flexora > stiff (stiff pesado enche a dobra do glúteo)
  costas: [9, 12], // costas 9–12, remadas e extensão lombar, sem puxada
} as const;
export const ABDUTORA_DIAS_MIN = 3; // OBJETIVO §2: "abdutora 3x/semana"
export const ABDUTORA_SERIES_DIA_MIN = 3; // OBJETIVO §2: nada de "volume simbólico de abdução"
export const MIOLO_FORCA_MAX_MIN = 60; // OBJETIVO §4: teto do miolo de força da sessão

export const PROTEINA_G = [150, 165] as const;
export const PERDA_KG_SEMANA = [0.5, 0.7] as const;
export const PISO_CINTURA_CM = [78, 84] as const;
export const CADENCIA = { pesoDias: 7, fitaEFotosDias: 28 } as const;

// Verba de cuidado e estilo por mês, em R$, as duas juntas (comida fica fora: nunca se corta comida pra caber).
// Ela confirmou 200 em 2026-12-18. O objetivo-2026-12.md falava em 100 (§4 estilo, §6 pele); vale o que ela confirmou.
export const VERBA_CUIDADO_MES = 200;
