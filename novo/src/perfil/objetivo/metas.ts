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
  sono: ["00:00", "23:30", "23:00"], // a rampa do sono: início, meio e alvo (SONO_RAMPA)
  // N2..N4 do sono (Task 14, G35): noites de luz apagada na hora da rampa, só nas vésperas de dia útil (5 por semana).
  // 4 de 5 por semana, por 4, 8 e 12 semanas: o hábito segura cada vez mais tempo.
  sonoNoites: [{ dias: 16, janelaDias: 28 }, { dias: 32, janelaDias: 56 }, { dias: 48, janelaDias: 84 }],
  desenho: { dias: 4, janelaDias: 28 },
  pele: { noitesSemana: 7 }, // N3: toda noite, depois da subida de 2–3 noites do começo (instrução da Task 7)
  peito: { semanas: 8 }, // N2: peito de cima no treino por 8 semanas
  voz: { vezesSemana: 3, semanas: 4 }, // N2: frequência do treino de voz
} as const;

/** Expediente: a primeira pausa e o intervalo entre elas. A posição da vez e o lembrete da pausa andam juntos (Task 11). */
export const PAUSA_TRABALHO = { inicio: "07:45", intervaloMin: 45 } as const;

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
  // peito ~6, só inclinado/crucifixo: o ganho de iniciante é maior nos primeiros meses e 6 séries não pesam na barriga
  // nem no tempo (decisão dela, 2026-12-19, delegada pelo objetivo; cheio, 10–14, a partir da Construção)
  peito: [4, 8],
} as const;
// Faixas semanais da Construção por grupo, em séries (OBJETIVO §8 item 3). Glúteo máximo com viés de projeção e
// glúteo médio com máquina 3x ou mais; posterior com flexora > stiff + good morning; peito só inclinado/crucifixo;
// costas com remadas, sem puxada. Bíceps ~6 e tríceps ~6 (§8, contados separados, decisão dela de 2026-12-17: leve e
// só pra força, sem inchar) viraram dois grupos próprios (Task 4).
export const SERIES_SEMANA_CONSTRUCAO = {
  gluteo: [18, 22],
  "gluteo-medio": [15, 21],
  coxa: [14, 18], // quadríceps (decisão C3, 2026-12-10)
  adutor: [5, 8], // ~6, a mesma faixa da Fundação
  posterior: [6, 8],
  peito: [10, 14], // decisão C3, 2026-12-10
  costas: [9, 12],
  biceps: [5, 7], // ~6
  triceps: [5, 7], // ~6
} as const;
// Preparação: o treino continua o da Construção (OBJETIVO §5: "manter o ganho"), com as mesmas faixas.
export const SERIES_SEMANA_PREPARACAO = SERIES_SEMANA_CONSTRUCAO;
// Depois da TH: MELHOR ESTIMATIVA escrita antes do hormônio (as fases têm revisarAoChegar). Base: com a TH se perde
// ~5% do músculo no 1º ano (pesquisa §5) e, em adultos jovens, ~1/3 do volume com a mesma carga segurou a
// hipertrofia (Bickel 2011). Aqui fica em ~2/3 da Construção, pra ter folga. A manutenção nunca deixa glúteo médio
// abaixo de 12 (OBJETIVO §8). Braço fica leve, só pra força.
// - Adaptação (ano 1): segurar o músculo, pesado e com menos volume.
export const SERIES_SEMANA_ADAPTACAO = {
  gluteo: [12, 16], "gluteo-medio": [12, 15], coxa: [10, 12], adutor: [3, 6], posterior: [4, 6],
  peito: [6, 9], costas: [6, 9], biceps: [3, 4], triceps: [3, 4],
} as const;
// - Forma (anos 1–3): glúteo em manutenção alta, cintura e postura (costas na faixa cheia).
export const SERIES_SEMANA_FORMA = {
  gluteo: [15, 18], "gluteo-medio": [12, 18], coxa: [10, 12], adutor: [3, 6], posterior: [4, 6],
  peito: [6, 10], costas: [9, 12], biceps: [3, 4], triceps: [3, 4],
} as const;
// - Manutenção: manter o construído com o menor volume que ainda segura.
export const SERIES_SEMANA_MANUTENCAO = {
  gluteo: [12, 15], "gluteo-medio": [12, 15], coxa: [8, 12], adutor: [3, 6], posterior: [4, 6],
  peito: [6, 9], costas: [6, 9], biceps: [3, 4], triceps: [3, 4],
} as const;
/** As faixas semanais de cada fase com treino, por id de fase. */
export const SERIES_SEMANA_POR_FASE = {
  fundacao: SERIES_SEMANA_FUNDACAO,
  construcao: SERIES_SEMANA_CONSTRUCAO,
  preparacao: SERIES_SEMANA_PREPARACAO,
  adaptacao: SERIES_SEMANA_ADAPTACAO,
  forma: SERIES_SEMANA_FORMA,
  manutencao: SERIES_SEMANA_MANUTENCAO,
} as const;
/** Braço (bíceps, tríceps): repetições de força, sem inchar. Nenhuma prescrição de braço passa destes limites. */
export const BRACO_REPS = [6, 10] as const;
export const BRACO_SERIES_MAX_TREINO = 3;
export const ABDUTORA_DIAS_MIN = 3; // OBJETIVO §2: "abdutora 3x/semana"
export const ABDUTORA_SERIES_DIA_MIN = 3; // OBJETIVO §2: nada de "volume simbólico de abdução"
export const MIOLO_FORCA_MAX_MIN = 60; // OBJETIVO §4: teto do miolo de força da sessão

