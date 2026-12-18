// Vocabulário do perfil: as palavras que o motor usa como tipo, com os valores dela.
// Sem nenhum import (o motor deriva os tipos daqui por @perfil).

export const ACADEMIAS = ["jardins", "siqueira"] as const;
export const NOMES_ACADEMIA = { jardins: "Jardins", siqueira: "Siqueira" };
export const ACADEMIA_PADRAO = "jardins";

// "gluteo" = glúteo máximo (projeção); "gluteo-medio" = abdução (largura)
export const GRUPOS = ["gluteo", "gluteo-medio", "coxa", "adutor", "posterior", "costas", "peito", "ombro-post", "core", "mobilidade"] as const;

export const MEDIDAS = ["peso", "pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"] as const;
export const UNIDADE_MEDIDA = {
  peso: "kg",
  pescoco: "cm",
  ombro: "cm",
  busto: "cm",
  sobBusto: "cm",
  cinturaFina: "cm",
  cinturaUmbigo: "cm",
  quadril: "cm",
  coxaE: "cm",
  coxaD: "cm",
  bracoE: "cm",
  bracoD: "cm",
} as const;
export const MEDIDA_PESO_CORPORAL = "peso";

export const FASE_INICIAL = "fundacao";
/** A fase cujo fechamento dispara "Você chegou lá". */
export const FASE_DA_GRANDE = "preparacao";

export const PERIODOS = ["antes-trabalho", "no-trabalho", "depois-trabalho", "antes-dormir"] as const;
export const ROTULOS_PERIODO = {
  util: {
    "antes-trabalho": "Antes do trabalho",
    "no-trabalho": "No trabalho",
    "depois-trabalho": "Depois do trabalho",
    "antes-dormir": "Antes de dormir",
  },
  fimDeSemana: {
    "antes-trabalho": "Manhã",
    "no-trabalho": "Meio do dia",
    "depois-trabalho": "Tarde",
    "antes-dormir": "Antes de dormir",
  },
};
/** O período que some na noite livre (sexta, regra de calendário do motor). */
export const PERIODO_NOITE_LIVRE = "antes-dormir";

/** O atributo que marca produto de comida na Lista (o resto é cuidado e conta na verba). */
export const ATRIBUTO_COMIDA = "comida";
