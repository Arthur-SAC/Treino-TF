import type { Exercicio, Id, Instrucao } from "@/catalogo/tipos";

// Parte de baixo da Fundação: 10 preferidos (máquina, polia ou o próprio corpo) e 10 alternativas.
// Séries, repetições e descanso moram só no Treino (conteudo/treinos.ts); nada disso se repete aqui.

const QUANTO =
  "Carga em que as 1–2 últimas repetições saem difíceis, sem perder a forma. Quando todas as séries chegarem no máximo da faixa, suba o menor degrau de peso.";
const PARCIAIS =
  "Na última série, quando não sair mais uma repetição inteira, faça mais 3 a 5 meias repetições na parte esticada (o começo do movimento, com o músculo alongado).";
const SEM_ESTUDO = "Não há estudo testando essas dicas pra esse problema. É prática comum, não prova.";
// Lado esquerdo (OBJETIVO §5): o glúteo esquerdo é o menor e a perna esquerda, a "mais lenta". Nos exercícios de uma
// perna, o esquerdo vai primeiro e dita as repetições; nos de glúteo, quando a diferença for visível, uma série a mais
// só dele. "Termine um lado e troque" continua no passo: o teste do teto do miolo conta por ele quem é de um lado só.
/** Passo final dos exercícios de uma perna, depois do "Termine um lado e troque": o esquerdo primeiro e dita as repetições. */
export const LADO_FRACO_PASSO =
  "Comece sempre pelo esquerdo, o mais fraco: as repetições que ele fizer com boa forma são as do direito, nem uma a mais.";
/** Nos exercícios de glúteo de uma perna: a série extra do lado fraco, quando a diferença aparecer. */
export const LADO_FRACO_EXTRA =
  "Enquanto o lado esquerdo do bumbum estiver visivelmente menor no espelho, faça no fim uma série a mais só dele. Não precisa marcar: é a mais.";

export const EXERCICIOS_INFERIOR: Exercicio[] = [
  // preferidos
  { id: "ponte-unilateral", nome: "Ponte de uma perna", instrucao: "i-ponte-unilateral", grupo: "gluteo" },
  { id: "hip-thrust-maquina", nome: "Hip thrust na máquina", instrucao: "i-hip-thrust-maquina", grupo: "gluteo" },
  { id: "leg-press", nome: "Leg press 45°", instrucao: "i-leg-press", grupo: "coxa" },
  { id: "leg-press-horizontal", nome: "Leg press sentado", instrucao: "i-leg-press-horizontal", grupo: "coxa" },
  { id: "abdutora", nome: "Cadeira abdutora", instrucao: "i-abdutora", grupo: "gluteo-medio" },
  { id: "adutora", nome: "Cadeira adutora", instrucao: "i-adutora", grupo: "adutor" },
  { id: "flexora-sentada", nome: "Flexora sentada", instrucao: "i-flexora-sentada", grupo: "posterior" },
  { id: "flexora-deitada", nome: "Mesa flexora", instrucao: "i-flexora-deitada", grupo: "posterior" },
  { id: "coice-polia", nome: "Coice na polia", instrucao: "i-coice-polia", grupo: "gluteo" },
  { id: "cadeira-extensora", nome: "Cadeira extensora", instrucao: "i-cadeira-extensora", grupo: "coxa" },
  // alternativas
  { id: "hip-thrust", nome: "Hip thrust com barra", instrucao: "i-hip-thrust", grupo: "gluteo" },
  { id: "ponte-barra-chao", nome: "Ponte com barra no chão", instrucao: "i-ponte-barra-chao", grupo: "gluteo" },
  { id: "ponte-unilateral-banco", nome: "Ponte de uma perna com as costas no banco", instrucao: "i-ponte-unilateral-banco", grupo: "gluteo" },
  { id: "abducao-polia", nome: "Abdução em pé na polia", instrucao: "i-abducao-polia", grupo: "gluteo-medio" },
  { id: "aducao-polia", nome: "Adução em pé na polia", instrucao: "i-aducao-polia", grupo: "adutor" },
  { id: "agachamento-bulgaro", nome: "Agachamento búlgaro", instrucao: "i-agachamento-bulgaro", grupo: "coxa", semParciais: true },
  { id: "stiff-halteres", nome: "Stiff com halteres", instrucao: "i-stiff-halteres", grupo: "posterior", semParciais: true },
  { id: "agachamento-goblet", nome: "Agachamento goblet", instrucao: "i-agachamento-goblet", grupo: "coxa", semParciais: true },
  { id: "coice-caneleira", nome: "Coice de quatro apoios com caneleira", instrucao: "i-coice-caneleira", grupo: "gluteo" },
  { id: "extensao-caneleira", nome: "Extensão de joelho sentada com caneleira", instrucao: "i-extensao-caneleira", grupo: "coxa" },
];

