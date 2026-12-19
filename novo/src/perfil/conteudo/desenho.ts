import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";

// Fatia do desenho (E6, Task 16).
//
// - Item: uma lição dos cursos do Brush Rush por semana, no sábado no meio do dia (dia sem trabalho, antes da tarde da
//   mesa no A ou do fim de semana B). Vale no A e no B. Cobrado: o desenho-n2 conta o item (dias-feitos), e item
//   opcional não conta hábito. O peso sai do texto: semana sem energia, 15 min de rabisco também marca.
// - Liga com a identidade visual do Conteúdo (Task 18): a lição vira matéria-prima do avatar e das capas.
// - Fontes: objetivo-2026-12 §4 (desenho: Brush Rush, 1 lição por semana, liga com a identidade visual); a vida dela
//   (sonho de trocar o trabalho por ilustração e jogos; chega cansada); pesquisa sobre prática de desenho (Chamberlain
//   2017 e Chamberlain et al.: a qualidade da prática pesa mais que horas soltas; sem dose por semana medida) e sobre
//   atividade criativa e humor (Fancourt et al., 2019–2022: observacional). Evidência fraca. Links no relatório.

const SABADO = [6];

export const ITENS_DESENHO: ItemRotina[] = [
  { id: "desenho", nome: "Desenho", resumo: "1 lição do curso da semana", periodo: "no-trabalho", dias: SABADO, instrucao: "desenho", atributo: "desenho" },
];

export const INSTRUCOES_DESENHO: Record<Id, Instrucao> = {
  desenho: {
    praQueServe:
      "Andar com o desenho que leva ao que você quer fazer fora do dev: ilustração, animação e jogos. Uma lição feita toda semana rende mais que um fim de semana inteiro de vez em quando, e o que você desenha vira a cara do seu conteúdo.",
    quanto:
      "Uma lição dos cursos do Brush Rush, no sábado, no meio do dia: uns 45 min a 1 h. Numa semana sem energia, 15 min de rabisco também marcam.",
    passos: [
      "Separe o material antes de abrir a aula: papel, lápis e borracha, ou a mesa digitalizadora.",
      "Assista à lição da semana uma vez inteira, sem desenhar.",
      "Faça o exercício da lição acompanhando a aula e pausando quando precisar.",
      "Refaça o exercício uma vez sem a aula, de memória.",
      "Compare as duas versões e anote numa linha o que mudar na próxima.",
      "Use o que a lição ensinou numa peça da identidade visual do seu conteúdo: avatar, ícone ou capa.",
      "Guarde tudo com a data numa pasta só, sem jogar fora o que não ficou bom.",
    ],
    praRenderMais:
      "Copiar a lição ensina menos que refazer de memória e comparar: é a comparação que mostra o que errar menos na próxima. A pesquisa sobre desenho aponta que a qualidade da prática pesa mais que horas soltas, mas ninguém mediu quantas horas por semana fazem diferença.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Na pasta, o desenho de um mês atrás parece pior que o de hoje. Compare só com você mesma.",
    errosComuns: [
      "Refazer até ficar perfeito → terminou a lição, marcou.",
      "Comparar com artista de anos de estrada nas redes → compare com a sua pasta.",
      "Trocar a lição por desenho livre toda semana → o livre é o extra; a lição é o que faz andar.",
      "Desenhar curvada na cama → mesa, papel inclinado e o ombro solto de vez em quando.",
    ],
    adaptar: {
      maisFacil: "Sem energia: assista à lição e faça só um exercício. 15 min de rabisco já marca.",
      maisDificil: "Faça um estudo extra na semana: um personagem de jogo de que você goste, em 3 poses.",
    },
  },
};

export const DESENHO = { itens: ITENS_DESENHO, instrucoes: INSTRUCOES_DESENHO } satisfies Fatia;
