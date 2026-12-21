import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";

// Fatia de criar conteúdo e jogos (E6, Task 18). O nome do arquivo evita confusão com perfil/conteudo.ts.
//
// - Itens: a identidade visual (até 1 h), gravar (domingo) e postar (sexta à tarde, antes da noite livre), os três
//   opcionais (rodada 1): são sonho dela fora do trabalho e a cobrança atrapalharia o prazer; a lição de desenho do
//   sábado (cobrada) já leva a identidade visual adiante. Nenhum critério conta esses itens (os níveis são declarados).
// - Guia: o gameplay (N4 no app; N3 no objetivo, que não tem o N1 "Partida").
// - Discrição do canal (objetivo-2026-12 §4 Conteúdo; OBJETIVO §9): nome neutro e o canal não fala da transição até
//   ela decidir. O texto visível diz "vida pessoal" (a palavra cai na lista de discrição).
// - Rosto e voz: ela mostra os dois (decisão dela, 2026-12-21; antes o app sugeria avatar). O que fica de fora é a casa
//   e o lugar: fundo neutro e nada de localização. Ícone e capas desenhados por ela (liga com o desenho, Task 16). Números do post uma vez por semana: atualizar a toda hora puxa a comparação.
// - Fontes: objetivo-2026-12 §4 (N1 identidade visual ~1 h/semana; N2 notícias e memes gravados no domingo e postados
//   na sexta; N3 gameplay); a vida dela (sair do dev pra ilustração, animação, game design ou conteúdo de gameplay e
//   opinião; ambiente de casa não receptivo). Links no relatório.

const DOMINGO = [0];
const SEXTA = [5];

export const ITENS_CONTEUDO: ItemRotina[] = [
  {
    id: "identidade-visual", nome: "Identidade visual", resumo: "uma peça do canal, sem cobrança", periodo: "no-trabalho", dias: DOMINGO,
    instrucao: "identidade-visual", atributo: "conteudo", opcional: true,
  },
  {
    id: "gravar", nome: "Gravar conteúdo", resumo: "notícias e memes, sem cobrança", periodo: "no-trabalho", dias: DOMINGO,
    instrucao: "gravar", atributo: "conteudo", opcional: true,
  },
  {
    id: "postar", nome: "Postar", resumo: "o que gravou no domingo", periodo: "depois-trabalho", dias: SEXTA,
    instrucao: "postar", atributo: "conteudo", opcional: true,
  },
];

