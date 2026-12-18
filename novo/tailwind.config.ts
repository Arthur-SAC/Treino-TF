import type { Config } from "tailwindcss";
import { MARCA } from "./src/perfil/marca";
import { DIMENSOES_UI } from "./src/ui/dimensoes";

// O Tailwind carrega este arquivo sem o alias: lê a marca e as medidas direto (nada de ./src/ui/tema).
export default {
  content: ["novo/index.html", "novo/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        creme: MARCA.cores.creme,
        card: MARCA.cores.card,
        acao: MARCA.cores.acao,
        concluido: { DEFAULT: MARCA.cores.concluido, fundo: MARCA.cores.concluidoFundo },
        texto: { DEFAULT: MARCA.cores.texto, secundario: MARCA.cores.textoSecundario },
        trilho: MARCA.cores.trilho,
        divisoria: MARCA.cores.divisoria,
        atributo: MARCA.coresAtributo,
      },
      fontFamily: {
        titulo: [...MARCA.fontes.titulo],
        corpo: [...MARCA.fontes.corpo],
      },
      minHeight: { toque: `${DIMENSOES_UI.toqueMinPx}px` },
      minWidth: { toque: `${DIMENSOES_UI.toqueMinPx}px` },
    },
  },
  plugins: [],
} satisfies Config;