export const PROTEINA_G = [150, 165] as const;
// kcal por dia na Fundação. Teto 2.200 decidido por ela em 2026-12-18: o acerto é em carboidrato e gordura, nunca em
// proteína nem no volume do prato; perda lenta se ajusta com mais caminhada, nunca cortando comida.
export const KCAL_DIA = [2000, 2200] as const;
// Construção e Preparação (OBJETIVO §5: "perto da manutenção; perda lenta"). Melhor estimativa de hoje: se ~2.100 kcal
// tiram 0,5–0,7 kg por semana, a manutenção dela fica na casa de 2.550–2.850; a Construção fica uns 200–300 abaixo.
// Ao chegar, refazer a conta com os números dela: manutenção estimada = média de kcal das últimas 4 semanas da
// Fundação + (kg perdidos por semana × 7.700 ÷ 7); a Construção fica ~200–300 abaixo disso.
export const KCAL_DIA_CONSTRUCAO = [2400, 2600] as const;
// Depois da TH (Adaptação, Forma, Manutenção): melhor estimativa escrita antes do hormônio (as fases têm
// revisarAoChegar). Com a TH o músculo e o gasto caem um pouco; o ponto de partida é a faixa da Fundação.
export const KCAL_DIA_DEPOIS_DA_TH = KCAL_DIA;
/** A faixa de kcal de cada fase com cardápio, por id de fase. */
export const KCAL_DIA_POR_FASE = {
  fundacao: KCAL_DIA,
  construcao: KCAL_DIA_CONSTRUCAO,
  preparacao: KCAL_DIA_CONSTRUCAO,
  adaptacao: KCAL_DIA_DEPOIS_DA_TH,
  forma: KCAL_DIA_DEPOIS_DA_TH,
  manutencao: KCAL_DIA_DEPOIS_DA_TH,
} as const;
// Água por dia (decisão dela, 2026-12-18: fica, 3 litros, item do dia) e a garrafa a mais no dia de treino (clima quente:
// suor de academia sem ar-condicionado forte). Em ml.
export const AGUA_ML_DIA = 3000;
export const AGUA_ML_TREINO_A_MAIS = 500;
// Creatina monoidratada por dia (OBJETIVO §5 e §9: núcleo), em gramas.
export const CREATINA_G = 3;
// Vitamina D3 (OBJETIVO §9: núcleo): uma cápsula por semana, sem exame (decisão dela, reconfirmada em 2026-09-23), em UI.
// O limite seguro sem acompanhamento é de 4.000 UI por dia (IOM, 2011): a dose semanal dá ~1.430 por dia.
export const VITAMINA_D_UI_SEMANA = 10000;
export const VITAMINA_D_LIMITE_UI_DIA = 4000;
export const PASSOS_DIA = 7000;
// Caminhada inclinada depois da força, quando der (OBJETIVO §5: "10–20 min"); é onde se ajusta perda lenta, nunca no prato.
export const CAMINHADA_INCLINADA_MIN = [10, 20] as const;
// Teste do joelho na parede (tornozelo): referência comum em adultos, não meta dela. Abaixo disso o tornozelo costuma
// limitar o agachamento fundo (Human Kinetics; normas de 2026, McBride et al., PubMed 41723909).
export const JOELHO_PAREDE_REF_CM = 10;
// Rampa do sono: começa no início e adianta 15 min a cada semana com 4 noites de luz apagada (das 5 vésperas de dia
// útil) até o alvo, em 4 semanas boas; leitura de 30 min antes. 4 de 5, e não 5 de 5 (Task 14): com 5, uma noite ruim
// travava a semana inteira, e o plano precisa caber na energia dela.
export const SONO_RAMPA = { inicio: METAS_NIVEL.sono[0], alvo: METAS_NIVEL.sono[2], passoMin: 15, diasPraAvancar: 4, leituraMin: 30 } as const;
// Teto do app à noite (OBJETIVO §9: a noite com a noiva é intocável), em minutos, somando os itens de antes de dormir
// (conteudo/noite.ts). Leitura no papel não conta (decisão 21 da conferência de 2026-12-21).
export const NOITE_APP_MAX_MIN = 30;
export const VOZ_HZ = [165, 220] as const; // faixa de tom do medidor
// Voz (decisão dela, 2026-12-21: já na Fundação): minutos por dia de treino, no carro parado, logo depois do lanche antes
// do treino. 5 nos dias só de aquecer e cantarolar; 10 nos dias com a leitura.
export const VOZ_MIN_DIA = [5, 10] as const;
// Flexibilidade (decisão dela, 2026-12-21: mínimo agora, metas depois). Na Fundação fica o mínimo (~4 min de quadril por
// sessão, item mobilidade-quadril). Da Construção em diante, minutos por dia e prazos de referência, em meses contados do
// início da Construção (estimativa de confiança média-baixa: varia muito de corpo pra corpo e com a constância).
export const FLEX_CONSTRUCAO_MIN_DIA = [10, 12] as const;
export const FLEX_PRAZOS_MESES = { maosNosPes: 3, borboletaChao: 6, espacateEPonte: 12 } as const;
// Cabelo (objetivo-2026-12 §4, N2 e N3): prazo estimado, em meses a partir de 2026-12, do cacho na altura da orelha
// ao rabinho e ao rabo alto cheio. Estimativa de confiança média-baixa (~1–1,5 por mês de crescimento, cacho encolhe).
export const CABELO_PRAZO_MESES = { rabinho: [10, 14], raboAlto: [18, 24] } as const;
export const PERDA_KG_SEMANA = [0.5, 0.7] as const;
export const PISO_CINTURA_CM = [78, 84] as const;
export const CADENCIA = { pesoDias: 7, fitaEFotosDias: 28 } as const;