export const INSTRUCOES_INFERIOR: Record<Id, Instrucao> = {
  "i-ponte-unilateral": {
    praQueServe:
      "Ensinar o glúteo direito a fazer a força da ponte antes do treino, em vez de deixar a parte de trás da coxa puxar. É aquecimento com propósito: o hip thrust que vem depois sai melhor.",
    quanto:
      "Sem peso, só o corpo. Devagar e com a pausa no topo em toda repetição. Quando sair fácil, faça a pausa mais longa antes de pensar em peso.",
    passos: [
      "Deite de barriga pra cima num colchonete, braços ao lado do corpo.",
      "Dobre a perna direita e apoie o pé direito no chão, perto do bumbum: com a mão esticada, os dedos quase encostam no calcanhar.",
      "Tire a perna esquerda do chão: dobre e puxe o joelho esquerdo em direção ao peito, ou estique a perna no ar.",
      "Antes de subir, encaixe o quadril: leve o bumbum pra baixo, como se fosse apagar a curva da lombar no chão, e firme a barriga.",
      "Empurre o chão com o calcanhar direito, não com a ponta do pé, e suba o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 2 s lá em cima, apertando o bumbum direito.",
      "Desça devagar até quase encostar o bumbum no chão e suba de novo.",
    ],
    praRenderMais: `Empurre o chão com o calcanhar e empurre o joelho direito na direção do pé. ${SEM_ESTUDO}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Você sente o bumbum direito apertando, embaixo e no meio. O quadril sobe reto, sem um lado cair. A parte de trás da coxa trabalha pouco.",
    errosComuns: [
      "Puxa atrás da coxa ou dá cãibra → aproxime o pé do bumbum.",
      "Sente a lombar no topo → suba menos, só até o corpo ficar reto, e encaixe o quadril de novo.",
      "O quadril gira ou cai pro lado da perna solta → suba menos e devagar, mantendo os dois lados do quadril na mesma altura.",
      "Empurra com a ponta do pé → levante os dedos do pé direito do chão e empurre só com o calcanhar.",
    ],
    adaptar: {
      maisFacil: "Faça a ponte com os dois pés no chão, pensando em empurrar mais com o direito.",
      maisDificil: "Ponha o pé direito num degrau baixo ou segure a pausa do topo por mais tempo.",
    },
  },

  "i-hip-thrust-maquina": {
    praQueServe:
      "É o exercício principal do bumbum. Trabalha o glúteo justamente onde ele fica mais forte e mais redondo, sem engrossar a cintura. A máquina guia o caminho e você só pensa em apertar.",
    quanto: QUANTO,
    ajusteAparelho:
      "Encosto: a borda dele na linha da escápula (a ponta de baixo da omoplata), nunca no pescoço nem na lombar. Almofada ou cinto em cima do osso do quadril, abaixo da barriga. Pés na plataforma na largura do quadril, num ponto em que, lá em cima, a canela fica em pé, reta. Peso em anilhas ou no pino, conforme a máquina. Antes de começar, solte a trava de segurança; no fim da série, trave de novo.",
    passos: [
      "Sente na máquina, encoste as costas no encosto e ajuste a almofada ou o cinto em cima do osso do quadril.",
      "Apoie os pés na largura do quadril, pontas dos pés levemente pra fora.",
      "Queixo pra baixo, olhando pra frente, e costelas fechadas: firme a barriga como quem segura uma tosse.",
      "Empurre com os calcanhares e suba o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 1 a 2 segundos lá em cima, apertando o bumbum o mais forte que conseguir.",
      "Desça devagar até quase o fim do curso e suba de novo, sem descansar embaixo.",
    ],
    praRenderMais: `Desça em 2 a 3 segundos e não solte a barriga no topo. ${PARCIAIS}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Você sente o bumbum, embaixo e no meio, queimando no fim da série. A lombar fica quieta e a frente da coxa só ajuda.",
    errosComuns: [
      "Arqueia a lombar pra subir mais → suba só até o corpo ficar reto e feche as costelas.",
      "A frente da coxa queima mais que o bumbum → afaste os pés um pouco do corpo.",
      "Puxa atrás da coxa ou dá cãibra → traga os pés um pouco mais pra perto.",
      "Empurra com a ponta dos pés → empurre com o calcanhar, os dedos quase soltos.",
      "Desce largando o peso → controle a descida; ela também faz o glúteo crescer.",
    ],
    adaptar: {
      maisFacil: "Menos peso e a pausa do topo mais curta.",
      maisDificil: "Suba o peso ou segure 3 segundos no topo em toda repetição.",
    },
    praVoces:
      "O empurrar de quadril daqui é o mesmo do ritmo a duas: com força nele, a intensidade fica na sua mão e a lombar não cansa antes.",
  },

  "i-leg-press": {
    praQueServe:
      "Engrossa a coxa e ajuda o bumbum a crescer, com as costas apoiadas e sem equilíbrio pra cuidar. Com os pés no meio da plataforma, a frente da coxa faz a maior parte do trabalho.",
    quanto: QUANTO,
    ajusteAparelho:
      "Encosto num ângulo em que você desce fundo sem o bumbum sair do banco. Pés no meio da plataforma, na largura do quadril ou um pouco mais, pontas levemente pra fora. Destrave a plataforma girando as alças laterais depois que os pés estiverem firmes; trave de novo antes de tirar os pés.",
    passos: [
      "Sente com as costas e o bumbum colados no encosto e segure as alças do lado do banco.",
      "Apoie os pés inteiros no meio da plataforma, na largura do quadril ou um pouco mais.",
      "Estique as pernas sem travar o joelho e solte a trava.",
      "Desça a plataforma devagar, levando os joelhos em direção aos ombros, até onde o bumbum continua colado no banco.",
      "Empurre com o calcanhar e o meio do pé até quase esticar as pernas, sem travar o joelho.",
      "No fim da série, estique as pernas, gire as travas e só então tire os pés.",
    ],
    praRenderMais: `Desça devagar e pense em empurrar a plataforma pra longe com o calcanhar. ${PARCIAIS} Aqui é com a plataforma embaixo, os joelhos perto do peito.`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Você sente a frente da coxa trabalhando mais, e o bumbum ajudando embaixo. A lombar fica colada no encosto o tempo todo.",
    errosComuns: [
      "O bumbum descola do banco no fundo → desça menos; a amplitude cresce com o tempo.",
      "Joelhos fecham pra dentro na subida → empurre os joelhos na direção das pontas dos pés.",
      "Trava o joelho lá em cima → pare um pouco antes de esticar tudo.",
      "Calcanhar sai da plataforma no fundo → suba os pés um pouco na plataforma.",
    ],
    adaptar: {
      maisFacil: "Menos peso e descida mais curta, até o ponto em que você controla.",
      maisDificil: "Suba o peso ou desça em 3 segundos.",
    },
  },

  "i-leg-press-horizontal": {
    praQueServe:
      "O mesmo trabalho do leg press 45°, na máquina em que você fica sentada e empurra pra frente. Engrossa a coxa e ajuda o bumbum, com as costas apoiadas. Pés no meio da plataforma: a frente da coxa faz a maior parte do trabalho.",
    quanto: QUANTO,
    ajusteAparelho:
      "Ajuste o banco (pino ou alavanca do lado) pra que, com os pés na plataforma, os joelhos fiquem bem dobrados, perto do peito, sem o bumbum sair do banco. Pés no meio da plataforma, na largura do quadril ou um pouco mais. Peso no pino da pilha.",
    passos: [
      "Sente com as costas e o bumbum colados no encosto e segure as alças.",
      "Apoie os pés inteiros no meio da plataforma, na largura do quadril ou um pouco mais.",
      "Empurre a plataforma com o calcanhar e o meio do pé até quase esticar as pernas, sem travar o joelho.",
      "Volte devagar, deixando os joelhos virem em direção ao peito, até onde o bumbum continua colado no banco.",
    ],
    praRenderMais: `Pense em empurrar com o calcanhar e volte devagar. ${PARCIAIS} Aqui é com os joelhos dobrados, a plataforma perto.`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente a frente da coxa trabalhando mais, e o bumbum ajudando. A lombar não sai do encosto.",
    errosComuns: [
      "O bumbum descola do banco quando os joelhos chegam perto → afaste o banco um ponto.",
      "Joelhos fecham pra dentro → empurre os joelhos na direção das pontas dos pés.",
      "Trava o joelho no fim → pare um pouco antes de esticar tudo.",
      "Volta largando o peso e a pilha bate → controle a volta.",
    ],
    adaptar: {
      maisFacil: "Menos peso e o banco um ponto mais longe.",
      maisDificil: "Suba o peso ou volte em 3 segundos.",
    },
  },

  "i-abdutora": {
    praQueServe:
      "Trabalha a parte de cima e de lado do bumbum (glúteo médio), que é o que dá largura ao quadril visto de frente. Também deixa o quadril mais estável.",
    quanto: QUANTO,
    ajusteAparelho:
      "Ajuste a abertura inicial (pino ou alavanca) pra que as pernas comecem quase fechadas. As almofadas ficam do lado de fora dos joelhos. Peso no pino da pilha.",
    passos: [
      "Sente com o bumbum bem no fundo do banco e as almofadas do lado de fora dos joelhos.",
      "Incline o tronco um pouco pra frente, saindo do encosto, e segure as alças.",
      "Abra as pernas empurrando as almofadas com o lado do joelho, até onde der sem o quadril sair do banco.",
      "Segure 1 segundo aberta e feche devagar, sem deixar a pilha bater.",
    ],
    praRenderMais: "Com o tronco inclinado pra frente, o trabalho vai mais pro bumbum e menos pro lado da coxa. Feche devagar.",
    comoSaberSeEstaCerto: "Você sente o lado de cima do bumbum queimando, perto do osso do quadril, não o lado de fora da coxa.",
    errosComuns: [
      "Abre e fecha no embalo → segure aberta e feche contando até três.",
      "O quadril levanta do banco pra abrir mais → abra menos ou tire peso.",
      "Sente só o lado da coxa → incline mais o tronco pra frente.",
    ],
    adaptar: {
      maisFacil: "Menos peso e tronco no encosto.",
      maisDificil: "Suba o peso ou segure 2 segundos aberta em toda repetição.",
    },
  },

  "i-adutora": {
    praQueServe:
      "Trabalha a parte de dentro da coxa (adutor). Engrossa a coxa por dentro, que é o que faz as coxas se encostarem, e deixa o quadril mais firme e estável.",
    quanto: QUANTO,
    ajusteAparelho:
      "Ajuste a abertura inicial (pino ou alavanca) pra que as pernas comecem abertas até onde você sente a parte de dentro da coxa esticar de leve, sem dor. As almofadas ficam do lado de dentro dos joelhos. Peso no pino da pilha. Se for a mesma máquina da abdutora, vire as almofadas pra dentro (a alavanca costuma ficar do lado do banco).",
    passos: [
      "Sente com o bumbum bem no fundo do banco e as costas no encosto, almofadas do lado de dentro dos joelhos.",
      "Segure as alças do lado do banco.",
      "Feche as pernas apertando as almofadas uma contra a outra, até quase se tocarem.",
      "Segure 1 segundo fechada e abra devagar, sem deixar a pilha bater.",
    ],
    praRenderMais: "Abra devagar, contando até três, até sentir a parte de dentro da coxa esticar. A volta lenta, com a coxa esticando, é a parte que mais rende.",
    comoSaberSeEstaCerto: "Você sente a parte de dentro da coxa queimando, do joelho até perto da virilha. A lombar fica no encosto.",
    errosComuns: [
      "Fecha no embalo e as almofadas batem → feche contando até dois e segure.",
      "Abertura inicial grande demais e dói na virilha → feche um ponto no pino.",
      "Tira o bumbum do banco pra fechar → tire peso.",
    ],
    adaptar: {
      maisFacil: "Menos peso e abertura inicial menor.",
      maisDificil: "Suba o peso ou segure 2 segundos fechada em toda repetição.",
    },
  },

  "i-flexora-sentada": {
    praQueServe:
      "Fortalece a parte de trás da coxa. Ela segura o joelho, completa o desenho da perna e dá apoio pro bumbum no hip thrust e no leg press.",
    quanto: QUANTO,
    ajusteAparelho:
      "Encosto ajustado pra que o joelho fique bem na linha do eixo da máquina (a peça redonda do lado, onde o braço gira). Rolo de baixo atrás do tornozelo, logo acima do calcanhar. Rolo de cima firme em cima das coxas, perto do joelho. Peso no pino da pilha.",
    passos: [
      "Sente com as costas no encosto, rolo de baixo atrás dos tornozelos, e abaixe o rolo de cima até travar as coxas.",
      "Segure as alças.",
      "Dobre os joelhos puxando o rolo pra baixo, até onde der.",
      "Segure 1 segundo e volte devagar, em 2 a 3 segundos, sem deixar a pilha bater.",
    ],
    praRenderMais: `Incline o tronco um pouco pra frente: a parte de trás da coxa estica mais e trabalha mais. ${PARCIAIS} Aqui é com a perna quase reta.`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente a parte de trás da coxa inteira, do joelho até embaixo do bumbum.",
    errosComuns: [
      "O bumbum levanta do banco → aperte mais o rolo de cima nas coxas.",
      "Dor atrás do joelho → confira se o joelho está na linha do eixo da máquina.",
      "Volta solta e a pilha bate → volte em 3 segundos.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos com o joelho dobrado.",
    },
  },

  "i-flexora-deitada": {
    praQueServe:
      "Fortalece a parte de trás da coxa, deitada de barriga pra baixo. É a mesma função da flexora sentada, numa máquina diferente.",
    quanto: QUANTO,
    ajusteAparelho:
      "Deite com os joelhos logo depois da borda do banco, na linha do eixo da máquina (a peça redonda do lado). O rolo fica atrás do tornozelo, logo acima do calcanhar; se ele regula, ajuste antes de deitar. Peso no pino da pilha.",
    passos: [
      "Deite de barriga pra baixo, joelhos logo depois da borda do banco e o rolo atrás dos tornozelos.",
      "Segure as alças da frente e cole o quadril no banco.",
      "Dobre os joelhos trazendo o rolo em direção ao bumbum, até onde der sem o quadril subir.",
      "Segure 1 segundo e volte devagar até quase esticar as pernas.",
    ],
    praRenderMais: `Aperte o quadril contra o banco a série inteira. ${PARCIAIS} Aqui é com a perna quase reta.`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente a parte de trás da coxa, do joelho até embaixo do bumbum. O quadril fica colado no banco.",
    errosComuns: [
      "O quadril sobe do banco pra puxar → tire peso e cole o quadril.",
      "Puxa no tranco → suba contando até dois e volte contando até três.",
      "Dor atrás do joelho → ajuste a posição pro joelho ficar na linha do eixo.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou volte em 3 segundos.",
    },
  },

  "i-coice-polia": {
    praQueServe:
      "Isola o bumbum, uma perna de cada vez, puxando a perna pra trás. Ajuda a arredondar a parte de cima e do meio do glúteo.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia na posição mais baixa. Prenda a tornozeleira (a faixa com argola) no tornozelo e engate no cabo. Peso no pino da pilha. Fique de frente pra máquina, a um passo dela.",
    passos: [
      "De frente pra polia, segure o aparelho com as duas mãos e incline o tronco um pouco pra frente.",
      "Dobre levemente o joelho da perna de apoio e firme a barriga.",
      "Leve a perna da tornozeleira pra trás, com o joelho levemente dobrado, empurrando com o calcanhar.",
      "Pare quando o bumbum apertar, antes de a lombar arquear, e segure 1 segundo.",
      "Volte devagar até o pé passar um pouco à frente da perna de apoio. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: `Movimento curto e apertado vale mais que perna alta. Pense em levar o calcanhar pra trás, não pra cima. ${LADO_FRACO_EXTRA}`,
    comoSaberSeEstaCerto: "Você sente o bumbum do lado que chuta, no meio e em cima. A lombar fica quieta.",
    errosComuns: [
      "Arqueia a lombar pra levantar mais a perna → pare antes, quando o bumbum apertar.",
      "Gira o quadril pra abrir a perna → mantenha os dois lados do quadril virados pra máquina.",
      "Usa o embalo → volte devagar e segure em cima.",
    ],
    adaptar: {
      maisFacil: "Menos peso e o tronco mais em pé.",
      maisDificil: "Suba o peso ou segure 2 segundos atrás.",
    },
  },

  "i-cadeira-extensora": {
    praQueServe:
      "Trabalha a frente da coxa sozinha. Engrossa a coxa, que faz parte do desenho que você quer, e protege o joelho.",
    quanto: QUANTO,
    ajusteAparelho:
      "Encosto ajustado pra que o joelho fique na linha do eixo da máquina (a peça redonda do lado). Rolo na frente da canela, logo acima do pé. Peso no pino da pilha.",
    passos: [
      "Sente com as costas no encosto e o rolo na frente das canelas, logo acima dos pés.",
      "Segure as alças do lado do banco.",
      "Estique as pernas até quase reto e segure 1 segundo.",
      "Volte devagar, sem deixar a pilha bater.",
    ],
    praRenderMais: "Encoste bem o bumbum no fundo do banco e aperte a frente da coxa lá em cima.",
    comoSaberSeEstaCerto: "Você sente a frente da coxa queimando, sem dor dentro do joelho.",
    errosComuns: [
      "Chuta no embalo → suba em dois tempos e volte em três.",
      "O bumbum sai do banco → tire peso e segure as alças.",
      "Dor dentro do joelho → confira a linha do eixo e diminua o peso.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos lá em cima.",
    },
  },

  "i-hip-thrust": {
    praQueServe:
      "O mesmo exercício principal do bumbum, com barra, pra quando a máquina estiver ocupada. Trabalha o glúteo onde ele fica mais forte e mais redondo.",
    quanto: QUANTO,
    passos: [
      "Montagem: encoste o banco reto na parede ou num aparelho pesado, pra ele não escorregar. Ponha a espuma (ou um colchonete dobrado) no meio da barra.",
      "Sente no chão com as costas no banco, a borda dele na linha da escápula (a ponta de baixo da omoplata).",
      "Role a barra por cima das pernas até a espuma ficar em cima do osso do quadril, abaixo da barriga. Segure a barra com as duas mãos.",
      "Pés no chão na largura do quadril, num ponto em que, lá em cima, a canela fica em pé, reta.",
      "Queixo pra baixo, costelas fechadas: firme a barriga como quem segura uma tosse.",
      "Empurre o chão com os calcanhares e suba o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 1 a 2 segundos apertando o bumbum e desça devagar, sem apoiar o bumbum no chão.",
    ],
    praRenderMais: `O tronco gira em cima da borda do banco: as costas rolam, não escorregam. ${PARCIAIS}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente o bumbum, embaixo e no meio, apertando forte no topo. A lombar fica quieta.",
    errosComuns: [
      "Arqueia a lombar no topo → suba só até o corpo ficar reto e feche as costelas.",
      "A barra machuca o osso → mais espuma ou um colchonete dobrado por cima.",
      "A frente da coxa trabalha mais que o bumbum → afaste um pouco os pés.",
      "Puxa atrás da coxa → traga os pés mais pra perto.",
      "O banco escorrega → encoste na parede antes de começar.",
    ],
    adaptar: {
      maisFacil: "Só a barra, sem anilha, ou um halter em cima do quadril.",
      maisDificil: "Anilha maior ou 3 segundos de pausa no topo.",
    },
    praVoces:
      "O mesmo empurrar de quadril da máquina, com mais carga: mais força ali é mais intensidade e mais resistência pra sustentar o ritmo a duas.",
  },

  "i-ponte-barra-chao": {
    praQueServe:
      "Plano B do hip thrust quando a máquina e o banco estão ocupados. Trabalha o bumbum com carga, deitada no chão. A amplitude é menor, então não serve pra medir progresso.",
    quanto: QUANTO,
    passos: [
      "Estenda um colchonete. Ponha a espuma (ou um colchonete dobrado) no meio da barra.",
      "Deite de barriga pra cima e role a barra até a espuma ficar em cima do osso do quadril. Segure a barra com as duas mãos.",
      "Dobre os joelhos e apoie os pés no chão, perto do bumbum, na largura do quadril.",
      "Firme a barriga e empurre o chão com os calcanhares, subindo o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 1 a 2 segundos apertando o bumbum e desça até quase encostar no chão.",
    ],
    praRenderMais: `Não descanse embaixo: encoste de leve e suba de novo. ${PARCIAIS}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente o bumbum apertando no topo. A lombar e a parte de trás da coxa ficam quietas.",
    errosComuns: [
      "Arqueia a lombar pra subir mais → suba só até o corpo ficar reto.",
      "Puxa atrás da coxa → traga os pés mais pra perto.",
      "A barra machuca o osso → mais espuma.",
    ],
    adaptar: {
      maisFacil: "Só a barra, ou um halter em cima do quadril.",
      maisDificil: "Anilha maior ou pausa mais longa no topo.",
    },
  },

  "i-ponte-unilateral-banco": {
    praQueServe:
      "A mesma ponte de uma perna, com as costas no banco: o quadril desce mais e o glúteo trabalha mais. Serve quando não há colchonete livre ou quando você quer mais amplitude.",
    quanto:
      "Sem peso, só o corpo. Devagar e com a pausa no topo em toda repetição. Quando sair fácil, faça a pausa mais longa antes de pensar em peso.",
    passos: [
      "Sente no chão com as costas no banco, a borda dele na linha da escápula (a ponta de baixo da omoplata). Banco encostado na parede.",
      "Apoie o pé direito no chão, num ponto em que, lá em cima, a canela fica em pé, reta. Tire o pé esquerdo do chão.",
      "Encaixe o quadril: bumbum pra baixo e barriga firme.",
      "Empurre com o calcanhar direito e suba o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 2 s lá em cima apertando o bumbum direito e desça devagar.",
    ],
    praRenderMais: `Apoio no calcanhar e quadril reto, sem cair pro lado da perna solta. ${SEM_ESTUDO}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente o bumbum direito apertando. O quadril sobe reto e a parte de trás da coxa trabalha pouco.",
    errosComuns: [
      "Puxa atrás da coxa → aproxime o pé do corpo.",
      "O quadril cai pro lado da perna solta → suba menos e mais devagar.",
      "Sente a lombar → suba só até o corpo ficar reto e firme a barriga.",
    ],
    adaptar: {
      maisFacil: "Volte pra ponte de uma perna no chão.",
      maisDificil: "Ponha um halter leve em cima do quadril direito.",
    },
  },

  "i-abducao-polia": {
    praQueServe:
      "O mesmo trabalho da cadeira abdutora, em pé na polia: lado de cima do bumbum, que dá largura ao quadril.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia na posição mais baixa. Tornozeleira (a faixa com argola) no tornozelo de fora, o mais longe da máquina, engatada no cabo. Peso no pino da pilha. Fique de lado pra máquina, a um passo dela.",
    passos: [
      "De lado pra polia, segure o aparelho com a mão de dentro. A tornozeleira vai na perna de fora.",
      "Fique em pé na perna de dentro, joelho levemente dobrado, e firme a barriga.",
      "Leve a perna de fora pra fora e um pouco pra trás, com a ponta do pé virada pra frente.",
      "Segure 1 segundo e volte devagar até a perna cruzar um pouco à frente da outra. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: `Incline o tronco um pouco na direção da máquina e mantenha a ponta do pé pra frente: o trabalho vai pro bumbum. ${LADO_FRACO_EXTRA}`,
    comoSaberSeEstaCerto: "Você sente o lado de cima do bumbum, perto do osso do quadril, do lado que abre.",
    errosComuns: [
      "Inclina o corpo pro outro lado pra abrir mais → abra menos e fique reta.",
      "Vira a ponta do pé pra cima → mantenha pra frente.",
      "Usa o embalo → volte devagar.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos aberta.",
    },
  },

  "i-aducao-polia": {
    praQueServe:
      "O mesmo trabalho da cadeira adutora, em pé na polia: parte de dentro da coxa, uma perna de cada vez.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia na posição mais baixa. Tornozeleira (a faixa com argola) no tornozelo de dentro, o mais perto da máquina, engatada no cabo. Peso no pino da pilha, leve. Fique de lado pra máquina, um passo mais longe que na abdução, com o cabo esticado.",
    passos: [
      "De lado pra polia, segure o aparelho com a mão de dentro. A tornozeleira vai na perna de dentro.",
      "Fique em pé na perna de fora, joelho levemente dobrado, e firme a barriga.",
      "Deixe a perna da tornozeleira começar um pouco aberta, na direção da máquina.",
      "Traga essa perna pra dentro, passando na frente da perna de apoio, com a ponta do pé virada pra frente.",
      "Segure 1 segundo e volte devagar até a perna abrir de novo na direção da máquina. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: "Volte devagar e deixe a parte de dentro da coxa esticar antes de puxar de novo. O tronco fica parado.",
    comoSaberSeEstaCerto: "Você sente a parte de dentro da coxa da perna que puxa. O quadril não gira.",
    errosComuns: [
      "Inclina o tronco pra puxar → tire peso e fique reta.",
      "Gira o quadril junto com a perna → movimento mais curto, ponta do pé pra frente.",
      "Usa o embalo → volte devagar.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos com a perna cruzada na frente.",
    },
  },

  "i-agachamento-bulgaro": {
    praQueServe:
      "Agachamento de uma perna, com o pé de trás no banco. Engrossa a coxa e trabalha o bumbum com pouca carga. Pede equilíbrio, por isso fica por último na fila e vira preferido na Construção.",
    quanto: QUANTO,
    passos: [
      "De costas pra um banco, dê um passo grande à frente dele e apoie o peito do pé de trás no banco.",
      "Segure um halter em cada mão, braços soltos ao lado do corpo.",
      "Incline o tronco um pouco pra frente, mantendo as costas retas.",
      "Desça dobrando o joelho da frente até a coxa da frente ficar quase paralela ao chão.",
      "Suba empurrando o chão com o calcanhar da frente. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: `Passo mais longo e tronco inclinado puxam o trabalho pro bumbum. Pare a série uma repetição antes de perder o equilíbrio: com halteres, não vá até a falha. ${LADO_FRACO_EXTRA}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente o bumbum e a coxa da perna da frente. A perna de trás só equilibra.",
    errosComuns: [
      "O joelho da frente cai pra dentro → empurre o joelho na direção do dedão.",
      "O calcanhar da frente sai do chão → afaste o pé da frente do banco.",
      "Perde o equilíbrio → comece sem halter, segurando num aparelho.",
    ],
    adaptar: {
      maisFacil: "Sem halter, segurando num aparelho com uma mão.",
      maisDificil: "Halteres mais pesados ou desça em 3 segundos.",
    },
  },

  "i-stiff-halteres": {
    praQueServe:
      "Trabalha a parte de trás da coxa e o bumbum esticando, num movimento de dobrar o quadril. Fica por último porque pede técnica; vira preferido na Construção.",
    quanto: QUANTO,
    passos: [
      "Em pé, pés na largura do quadril, um halter em cada mão na frente das coxas.",
      "Joelhos levemente dobrados, e eles ficam assim o movimento inteiro.",
      "Empurre o bumbum pra trás, como quem fecha uma porta com ele, deixando o tronco descer com as costas retas.",
      "Desça os halteres rente às pernas até sentir a parte de trás da coxa esticar, sem arredondar as costas.",
      "Suba empurrando o quadril pra frente e apertando o bumbum.",
    ],
    praRenderMais: "A descida acaba quando as costas querem arredondar, não quando o halter chega no chão. Pare a série uma repetição antes de a forma quebrar: aqui não vale ir até a falha.",
    comoSaberSeEstaCerto: "Você sente a parte de trás da coxa esticando na descida e o bumbum apertando na subida. A lombar fica quieta.",
    errosComuns: [
      "Arredonda as costas pra descer mais → desça menos.",
      "Dobra muito o joelho e vira agachamento → joelho só levemente dobrado.",
      "Os halteres se afastam das pernas → deslize rente às coxas.",
      "Sente a lombar → tire peso e empurre mais o bumbum pra trás.",
    ],
    adaptar: {
      maisFacil: "Halteres leves e descida até o joelho.",
      maisDificil: "Halteres mais pesados ou desça em 3 segundos.",
    },
  },

  "i-agachamento-goblet": {
    praQueServe:
      "Agachamento segurando um halter no peito. Engrossa a coxa e trabalha o bumbum. Fica por último na Fundação; vira preferido na Construção.",
    quanto: QUANTO,
    passos: [
      "Segure um halter em pé, pela ponta, junto ao peito, cotovelos apontando pra baixo.",
      "Pés um pouco mais abertos que o quadril, pontas levemente pra fora.",
      "Firme a barriga e desça sentando entre os calcanhares, joelhos indo na direção das pontas dos pés.",
      "Desça até onde as costas continuam retas e o calcanhar fica no chão.",
      "Suba empurrando o chão com o pé inteiro.",
    ],
    praRenderMais: "Desça devagar e pense em abrir o chão com os pés. Pare a série uma repetição antes de as costas arredondarem: aqui não vale ir até a falha.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente a coxa e o bumbum. O calcanhar fica no chão e as costas retas.",
    errosComuns: [
      "Os joelhos fecham pra dentro → empurre os joelhos pra fora, na direção das pontas dos pés.",
      "O calcanhar sobe → abra mais os pés ou desça menos.",
      "O tronco cai pra frente → segure o halter colado no peito.",
    ],
    adaptar: {
      maisFacil: "Sem halter, sentando e levantando de um banco.",
      maisDificil: "Halter mais pesado ou pausa de 1 segundo embaixo.",
    },
  },

  "i-coice-caneleira": {
    praQueServe:
      "O mesmo coice da polia, de quatro apoios no colchonete, com caneleira. Isola o bumbum, uma perna de cada vez.",
    quanto: QUANTO,
    passos: [
      "Prenda a caneleira no tornozelo e fique de quatro no colchonete: mãos embaixo dos ombros, joelhos embaixo do quadril.",
      "Firme a barriga e deixe as costas retas.",
      "Com o joelho dobrado, leve o pé da caneleira em direção ao teto, empurrando com o calcanhar.",
      "Pare quando a coxa ficar na linha do tronco, antes de a lombar arquear, e segure 1 segundo.",
      "Volte devagar até o joelho quase encostar no chão. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: `Pense em empurrar o teto com o calcanhar. Movimento curto e apertado vale mais que perna alta. ${LADO_FRACO_EXTRA}`,
    comoSaberSeEstaCerto: "Você sente o bumbum do lado que sobe. A lombar fica quieta.",
    errosComuns: [
      "Arqueia a lombar pra subir mais → pare quando a coxa chegar na linha do tronco.",
      "Gira o quadril → mantenha os dois lados do quadril virados pro chão.",
      "Usa o embalo → volte devagar.",
    ],
    adaptar: {
      maisFacil: "Sem caneleira.",
      maisDificil: "Caneleira mais pesada ou 2 segundos de pausa em cima.",
    },
  },

  "i-extensao-caneleira": {
    praQueServe:
      "O mesmo trabalho da cadeira extensora, sentada num banco com caneleira. Frente da coxa, uma perna de cada vez.",
    quanto: QUANTO,
    passos: [
      "Prenda a caneleira no tornozelo e sente na ponta do banco, com o pé da caneleira um pouco pra trás, embaixo do banco. Comece daí.",
      "Segure a borda do banco com as mãos e fique com as costas retas.",
      "Estique a perna da caneleira até quase reto e segure 1 segundo.",
      "Volte devagar. Termine um lado e troque.",
      LADO_FRACO_PASSO,
    ],
    praRenderMais: "Aperte a frente da coxa lá em cima, como se quisesse travar o joelho, sem travar.",
    comoSaberSeEstaCerto: "Você sente a frente da coxa queimando, sem dor dentro do joelho.",
    errosComuns: [
      "Chuta no embalo → suba em dois tempos e volte em três.",
      "Inclina o tronco pra trás → costas retas, mãos firmes no banco.",
    ],
    adaptar: {
      maisFacil: "Caneleira mais leve.",
      maisDificil: "Caneleira mais pesada ou 2 segundos de pausa em cima.",
    },
  },
};
