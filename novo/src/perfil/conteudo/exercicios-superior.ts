import type { Exercicio, Id, Instrucao } from "@/catalogo/tipos";

// Parte de cima da Fundação: costas e postura, peito de cima, ombro de trás e core. Sem ombro de lado pesado e sem braço.
// Costas só com remadas e extensão lombar: nenhuma puxada vertical, de pegada nenhuma (decisão dela, 2026-12-17).
// Remada com dica de meio das costas (escápulas juntas e pra baixo, cotovelo a uns 30 a 45° do tronco, parando na linha do
// tronco), não a dica de dorsal (cotovelo colado indo pro quadril): o objetivo é postura e escápula desenhada, não largura.
// 9 preferidos (máquina, polia, banco 45° ou o próprio corpo) e 8 alternativas; halter só como última alternativa.
// Séries, repetições e descanso moram só no Treino (conteudo/treinos.ts); nada disso se repete aqui.

const QUANTO =
  "Carga em que as 1–2 últimas repetições saem difíceis, sem perder a forma. Quando todas as séries chegarem no máximo da faixa, suba o menor degrau de peso.";
const QUANTO_CORPO =
  "Sem peso, só o corpo. Devagar e com controle em toda repetição. Quando chegar no máximo da faixa com folga, deixe a volta mais lenta antes de pensar em peso.";

export const EXERCICIOS_SUPERIOR: Exercicio[] = [
  // preferidos
  { id: "supino-inclinado-maquina", nome: "Supino inclinado na máquina", instrucao: "i-supino-inclinado-maquina", grupo: "peito" },
  { id: "remada-baixa", nome: "Remada baixa na polia", instrucao: "i-remada-baixa", grupo: "costas" },
  { id: "face-pull", nome: "Face pull na polia", instrucao: "i-face-pull", grupo: "ombro-post" },
  { id: "pallof-polia", nome: "Pallof press na polia", instrucao: "i-pallof-polia", grupo: "core" },
  { id: "remada-maquina", nome: "Remada sentada na máquina", instrucao: "i-remada-maquina", grupo: "costas" },
  { id: "crucifixo-polia-baixo", nome: "Crucifixo na polia, de baixo pra cima", instrucao: "i-crucifixo-polia-baixo", grupo: "peito" },
  { id: "extensao-lombar-45", nome: "Extensão lombar no banco 45°", instrucao: "i-extensao-lombar-45", grupo: "costas" },
  { id: "crucifixo-inverso-polia", nome: "Crucifixo inverso na polia", instrucao: "i-crucifixo-inverso-polia", grupo: "ombro-post" },
  { id: "dead-bug", nome: "Dead bug", instrucao: "i-dead-bug", grupo: "core" },
  // alternativas
  { id: "remada-unilateral-polia", nome: "Remada de um braço na polia", instrucao: "i-remada-unilateral-polia", grupo: "costas" },
  { id: "extensao-lombar-chao", nome: "Extensão lombar deitada no chão", instrucao: "i-extensao-lombar-chao", grupo: "costas" },
  { id: "supino-inclinado-halteres", nome: "Supino inclinado com halteres", instrucao: "i-supino-inclinado-halteres", grupo: "peito" },
  { id: "remada-unilateral-halter", nome: "Remada de um braço com halter", instrucao: "i-remada-unilateral-halter", grupo: "costas" },
  { id: "crucifixo-inverso-maquina", nome: "Voador invertido", instrucao: "i-crucifixo-inverso-maquina", grupo: "ombro-post" },
  { id: "elevacao-quadril-prancha-lateral", nome: "Elevação de quadril na prancha lateral", instrucao: "i-elevacao-quadril-prancha-lateral", grupo: "core" },
  { id: "crucifixo-inclinado-halteres", nome: "Crucifixo inclinado com halteres", instrucao: "i-crucifixo-inclinado-halteres", grupo: "peito" },
  { id: "perdigueiro", nome: "Perdigueiro", instrucao: "i-perdigueiro", grupo: "core" },
];

