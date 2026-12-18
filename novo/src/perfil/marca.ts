import type { Marca } from "../catalogo/perfil";

// A marca do perfil: sem import de valor (tailwind.config.ts, vite.config.ts e o gerador de ícones
// leem este arquivo direto, sem o alias). A classe fica escrita por inteiro pra o Tailwind achá-la
// ao varrer novo/src. Rosa nunca.
const acao = "#B3122A";
const concluido = "#1F4D3A";
const cobre = "#8B4A2B";

export const MARCA = {
  // Nome de prévia enquanto convive com o antigo; a E7 (troca) volta pra "Treino".
  nome: "Treino prévia",
  titulo: "Treino",
  descricao: "App pessoal de treino e rotina",
  cores: {
    creme: "#F6F0E8", // fundo
    card: "#FFFFFF",
    acao, // única cor de ação
    concluido, // concluído e "pra render mais"
    concluidoFundo: "#E4EFE8", // fundo da linha de série feita (sessão de treino)
    texto: "#1F1612",
    textoSecundario: "#7A655B",
    trilho: "#E6DACD", // fundo de barra de progresso
    divisoria: "#F2EBE3", // linha entre itens de um card
  },
  coresAtributo: {
    tijolo: "#9C2B1E",
    floresta: concluido,
    petroleo: "#0F4C5C",
    berinjela: "#3F1D4E",
    cobre,
    oliva: "#556B2F",
    marinho: "#14213D",
  },
  // Vermelho de ação, verde-floresta e cobre. A onda (sempre translúcida) é cobre: vermelho
  // translúcido sobre o creme vira rosa.
  festa: { cores: [acao, concluido, cobre], onda: cobre },
  fontes: {
    titulo: ["Georgia", '"Times New Roman"', "serif"],
    corpo: ["system-ui", "-apple-system", '"Segoe UI"', "Roboto", "sans-serif"],
  },
  classes: { rotulo: "text-atributo-tijolo" },
} as const satisfies Marca;