// Verbas por mês, em R$ (comida fica fora: nunca se corta comida pra caber).
// - Cuidado (pele, cabelo, pelos), pelo nível da Pele: 200 no N1 (confirmada por ela em 2026-12-18) e 250 do N2 em diante
//   (decisão dela, 2026-12-21: no N2 entram o gel da noite e o sérum das dobras, e a reposição vai a ~R$ 244/mês).
// - Estilo (roupa e perfume): verba própria de 200, separada (decisão dela, 2026-12-21; antes as duas eram juntas e
//   a reposição de cuidado sozinha já chegava aos 200).
export const VERBA_CUIDADO_POR_NIVEL_PELE = [200, 250] as const; // N1, N2 em diante
export const VERBA_CUIDADO_MES = VERBA_CUIDADO_POR_NIVEL_PELE[0];
export const VERBA_ESTILO_MES = 200;
// Reserva de emergência (decisão dela, 2026-12-21): meses do custo essencial (comida, transporte, contas). Vem antes de
// laser e cirurgias. O valor do custo é dela e não entra no repo: o guia ensina a calcular.
export const RESERVA_EMERGENCIA_MESES = 3;
// Subir de nível (decisão dela, 2026-12-21): o app avisa e ela aceita; "Agora não" espera uma semana e pergunta de novo.
export const NIVEL_AGORA_NAO_DIAS = 7;