export const INSTRUCOES_SUPERIOR: Record<Id, Instrucao> = {
  "i-remada-maquina": {
    praQueServe:
      "Fortalece o meio das costas, entre as escápulas, que puxa os ombros pra trás e desenha as escápulas. Com o peito apoiado, a máquina tira a lombar do jogo e você só pensa em puxar.",
    quanto: QUANTO,
    ajusteAparelho:
      "Ajuste o banco pra que as alças fiquem na altura do meio do peito. Apoio do peito a uma distância em que você alcança as alças com os braços esticados. Se a máquina tem alças de dois jeitos, use as de palma virada pra dentro. Peso no pino da pilha.",
    passos: [
      "Sente com o peito encostado no apoio e os pés firmes no chão ou no apoio de pés.",
      "Segure as alças com os braços esticados.",
      "Puxe juntando uma escápula na outra e descendo os ombros. Os cotovelos vão pra trás perto do corpo, sem colar: a uns 30 a 45° do tronco, mais ou menos um palmo de distância.",
      "Pare quando o cotovelo chegar na linha do tronco, com as mãos perto da parte de baixo do peito, e aperte as escápulas por um instante. Não leve o cotovelo lá pra trás do corpo.",
      "Volte devagar até os braços esticarem, sem tirar o peito do apoio.",
    ],
    praRenderMais: "Na volta, deixe os ombros irem um pouco pra frente, esticando as costas, e comece a próxima puxando primeiro com as escápulas.",
    comoSaberSeEstaCerto: "Você sente o meio das costas, entre as escápulas. O peito fica colado no apoio a série inteira.",
    errosComuns: [
      "Tira o peito do apoio e joga o tronco pra trás → tire peso e cole o peito.",
      "Os ombros sobem em direção às orelhas → ombros baixos antes de puxar.",
      "Volta largando o peso → controle a volta; a pilha não bate.",
      "Os cotovelos abrem até a altura do ombro → eles ficam a uns 30 a 45° do tronco; se a máquina tem alça aberta, use a de palma virada pra dentro.",
      "Leva o cotovelo muito pra trás do corpo e o ombro rola pra frente → pare com o cotovelo na linha do tronco.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 1 segundo lá atrás em toda repetição.",
    },
  },

  "i-remada-baixa": {
    praQueServe:
      "Remada sentada no cabo, puxando o triângulo até a parte de baixo do peito. Fortalece o meio das costas, entre as escápulas, que puxa os ombros pra trás, segura a postura e desenha as escápulas.",
    quanto: QUANTO,
    ajusteAparelho:
      "Triângulo (pegador em V) engatado no cabo. Pés firmes na plataforma, joelhos levemente dobrados. Sente a uma distância em que, com o tronco reto, você alcança o triângulo com os braços esticados. Peso no pino da pilha.",
    passos: [
      "Sente com os pés na plataforma, joelhos levemente dobrados, e segure o triângulo.",
      "Tronco reto, quase em pé, barriga firme e ombros baixos.",
      "Puxe o triângulo até a parte de baixo do peito juntando uma escápula na outra e descendo os ombros. Os cotovelos vão pra trás perto do corpo, sem colar, a uns 30 a 45° do tronco.",
      "Pare quando o cotovelo chegar na linha do tronco e aperte as escápulas por um instante. Não leve o cotovelo lá pra trás do corpo.",
      "Volte devagar até os braços esticarem, deixando os ombros irem um pouco pra frente, sem dobrar a lombar.",
    ],
    praRenderMais: "O tronco fica praticamente parado: quem puxa são as escápulas. Comece cada repetição juntando as escápulas e só depois dobre os braços.",
    comoSaberSeEstaCerto: "Você sente o meio das costas, entre e embaixo das escápulas. A lombar fica quieta.",
    errosComuns: [
      "Balança o tronco pra frente e pra trás → tire peso; o tronco quase não mexe.",
      "Arredonda a lombar na volta → volte só até onde as costas continuam retas.",
      "Os ombros sobem → ombros baixos antes de puxar.",
      "Leva o cotovelo muito pra trás do corpo e o ombro rola pra frente → pare com o cotovelo na linha do tronco.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 1 segundo lá atrás em toda repetição.",
    },
  },

  "i-remada-unilateral-polia": {
    praQueServe:
      "Remada com um braço de cada vez, na polia, pra quando a remada baixa estiver ocupada. Mesmo trabalho de meio das costas, escápula e postura, e cada lado puxa a própria parte, sem o lado mais forte compensar.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia logo abaixo da altura do peito, com o pegador de uma mão (alça). Peso no pino da pilha. Fique de frente pra polia, a uma distância em que o braço fica esticado com a pilha um pouco levantada.",
    passos: [
      "De frente pra polia, segure a alça com uma mão, braço esticado. O pé do lado contrário vai um passo à frente e a mão livre apoia no joelho da frente.",
      "Tronco firme e um pouco inclinado pra frente, barriga firme e ombros baixos.",
      "Puxe a alça até o lado da parte de baixo do peito, levando a escápula pra trás e pra baixo, na direção da outra. O cotovelo vai perto do corpo, sem colar, a uns 30 a 45° do tronco.",
      "Pare quando o cotovelo chegar na linha do tronco e segure um instante, com a escápula apertada. Não leve o cotovelo lá pra trás do corpo.",
      "Volte devagar até o braço esticar, deixando o ombro ir um pouco pra frente. Termine um lado e troque.",
    ],
    praRenderMais: "Comece cada repetição pela escápula: primeiro ela vai pra trás e pra baixo, depois o braço dobra. Volte devagar, deixando a escápula abrir.",
    comoSaberSeEstaCerto: "Você sente o meio das costas do lado que puxa, embaixo da escápula. O tronco não gira e o ombro não sobe.",
    errosComuns: [
      "Gira o tronco pra puxar → tire peso e mantenha o peito virado pra polia.",
      "O cotovelo abre até a altura do ombro → ele fica a uns 30 a 45° do tronco.",
      "Leva o cotovelo muito pra trás do corpo e o ombro rola pra frente → pare com o cotovelo na linha do tronco.",
      "O ombro sobe em direção à orelha → desça o ombro antes de cada repetição.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 1 segundo lá atrás em toda repetição.",
    },
  },

  "i-extensao-lombar-45": {
    praQueServe:
      "Fortalece os músculos dos dois lados da coluna, na lombar, junto com o bumbum. É o que segura a postura em pé e desenha o sulco da lombar, sem crescer ombro nem braço.",
    quanto: QUANTO_CORPO,
    ajusteAparelho:
      "Ajuste a almofada da frente pra que a borda de cima dela fique logo abaixo do osso do quadril: a dobra acontece no quadril, não na barriga. Calcanhares presos embaixo do rolo de trás.",
    passos: [
      "Suba no banco com os calcanhares presos no rolo e o quadril apoiado na almofada, corpo reto, em linha com as pernas.",
      "Cruze os braços no peito. Barriga firme e queixo levemente pra baixo, olhando pro chão.",
      "Desça o tronco devagar, dobrando no quadril, com as costas retas, até sentir a parte de trás da coxa esticar.",
      "Suba apertando o bumbum e a lombar até o corpo ficar em linha reta de novo, da cabeça ao calcanhar.",
      "Pare na linha do corpo, sem passar pra trás, e desça de novo.",
    ],
    praRenderMais: "Suba devagar e segure um instante na linha reta, apertando a lombar e o bumbum juntos. Sem peso na mão: aqui o que rende é controle, não carga.",
    comoSaberSeEstaCerto: "Você sente a lombar dos dois lados da coluna e o bumbum trabalhando. Não dói, só cansa.",
    errosComuns: [
      "Passa da linha do corpo e arqueia a lombar lá em cima → pare quando o corpo ficar reto.",
      "Sobe no embalo → suba contando até dois e desça contando até dois.",
      "Levanta a cabeça pra olhar pra frente → olhe pro chão, pescoço na linha das costas.",
      "Almofada alta demais, na barriga, e o movimento fica curto → desça a almofada até ficar abaixo do osso do quadril.",
    ],
    adaptar: {
      maisFacil: "Movimento mais curto, descendo só até a metade, com as mãos ao lado do corpo.",
      maisDificil: "Mãos encostadas atrás da cabeça, sem puxar o pescoço, ou segure 2 segundos na linha reta.",
    },
  },

  "i-extensao-lombar-chao": {
    praQueServe:
      "A extensão lombar deitada de barriga pra baixo no colchonete, pra quando o banco 45° estiver ocupado. Mesmo trabalho dos músculos ao lado da coluna, que seguram a postura e desenham o sulco da lombar.",
    quanto: QUANTO_CORPO,
    passos: [
      "Deite de barriga pra baixo num colchonete, pernas esticadas, a ponta dos pés no chão.",
      "Mãos ao lado da cabeça, cotovelos abertos e encostados no chão. Testa encostada no colchonete.",
      "Aperte o bumbum e firme a barriga.",
      "Levante o peito e os cotovelos do chão, devagar, só alguns dedos, olhando pro chão.",
      "Segure um instante lá em cima e desça devagar até encostar a testa de novo.",
    ],
    praRenderMais: "Pense em ficar comprida, alongando a cabeça pra frente, em vez de subir alto. Subir pouco e com o bumbum apertado rende mais.",
    comoSaberSeEstaCerto: "Você sente a lombar dos dois lados da coluna e o meio das costas. O pescoço fica solto e não dói nada.",
    errosComuns: [
      "Sobe alto e dobra a lombar → suba só alguns dedos.",
      "Joga a cabeça pra trás pra olhar pra frente → olhe pro chão, pescoço na linha das costas.",
      "Sobe no embalo → suba contando até dois.",
    ],
    adaptar: {
      maisFacil: "Mãos ao lado do corpo, no chão, e levante só o peito.",
      maisDificil: "Braços esticados pra frente, como quem voa, e segure 2 segundos lá em cima.",
    },
  },

  "i-remada-unilateral-halter": {
    praQueServe:
      "Remada com halter, um braço de cada vez, apoiada no banco. Mesmo trabalho de meio das costas e escápula. Fica por último na Fundação porque é peso livre; vira preferida na Construção.",
    quanto: QUANTO,
    passos: [
      "Apoie o joelho e a mão do mesmo lado num banco reto. O outro pé fica no chão, um pouco afastado.",
      "Costas retas, quase paralelas ao chão, e barriga firme.",
      "Segure o halter com a mão livre, braço esticado embaixo do ombro, palma virada pro corpo.",
      "Puxe o halter em direção à parte de baixo do peito, levando a escápula pra trás, na direção da coluna. O cotovelo sobe perto do corpo, sem colar, a uns 30 a 45° do tronco.",
      "Pare quando o cotovelo chegar na linha do tronco, sem passar dela, e aperte a escápula por um instante.",
      "Desça devagar até o braço esticar. Termine um lado e troque.",
    ],
    praRenderMais: "Comece cada repetição pela escápula, não pelo braço: o braço só termina o caminho. Assim o trabalho fica no meio das costas.",
    comoSaberSeEstaCerto: "Você sente as costas do lado que puxa, embaixo da escápula. O tronco não gira.",
    errosComuns: [
      "Gira o tronco pra subir o halter → tire peso e mantenha o peito virado pro chão.",
      "Arredonda as costas → apoie melhor a mão no banco e firme a barriga.",
      "O ombro sobe em direção à orelha → ombro baixo, cotovelo pra trás.",
    ],
    adaptar: {
      maisFacil: "Halter mais leve e movimento mais curto.",
      maisDificil: "Halter mais pesado ou desça contando até três.",
    },
  },

  "i-supino-inclinado-maquina": {
    praQueServe:
      "Trabalha a parte de cima do peito, que dá volume logo abaixo da clavícula e deixa o colo mais cheio. A máquina guia o caminho e você não precisa equilibrar peso nenhum.",
    quanto: QUANTO,
    ajusteAparelho:
      "Ajuste o banco pra que as alças fiquem na altura do alto do peito, um pouco abaixo da clavícula. Costas inteiras no encosto. Peso no pino da pilha ou em anilhas, conforme a máquina.",
    passos: [
      "Sente com as costas e a cabeça encostadas, pés firmes no chão.",
      "Segure as alças com os punhos retos, alinhados com o antebraço.",
      "Abaixe os ombros e junte um pouco as escápulas, como quem estufa o peito de leve.",
      "Empurre as alças pra frente e pra cima até quase esticar os braços, sem travar o cotovelo.",
      "Volte devagar até sentir o peito esticar, sem deixar a pilha bater.",
    ],
    praRenderMais: "Mantenha as escápulas juntas e o peito alto o tempo todo. Pense em juntar as mãos uma na outra enquanto empurra.",
    comoSaberSeEstaCerto: "Você sente a parte de cima do peito, perto da clavícula. A frente do ombro ajuda, mas não queima mais que o peito.",
    errosComuns: [
      "Os ombros sobem e vão pra frente → desça os ombros e junte as escápulas antes de empurrar.",
      "Tira as costas do encosto pra empurrar → tire peso.",
      "Trava o cotovelo lá na frente → pare um pouco antes de esticar tudo.",
      "Sente só o ombro → suba o banco até as alças ficarem logo abaixo da clavícula e junte mais as escápulas.",
    ],
    adaptar: {
      maisFacil: "Menos peso e volta mais curta.",
      maisDificil: "Suba o peso ou volte contando até três.",
    },
    praVoces:
      "Peito de cima e escápulas firmes seguram o seu peso nos braços por muito tempo sem o ombro cansar: perto, cara a cara, pelo tempo que vocês quiserem.",
  },

  "i-supino-inclinado-halteres": {
    praQueServe:
      "O mesmo trabalho de peito de cima, com halteres no banco inclinado. Fica por último na Fundação porque pede equilíbrio; vira preferido na Construção.",
    quanto: QUANTO,
    passos: [
      "Ajuste o banco num ângulo baixo de inclinação, o primeiro ou segundo furo acima do reto.",
      "Sente com um halter em pé em cima de cada coxa e deite levando os halteres junto, já na altura do peito.",
      "Pés firmes no chão, ombros baixos e escápulas juntas.",
      "Empurre os halteres pra cima até quase esticar os braços, um aproximando do outro.",
      "Desça devagar até os cotovelos chegarem na altura do banco, abertos num ângulo médio, nem colados nem em linha com o ombro.",
      "No fim, traga os halteres de volta pras coxas antes de sentar.",
    ],
    praRenderMais: "Desça devagar e sinta o peito esticar embaixo. As escápulas ficam juntas a série inteira.",
    comoSaberSeEstaCerto: "Você sente a parte de cima do peito. Os halteres sobem e descem iguais dos dois lados.",
    errosComuns: [
      "Os cotovelos abrem em linha com o ombro → feche um pouco, num ângulo médio.",
      "Os halteres balançam → halter mais leve e descida mais lenta.",
      "Banco inclinado demais e só o ombro trabalha → baixe um furo.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves e descida mais curta.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
    praVoces:
      "Peito de cima e escápulas firmes seguram o seu peso nos braços por muito tempo sem o ombro cansar: perto, cara a cara, pelo tempo que vocês quiserem.",
  },

  "i-crucifixo-polia-baixo": {
    praQueServe:
      "Crucifixo com as polias embaixo, juntando as mãos pra cima, na altura do queixo. Isola a parte de cima do peito, sem o ombro e o braço tomarem o trabalho.",
    quanto: QUANTO,
    ajusteAparelho:
      "As duas polias na posição mais baixa, com o pegador de uma mão em cada. Peso igual dos dois lados, no pino. Fique no meio, um passo à frente da linha das polias.",
    passos: [
      "Segure um pegador em cada mão e dê um passo à frente, um pé um pouco à frente do outro pra ter equilíbrio.",
      "Braços abertos e baixos, ao lado do quadril, palmas viradas pra frente, cotovelos levemente dobrados.",
      "Firme a barriga, ombros baixos e peito alto.",
      "Leve as mãos pra frente e pra cima, num arco, até se encontrarem na altura do queixo.",
      "Aperte o peito lá em cima por um instante e volte devagar pelo mesmo arco.",
    ],
    praRenderMais: "O cotovelo fica com a mesma dobra o movimento inteiro: é um abraço, não um empurrão. Pense em levar a parte de dentro do braço em direção ao queixo.",
    comoSaberSeEstaCerto: "Você sente a parte de cima do peito, perto da clavícula, apertando quando as mãos se encontram.",
    errosComuns: [
      "Dobra e estica o cotovelo, virando um empurrão → trave a dobra do cotovelo e tire peso.",
      "Os ombros sobem → ombros baixos antes de começar.",
      "Inclina o tronco pra trás → firme a barriga e dê o passo à frente um pouco menor.",
    ],
    adaptar: {
      maisFacil: "Menos peso e arco mais curto.",
      maisDificil: "Suba o peso ou segure 1 segundo lá em cima.",
    },
  },

  "i-crucifixo-inclinado-halteres": {
    praQueServe:
      "O mesmo crucifixo de peito de cima, deitada no banco inclinado com halteres. Fica por último na Fundação porque é peso livre; vira preferido na Construção.",
    quanto: QUANTO,
    passos: [
      "Ajuste o banco num ângulo baixo de inclinação, o primeiro ou segundo furo acima do reto.",
      "Deite com um halter em cada mão, braços esticados acima do peito, palmas viradas uma pra outra.",
      "Dobre levemente os cotovelos e mantenha essa dobra o movimento inteiro.",
      "Abra os braços num arco, devagar, até sentir o peito esticar, com os cotovelos na altura do banco.",
      "Feche pelo mesmo arco, como num abraço, até os halteres quase se tocarem em cima do peito.",
    ],
    praRenderMais: "A descida é onde o peito trabalha: desça devagar e pare quando sentir esticar, não quando o cotovelo descer tudo o que dá.",
    comoSaberSeEstaCerto: "Você sente o peito esticar embaixo e apertar em cima. O ombro não dói.",
    errosComuns: [
      "Desce demais e sente o ombro → pare na altura do banco.",
      "Dobra e estica o cotovelo, virando supino → trave a dobra e tire peso.",
      "Halter pesado demais → crucifixo é exercício de peso leve.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves e arco mais curto.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
  },

  "i-face-pull": {
    praQueServe:
      "Fortalece a parte de trás do ombro e o alto das costas. Puxa o ombro pra trás e tira a postura curvada de quem passa o dia no computador, sem alargar o ombro visto de frente.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia mais ou menos na altura da testa, com a corda (o pegador de duas pontas). Peso no pino da pilha; aqui o peso é leve. Fique de frente pra máquina, a um passo e meio dela.",
    passos: [
      "Segure uma ponta da corda em cada mão, palmas viradas uma pra outra e polegares apontando pra trás, e dê um passo e meio pra trás até o cabo ficar esticado.",
      "Fique em pé, um pé um pouco à frente do outro, barriga firme e ombros baixos.",
      "Puxe a corda em direção à testa, abrindo as mãos pros lados da cabeça e levando os cotovelos pra trás e pra fora.",
      "No fim, gire os braços pra trás até os punhos ficarem ao lado das orelhas e os cotovelos na altura dos ombros, como quem mostra os músculos. Segure um instante.",
      "Volte devagar até os braços esticarem.",
    ],
    praRenderMais: "Pense em separar as pontas da corda, não só em puxar. Peso leve e movimento limpo rendem mais que peso alto.",
    comoSaberSeEstaCerto: "Você sente a parte de trás do ombro e entre as escápulas. O pescoço fica solto.",
    errosComuns: [
      "Joga o tronco pra trás pra puxar → tire peso.",
      "Os ombros sobem em direção às orelhas → ombros baixos antes de puxar.",
      "Puxa pro peito em vez da testa → suba a polia ou puxe mais alto.",
    ],
    adaptar: {
      maisFacil: "Menos peso.",
      maisDificil: "Suba o peso ou segure 2 segundos lá atrás.",
    },
  },

  "i-crucifixo-inverso-polia": {
    praQueServe:
      "Abre os braços pra trás puxando os cabos cruzados. Fortalece a parte de trás do ombro, que puxa o ombro pra trás e melhora a postura, sem alargar o ombro visto de frente.",
    quanto: QUANTO,
    ajusteAparelho:
      "As duas polias na altura do ombro, com o pegador de uma mão em cada (ou segurando a ponta do cabo). Peso igual dos dois lados, no pino, e leve. Fique no meio, entre as polias.",
    passos: [
      "Cruze os cabos: a mão direita segura o cabo da polia da esquerda, e a esquerda, o da direita.",
      "Dê um passo pra trás até os cabos ficarem esticados, braços na frente do peito, cotovelos levemente dobrados.",
      "Barriga firme e ombros baixos.",
      "Abra os braços pros lados e pra trás, na altura do ombro, até ficarem em linha com o corpo.",
      "Segure um instante e volte devagar, cruzando os braços na frente.",
    ],
    praRenderMais: "Pense em empurrar as mãos pra longe, pros lados, e não em juntar as escápulas: assim quem trabalha é a parte de trás do ombro.",
    comoSaberSeEstaCerto: "Você sente a parte de trás do ombro queimando. O pescoço fica solto.",
    errosComuns: [
      "Os ombros sobem → tire peso e desça os ombros.",
      "Dobra e estica o cotovelo → mantenha a mesma dobra o movimento inteiro.",
      "Usa o embalo do tronco → peso mais leve e volta devagar.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos aberta.",
    },
  },

  "i-crucifixo-inverso-maquina": {
    praQueServe:
      "O voador ao contrário: sentada de frente pro encosto, abrindo os braços pra trás. Fortalece a parte de trás do ombro, com o peito apoiado e sem equilíbrio pra cuidar.",
    quanto: QUANTO,
    ajusteAparelho:
      "Gire as alças pra posição de trás (a alavanca costuma ficar em cima da máquina). Banco na altura em que as alças ficam na linha dos ombros. Peso no pino da pilha, leve.",
    passos: [
      "Sente de frente pro encosto, com o peito apoiado nele e os pés firmes.",
      "Segure as alças com os braços esticados na frente, na altura do ombro, cotovelos levemente dobrados.",
      "Abra os braços pra trás num arco até ficarem em linha com o corpo.",
      "Segure um instante e volte devagar, sem deixar a pilha bater.",
    ],
    praRenderMais: "Pense em empurrar as mãos pra longe, pros lados, e não em juntar as escápulas: assim quem trabalha é a parte de trás do ombro.",
    comoSaberSeEstaCerto: "Você sente a parte de trás do ombro. O peito fica colado no encosto.",
    errosComuns: [
      "Tira o peito do encosto → tire peso.",
      "Os ombros sobem → ombros baixos antes de abrir.",
      "Volta largando o peso → controle a volta.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou segure 2 segundos aberta.",
    },
  },

  "i-pallof-polia": {
    praQueServe:
      "Ensina a barriga a não deixar o tronco girar enquanto o cabo puxa pro lado. Firma a barriga por dentro, sem engrossar a cintura, e protege a lombar no hip thrust e no leg press.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia na altura do peito, com o pegador de uma mão. Peso no pino da pilha, leve. Fique de lado pra máquina, a um passo e meio dela, com o cabo esticado.",
    passos: [
      "De lado pra polia, segure o pegador com as duas mãos, junto ao peito.",
      "Pés na largura do quadril, joelhos levemente dobrados, barriga firme como quem segura uma tosse.",
      "Empurre as mãos pra frente até esticar os braços, sem deixar o tronco girar pra máquina.",
      "Segure um instante com os braços esticados e volte as mãos devagar pro peito.",
      "Termine um lado, vire de lado pro outro e troque.",
    ],
    praRenderMais: "Quanto mais longe as mãos, mais difícil. Se o tronco não gira nem um pouco, dê meio passo pra longe da máquina.",
    comoSaberSeEstaCerto: "Você sente a barriga inteira firme, sem o tronco girar. O tronco e o quadril ficam virados pra frente.",
    errosComuns: [
      "O tronco gira pra máquina → tire peso ou chegue mais perto.",
      "Prende a respiração → respire curto, sem soltar a barriga.",
      "Os ombros sobem → ombros baixos e braços na altura do peito.",
    ],
    adaptar: {
      maisFacil: "Menos peso ou mais perto da máquina.",
      maisDificil: "Suba o peso ou segure 2 segundos com os braços esticados.",
    },
  },

  "i-elevacao-quadril-prancha-lateral": {
    praQueServe:
      "Deitada de lado, apoiada no antebraço, você sobe e desce o quadril. Trabalha a lateral da barriga e do quadril, sem peso e sem aparelho, pra quando a polia estiver ocupada.",
    quanto: QUANTO_CORPO,
    passos: [
      "Deite de lado num colchonete, apoiada no antebraço, cotovelo embaixo do ombro.",
      "Dobre os joelhos, um em cima do outro, com os pés pra trás. O quadril começa encostado no chão.",
      "Firme a barriga e suba o quadril até o corpo ficar reto do ombro ao joelho.",
      "Segure 1 segundo e desça devagar até o quadril quase encostar no chão.",
      "Termine um lado e troque.",
    ],
    praRenderMais: "Suba empurrando o chão com o antebraço e o joelho, e pense em levar o quadril pro teto, sem girar pra frente nem pra trás.",
    comoSaberSeEstaCerto: "Você sente a lateral da barriga e o lado do quadril, do lado que fica embaixo. O ombro de apoio não dói.",
    errosComuns: [
      "O quadril vai pra trás e o corpo dobra → mantenha o corpo reto, como se estivesse entre duas paredes.",
      "O ombro de apoio afunda → empurre o chão com o antebraço.",
      "Desce largando → desça contando até dois.",
    ],
    adaptar: {
      maisFacil: "Movimento mais curto, subindo só até a metade.",
      maisDificil: "Pernas esticadas, apoiando nos pés em vez dos joelhos.",
    },
  },

  "i-dead-bug": {
    praQueServe:
      "Deitada de barriga pra cima, você estica braço e perna opostos com a lombar colada no chão. Firma a barriga por dentro, sem engrossar a cintura, e ensina a segurar a lombar quieta.",
    quanto: QUANTO_CORPO,
    passos: [
      "Deite de barriga pra cima num colchonete, braços esticados apontando pro teto.",
      "Levante as pernas com os joelhos dobrados em ângulo reto, canelas paralelas ao chão.",
      "Cole a lombar no chão: firme a barriga como quem segura uma tosse.",
      "Estique devagar o braço direito pra trás da cabeça e a perna esquerda pra frente, perto do chão, sem a lombar descolar.",
      "Volte devagar e faça o outro lado: braço esquerdo e perna direita. Cada lado conta uma repetição.",
    ],
    praRenderMais: "Solte o ar devagar enquanto estica: a barriga firma mais. Quanto mais devagar, mais difícil.",
    comoSaberSeEstaCerto: "Você sente a barriga trabalhando por baixo do umbigo. A lombar fica colada no chão o tempo todo.",
    errosComuns: [
      "A lombar descola do chão → estique menos a perna, deixando o pé mais alto.",
      "Faz rápido → conte até três pra esticar.",
      "Prende a respiração → solte o ar enquanto estica.",
    ],
    adaptar: {
      maisFacil: "Mexa só as pernas, com os braços parados apontando pro teto.",
      maisDificil: "Segure um halter leve com as duas mãos, braços parados, enquanto mexe as pernas.",
    },
  },

  "i-perdigueiro": {
    praQueServe:
      "De quatro apoios, você estica braço e perna opostos. Firma a barriga e a lombar e ainda acorda o glúteo da perna que estica, sem aparelho.",
    quanto: QUANTO_CORPO,
    passos: [
      "Fique de quatro num colchonete: mãos embaixo dos ombros, joelhos embaixo do quadril.",
      "Costas retas e barriga firme, como se tivesse um copo d'água em cima da lombar.",
      "Estique devagar o braço direito pra frente e a perna esquerda pra trás, até ficarem na linha do corpo.",
      "Segure 1 segundo, apertando o bumbum da perna esticada, e volte devagar.",
      "Faça o outro lado: braço esquerdo e perna direita. Cada lado conta uma repetição.",
    ],
    praRenderMais: "Pense em empurrar o calcanhar pra trás e a mão pra frente, ficando comprida, em vez de subir a perna.",
    comoSaberSeEstaCerto: "Você sente a barriga, a lombar firme e o bumbum da perna esticada. O quadril não gira.",
    errosComuns: [
      "Sobe a perna acima da linha do corpo e arqueia a lombar → pare na linha do corpo.",
      "O quadril gira pro lado da perna que sobe → movimento mais curto e mais devagar.",
      "Faz rápido → segure lá em cima antes de voltar.",
    ],
    adaptar: {
      maisFacil: "Mexa só as pernas, uma de cada vez, com as duas mãos no chão.",
      maisDificil: "Antes de voltar, encoste o cotovelo no joelho embaixo da barriga e estique de novo.",
    },
  },
};
