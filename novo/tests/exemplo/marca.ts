import type { Marca } from "@/catalogo/perfil";

// A marca do perfil de exemplo: cores próprias, nenhuma igual às do perfil de verdade.
const acao = "#1D4E89";
const concluido = "#2E6B3F";
const musgo = "#5A6B2A";

export const MARCA = {
  nome: "App de exemplo",
  titulo: "Exemplo",
  descricao: "Perfil de exemplo dos testes do motor",
  cores: {
    creme: "#F3F1EA",
    card: "#FCFCF9",
    acao,
    concluido,
    concluidoFundo: "#DDEBE0",
    texto: "#1B1B1F",
    textoSecundario: "#5F6470",
    trilho: "#DCDDD6",
    divisoria: "#ECEDE7",
  },
  coresAtributo: {
    vinho: "#6B1E35",
    musgo,
    ardosia: "#3D4B5C",
  },
  festa: { cores: [acao, concluido, musgo], onda: musgo },
  fontes: {
    titulo: ["serif"],
    corpo: ["sans-serif"],
  },
  classes: { rotulo: "text-atributo-vinho" },
} as const satisfies Marca;
