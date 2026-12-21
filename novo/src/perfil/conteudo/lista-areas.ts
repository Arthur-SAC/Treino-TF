import type { Area, Mural } from "@/catalogo/tipos";

// Fatia `lista` (E6, Task 2; pre-flight G5): as áreas da Lista e os murais, que vieram sem mudança de conteudo/lista.ts.
// Moram fora do provisório pra não sumirem com ele na Task 25. As Tasks 10 e 12–17 editaram este arquivo.

export const AREAS: Area[] = [
  { id: "treino", nome: "Treino", resumo: "fases · rotina · exercícios", cor: "floresta", atributos: ["inferior", "cintura"], secoes: ["treino", "guias"] }, // guias: o joelho na parede (Task 4)
  { id: "comida", nome: "Comida", resumo: "cardápio · receitas · trocas", cor: "tijolo", atributos: ["comida"], secoes: ["cardapio", "receitas", "trocas", "produtos"] },
  // Pelos mora na Pele (Task 9): o aparador aparece nos produtos (a lâmina de reposição fica só no texto dele), e os
  // guias de foliculite e laser nos guias.
  { id: "pele", nome: "Pele", resumo: "rotina · pelos · produtos", cor: "petroleo", atributos: ["pele", "pelos"], secoes: ["rotina", "produtos", "guias"] },
  {
    id: "cabelo", nome: "Cabelo", resumo: "rotina · mural", cor: "berinjela", atributos: ["cabelo"],
    secoes: ["rotina", "produtos", "guias", "mural"], murais: ["mural-cabelo"],
  },
  // Task 10 (+ correção de 2026-12-21): a peça da semana, os guias (teste da janela, paleta, termômetro, degraus, tamanho),
  // as peças da verba do estilo e o mural de cores.
  {
    id: "estilo", nome: "Estilo", resumo: "cores · peças · mural", cor: "cobre", atributos: ["estilo"],
    secoes: ["rotina", "guias", "produtos", "mural"], murais: ["mural-cores"],
  },
  // Task 12: gingado e dança, com os guias (postura, caminhada, sentar com presença, uma música inteira).
  // Task 13: a mobilidade avançada entra na frente (core profundo, o fio entre as peças, os testes, pelve e coluna).
  // Task 21: a voz, presença como o gingado e a dança (os guias desde a Fundação; os itens da Construção em diante).
  {
    id: "movimento", nome: "Movimento", resumo: "mobilidade · gingado · dança · voz", cor: "oliva", atributos: ["mobilidade", "gingado", "danca", "voz"],
    secoes: ["rotina", "guias"],
  },
  // Hábitos: o sono (Task 14: PC desligado, luz apagada e os guias da rampa e do quarto), a leitura (Task 15) e o RPG
  // (Task 17: o preparo, a mesa do sábado A e os guias das mesas e do sistema próprio).
  { id: "habitos", nome: "Hábitos", resumo: "sono · leitura · RPG", cor: "marinho", atributos: ["sono", "leitura", "rpg"], secoes: ["rotina", "guias"] },
  // Planos (rodada 1 das Tasks 15–19): caminho curto pro desenho, o conteúdo e as finanças (Plano das contas, as reservas
  // e o plano de morar junto).
  { id: "planos", nome: "Planos", resumo: "arte e jogos · conteúdo · contas", cor: "cobre", atributos: ["desenho", "conteudo", "financas"], secoes: ["rotina", "guias"] },
];

// A base da paleta: as cores que funcionam em qualquer resultado do teste da janela (objetivo §6). Rosa nunca.
const cor = (id: string, titulo: string, hex: string, nota: string) => ({ id: `cor-${id}`, titulo, cores: [hex], nota });

export const MURAIS: Mural[] = [
  {
    id: "mural-cores", nome: "Cores",
    pinos: [
      cor("preto-cafe", "Preto-café", "#2B1D16", "No lugar do preto puro, como base."),
      cor("chocolate", "Chocolate", "#3B2418", "Marrom fundo; vai com verde-floresta e vinho."),
      cor("vinho", "Vinho", "#6D1A2B", "Escuro e quente, vai bem perto do rosto."),
      cor("vermelho", "Vermelho verdadeiro", "#B3122A", "Peça de destaque, uma por visual."),
      cor("floresta", "Verde-floresta", "#1F4D3A", "Neutro escuro que combina com as outras."),
      cor("garrafa", "Verde-garrafa", "#0F3B2E", "Mais fechado que o floresta; bom em calça e camiseta."),
      cor("petroleo", "Azul-petróleo", "#0F4C5C", "Entre o azul e o verde; combina com vinho."),
      cor("marinho", "Marinho", "#14213D", "Substitui o preto em calça e casaco."),
      cor("berinjela", "Berinjela", "#3F1D4E", "O roxo da paleta, escuro e sem lavanda."),
    ],
  },
  {
    id: "mural-cabelo", nome: "Cabelo",
    pinos: [
      { id: "cabelo-abacaxi", titulo: "Abacaxi pra dormir", nota: "Preso frouxo no alto da cabeça, ou com a touca de cetim." },
      { id: "cabelo-contorno", titulo: "Contorno a cada 3–4 meses", nota: "Só o contorno: cortar não acelera o crescimento." },
    ],
  },
];
