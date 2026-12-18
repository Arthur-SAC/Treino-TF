// Vocabulário do perfil de exemplo: as palavras que o motor usa como tipo, com valores inventados.
// Sem nenhum import, como o vocabulário de um perfil de verdade.

export const ACADEMIAS = ["norte", "sul"] as const;
export const NOMES_ACADEMIA = { norte: "Norte", sul: "Sul" };
export const ACADEMIA_PADRAO = "norte";

export const GRUPOS = ["quadril-tras", "quadril-lado", "coxa-frente", "coxa-dentro", "coxa-tras", "tronco-tras", "tronco-frente", "ombro-tras"] as const;

export const MEDIDAS = ["massa", "volta-cintura", "volta-quadril", "volta-ombro"] as const;
export const UNIDADE_MEDIDA = { massa: "kg", "volta-cintura": "cm", "volta-quadril": "cm", "volta-ombro": "cm" } as const;
export const MEDIDA_PESO_CORPORAL = "massa";

export const FASE_INICIAL = "etapa-um";
export const FASE_DA_GRANDE = "etapa-tres";

export const PERIODOS = ["cedo", "meio", "tarde", "noite"] as const;
export const ROTULOS_PERIODO = {
  util: { cedo: "De manhã cedo", meio: "No meio do dia", tarde: "À tarde", noite: "À noite" },
  fimDeSemana: { cedo: "Manhã de folga", meio: "Almoço de folga", tarde: "Tarde de folga", noite: "Noite de folga" },
};
export const PERIODO_NOITE_LIVRE = "noite";
export const ATRIBUTO_COMIDA = "prato";
