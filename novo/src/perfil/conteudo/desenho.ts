import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";

// Fatia do desenho (E6, Task 16).
//
// - Item: uma lição dos cursos do Brush Rush por semana, no sábado no meio do dia (dia sem trabalho, antes da tarde da
//   mesa no A ou do fim de semana B). Vale no A e no B. Cobrado: o desenho-n2 conta o item (dias-feitos), e item
//   opcional não conta hábito. O peso sai do texto: semana sem energia, 15 min de rabisco também marca.
// - Liga com a identidade visual do Conteúdo (Task 18): a lição vira matéria-prima do avatar e das capas.
// - Trilha de arte e jogos (decisão 10 da conferência, 2026-12-21): ilustração → animação → modelagem → game design,
//   começando pelo Brush Rush, no mesmo sábado (nada vai pra noite). Um nível por etapa no atributo (atributos.ts); o
//   guia `trilha-arte-jogos` diz o que fecha cada uma. Ferramentas gratuitas (Krita, Blender, Godot), porque a verba
//   não paga software. Não promete emprego: junta habilidade e peças prontas.
// - Fontes: objetivo-2026-12 §4 (desenho: Brush Rush, 1 lição por semana, liga com a identidade visual); a vida dela
//   (sonho de trocar o trabalho por ilustração e jogos; chega cansada); pesquisa sobre prática de desenho (Chamberlain
//   2017 e Chamberlain et al.: a qualidade da prática pesa mais que horas soltas; sem dose por semana medida) e sobre
//   atividade criativa e humor (Fancourt et al., 2019–2022: observacional). Evidência fraca. Links no relatório.

const SABADO = [6];

export const ITENS_DESENHO: ItemRotina[] = [
  { id: "desenho", nome: "Desenho", resumo: "1 lição da etapa da trilha", periodo: "no-trabalho", dias: SABADO, instrucao: "desenho", atributo: "desenho" },
];

export const INSTRUCOES_DESENHO: Record<Id, Instrucao> = {
  desenho: {
    praQueServe:
      "Andar com o desenho que leva ao que você quer fazer fora do dev: ilustração, animação e jogos. Uma lição feita toda semana rende mais que um fim de semana inteiro de vez em quando, e o que você desenha vira a cara do seu conteúdo.",
    quanto:
      "Uma lição da etapa em que você está na trilha de arte e jogos (no começo, os cursos do Brush Rush), no sábado, no meio do dia: uns 45 min a 1 h. Numa semana sem energia, 15 min de rabisco também marcam.",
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

export const GUIAS_DESENHO: Record<Id, Instrucao> = {
  "trilha-arte-jogos": {
    titulo: "Trilha de arte e jogos",
    praQueServe:
      "O caminho do desenho até o primeiro jogo seu, em etapas que cabem na lição de sábado: ilustração, animação, modelagem e game design. Cada etapa fecha com uma peça pronta, que vai pra pasta. A trilha não promete emprego nem renda: ela junta habilidade e peças prontas, que são o que conta se um dia você quiser trabalhar com isso.",
    quanto:
      "No horário da lição: sábado, no meio do dia, uns 45 min a 1 h. Uma etapa por vez; a próxima só abre quando a de agora fecha (o app avisa e você aceita). Cada etapa leva meses, e não há pressa: o ritmo é o de uma lição por semana. Nada disso vai pra noite.",
    passos: [
      "Primeiro passo, neste sábado: abra o curso do Brush Rush na primeira lição que você ainda não fez e faça só ela. Depois, crie uma pasta \"Arte\" com uma subpasta por etapa.",
      "Brush Rush (nível 2): uma lição por sábado, até virar hábito. Semana sem energia, um rabisco curto também conta.",
      "Ilustração (nível 3): um personagem seu, do esboço à cor, com o que os cursos ensinaram. Fecha quando ele está pronto pra virar avatar ou capa do seu conteúdo.",
      "Animação (nível 4): no Krita, gratuito, quadro a quadro: a bolinha quicando, depois o seu personagem piscando ou respirando. Fecha com um ciclo de 1 a 2 segundos rodando sem parar.",
      "Modelagem (nível 5): no Blender, gratuito, um objeto simples (uma caneca, um baú, uma espada de poucas faces), seguindo um tutorial de iniciante. Fecha com o objeto com cor, numa imagem renderizada.",
      "Game design (nível 6): no Godot, gratuito, um jogo de uma tela, com um personagem que anda, um objetivo e um fim. Fecha quando alguém de fora joga do começo ao fim.",
      "Se quiser um prazo pro primeiro jogo: uma jam curta no itch.io ou um mini-jogo de 1 semana, opcional. Ajuda a terminar pequeno.",
      "Guarde cada peça pronta, com a data, na subpasta da etapa: é o seu portfólio.",
    ],
    praRenderMais:
      "Terminar pequeno ensina mais que começar grande: um jogo de uma tela pronto vale mais que um jogo grande pela metade. Uma etapa alimenta a outra: o personagem da ilustração vira a animação, e a animação vira o sprite do jogo. As suas mesas de RPG já são fonte de regras, personagens e mapas pro primeiro jogo.",
    comoSaberSeEstaCerto:
      "Cada etapa termina com uma peça pronta na pasta, mesmo simples. Compare com você mesma de três meses atrás, nunca com estúdio.",
    errosComuns: [
      "Pular pra modelagem ou pro jogo antes de fechar a etapa de agora: a ferramenta muda, a base de desenho é a mesma.",
      "Fazer de um jogo grande o primeiro jogo.",
      "Comprar curso ou programa pago antes de terminar o gratuito: a verba não paga software.",
      "Levar a trilha pra noite: a noite é de vocês duas; a trilha é no sábado.",
    ],
    adaptar: {
      maisFacil: "Semana sem energia: 15 min na etapa de agora, sem terminar nada. Conta.",
      maisDificil: "Com a etapa em dia: uma segunda sessão curta no domingo de manhã, nunca à noite.",
    },
  },
};

export const DESENHO = { itens: ITENS_DESENHO, instrucoes: { ...INSTRUCOES_DESENHO, ...GUIAS_DESENHO } } satisfies Fatia;
