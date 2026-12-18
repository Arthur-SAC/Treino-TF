import { PERFIL, type Cor } from "@perfil";
import { DIMENSOES_UI } from "./dimensoes";

// Paleta e fontes vêm da marca do perfil; as medidas da interface são do motor (spec §5.1).
export const TEMA = {
  cores: PERFIL.marca.cores,
  fontes: PERFIL.marca.fontes,
  ...DIMENSOES_UI,
} as const;

export const COR_ATRIBUTO: Readonly<Record<Cor, string>> = PERFIL.marca.coresAtributo;