export const INSTRUCOES_CONTEUDO: Record<Id, Instrucao> = {
  "identidade-visual": {
    praQueServe:
      "Montar a cara do seu canal antes de postar: nome, ícone, cores, letra e capa dos vídeos. Pronta, ela faz cada post sair mais rápido e ser reconhecido. E é a primeira peça de portfólio pra quem quer trabalhar com ilustração e jogos.",
    quanto: "Até 1 h no domingo, no meio do dia, quando der vontade. Fica fora da conta do dia: a lição de desenho do sábado já leva a identidade visual adiante.",
    passos: [
      "Abra a pasta da identidade visual e veja o que já está pronto.",
      "Escolha uma peça da lista: nome, ícone, cores, letra, capa de vídeo ou abertura.",
      "Faça uma versão da peça, sem buscar a perfeita.",
      "Veja a peça pequena, no tamanho em que aparece na tela do celular.",
      "Salve com a data e risque a peça da lista.",
    ],
    praRenderMais:
      "Ícone e capas desenhados por você fazem duas coisas de uma vez: treinam o desenho e dão cara ao canal, que já tem o seu rosto e a sua voz. Use a lição de desenho do sábado como matéria-prima, e as cores que você já escolheu no Estilo.",
    comoSaberSeEstaCerto: "Nome, ícone, cores, letra e capa prontos e usados juntos num post de teste: dá pra reconhecer o canal só pela miniatura.",
    errosComuns: [
      "Trocar tudo toda semana → feche uma peça antes de abrir outra.",
      "Esperar ficar perfeito pra começar a postar → a identidade melhora com o canal no ar.",
      "Fundo que mostra a rua, a fachada ou algo que diga onde você mora → fundo neutro.",
      "Nome de canal que fala de você ou da sua vida → nome neutro, do jogo ou do tema. O canal fala de jogos e notícias; da sua vida pessoal, nada, até você decidir.",
    ],
    adaptar: {
      maisFacil: "Domingo sem energia: só escolha a próxima peça e anote.",
      maisDificil: "Faça um modelo de capa reutilizável, em que só o título muda.",
    },
  },

  gravar: {
    praQueServe:
      "Gravar de uma vez, no domingo, os posts da semana sobre notícias de jogos e memes, pra postar na sexta. É o passo da postagem toda sexta (nível 3).",
    quanto: "Uma sessão no domingo, quando der vontade. Fica fora da conta do dia.",
    passos: [
      "Escolha 2 ou 3 notícias ou memes da semana, dos que você salvou.",
      "Escreva 3 linhas pra cada um: o fato, a sua opinião e o fechamento.",
      "Grave cada assunto de uma vez, sem parar pra recomeçar.",
      "Corte só os erros grandes; os pequenos ficam.",
      "Salve cada arquivo com o assunto e a data no nome.",
    ],
    praRenderMais:
      "Guarde os assuntos durante a semana num lugar só, nas notas do celular, em vez de caçar no domingo. Opinião sua é o que diferencia quem comenta de quem só repassa notícia. Grave de rosto e voz, com a luz de frente (janela ou luminária) e fundo neutro: parede lisa, nada que mostre a casa ou a rua.",
    comoSaberSeEstaCerto: "No fim do domingo há material pronto pra postar na sexta.",
    errosComuns: [
      "Regravar a mesma fala várias vezes → grave uma vez e siga.",
      "Ler comentários e números enquanto grava → isso fica pra um dia fixo da semana.",
      "Gravar num cômodo com eco → grave perto de tecido: cama, cortina, roupa no armário aberto.",
    ],
    adaptar: { maisFacil: "Grave um assunto só.", maisDificil: "Grave dois e já faça o corte." },
  },

  postar: {
    praQueServe: "Publicar o que gravou no domingo sempre no mesmo dia: quem acompanha aprende quando você aparece.",
    quanto: "Na sexta à tarde, antes da noite livre: legenda, capa e publicar.",
    passos: [
      "Abra o arquivo gravado no domingo.",
      "Ponha a capa no modelo da sua identidade visual.",
      "Escreva a legenda em duas linhas, com uma pergunta pra quem assiste no fim.",
      "Confira que a localização do post está desligada.",
      "Publique e feche o app.",
    ],
    praRenderMais:
      "Olhe os números uma vez por semana, num dia fixo, nunca logo depois de postar: conferir a toda hora puxa a comparação e o ciclo de ficar atualizando, e não muda o resultado.",
    comoSaberSeEstaCerto: "O post está no ar antes da noite livre, e o celular fica guardado depois.",
    errosComuns: [
      "Ficar atualizando os números na noite livre → números uma vez por semana.",
      "Discutir com comentário agressivo → apague, bloqueie e siga.",
      "Postar com a localização ligada → desligue antes de publicar.",
    ],
    adaptar: {
      maisFacil: "Agende o post no próprio domingo, logo depois de gravar.",
      maisDificil: "Corte um trecho curto do mesmo vídeo pra outra rede.",
    },
  },

  gameplay: {
    titulo: "Gameplay",
    praQueServe:
      "Gravar e publicar gameplay com a sua opinião: é o último nível do Conteúdo e o mais perto do trabalho com jogos que você quer.",
    quanto: "Um vídeo por mês pra começar, numa tarde de fim de semana sem mesa. Quando ficar fácil, um a cada 15 dias.",
    passos: [
      "Instale o OBS Studio, que é gratuito, e adicione a captura do jogo.",
      "Faça uma gravação de teste curta e confira se o som do jogo e a sua voz estão equilibrados.",
      "Escolha um recorte: um chefe, uma fase ou uma opinião sobre o jogo.",
      "Grave falando o que pensa enquanto joga, como se fosse pra uma amiga.",
      "Na edição, corte as partes paradas.",
      "Faça a capa no modelo da identidade visual e publique.",
    ],
    praRenderMais:
      "Vídeo curto e com recorte claro termina; série longa trava no meio. Sua voz por cima do jogo e o rosto num canto da tela, com fundo neutro. Se o jogo travar enquanto grava, baixe a qualidade da gravação no OBS, não a do jogo.",
    comoSaberSeEstaCerto: "O vídeo está no ar e você assistiria até o fim.",
    errosComuns: [
      "Comprar equipamento antes do primeiro vídeo → o fone com microfone que você já tem serve pra começar.",
      "Jogar o que está em alta e não o que você gosta → a opinião só sai boa sobre o que você gosta.",
      "Gravar até tarde em véspera de dia útil → a rampa do sono vale aqui também.",
    ],
    adaptar: {
      maisFacil: "Grave 10 min de jogo e publique sem edição.",
      maisDificil: "Faça uma transmissão ao vivo, com dia e hora anunciados antes.",
    },
  },
};

export const CONTEUDO_AREA = { itens: ITENS_CONTEUDO, instrucoes: INSTRUCOES_CONTEUDO } satisfies Fatia;
