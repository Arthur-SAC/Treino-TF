import type { Id, Instrucao } from "@/catalogo/tipos";

// Como medir, pra quem nunca mediu. O texto vem da folha de medição que ela já revisou.
// Número que sobe ou desce é só número: nenhum texto daqui julga.

const DUAS_MEDIDAS = "2 medidas. Se a diferença passar de 0,5 cm, meça a 3ª e anote a do meio. Se não passar, anote a segunda.";
const NA_EXPIRACAO = "Meça no fim de uma expiração normal, sem prender o ar nem encolher.";
const FITA_CERTA = "No espelho, a fita está reta e paralela ao chão em toda a volta, encostada sem afundar a pele.";
const ERROS_DA_FITA = ["Fita torta (mais alta atrás).", "Apertar até afundar a pele.", "Encolher a barriga ou prender o ar."];
// Braço e coxa: a fita dá a volta no membro, em ângulo reto com ele, e não com o chão. Respiração não mexe no número.
const MEMBRO_SOLTO = "Meça com o músculo solto, sem contrair, e leia logo depois de relaxar.";
const FITA_CERTA_MEMBRO = "A fita dá a volta reta, em ângulo reto com o membro (como um anel), encostada sem afundar a pele.";
const ERROS_DA_FITA_MEMBRO = ["Fita inclinada na volta.", "Apertar até afundar a pele."];

const COM_AJUDA = "Peça pra sua noiva segurar a fita atrás e conferir se ela está reta.";
/** Como achar o mesmo ponto no mês seguinte; `referencia` é um lugar do corpo que não muda, perto da medida. */
const repetirOPonto = (referencia: string) =>
  `Marque o ponto com caneta de olho e anote ${referencia}. No próximo mês, meça no mesmo lugar.`;

/** Instrução de uma medida da fita: o ponto e a adaptação são próprios; as regras são as do tronco, ou as do membro (braço e coxa). */
const daFita = (praQueServe: string, passos: string[], errosProprios: string[], maisDificil: string, maisFacil = COM_AJUDA, membro = false): Instrucao => ({
  praQueServe,
  quanto: DUAS_MEDIDAS,
  passos,
  praRenderMais: membro ? MEMBRO_SOLTO : NA_EXPIRACAO,
  comoSaberSeEstaCerto: membro ? FITA_CERTA_MEMBRO : FITA_CERTA,
  errosComuns: [...errosProprios, ...(membro ? ERROS_DA_FITA_MEMBRO : ERROS_DA_FITA)],
  adaptar: { maisFacil, maisDificil },
});

// No desenho ela está de frente: o lado esquerdo aparece à direita de quem olha.
const coxa = (lado: "esquerda" | "direita", noDesenho: "esquerda" | "direita"): Instrucao =>
  daFita(
    `Acompanhar a grossura da coxa ${lado}, onde o treino de perna aparece. Medir as duas mostra se uma cresce mais que a outra.`,
    [
      `É a coxa da sua ${lado}. No desenho, que está de frente pra você, ela aparece à ${noDesenho}.`,
      "Fique em pé, com o peso igual nas duas pernas.",
      "Passe a fita na parte mais grossa, logo abaixo da dobra do bumbum.",
    ],
    ["Jogar o peso numa perna só."],
    repetirOPonto("quantos centímetros ele fica acima do osso do joelho"),
    COM_AJUDA,
    true,
  );

const braco = (lado: "esquerdo" | "direito", sua: "esquerda" | "direita", noDesenho: "esquerda" | "direita"): Instrucao =>
  daFita(
    `Acompanhar a volta do braço ${lado}. Medir os dois mostra a diferença entre eles.`,
    [
      `É o braço da sua ${sua}. No desenho, que está de frente pra você, ele aparece à ${noDesenho}.`,
      "Deixe o braço solto e relaxado ao lado do corpo, sem contrair.",
      "Passe a fita no meio, entre o ombro e o cotovelo.",
      "Sozinha, segure as pontas da fita com a outra mão e relaxe o braço de novo antes de ler.",
    ],
    ["Contrair o braço na hora de ler."],
    repetirOPonto("quantos dedos ele fica acima da dobra do cotovelo"),
    "Peça pra sua noiva passar a fita e ler o número, com o seu braço solto.",
    true,
  );

export const INSTRUCOES_MEDIDAS: Record<Id, Instrucao> = {
  "i-medir-peso": {
    praQueServe: "Acompanhar a tendência do peso ao longo das semanas. Junto com a cintura, é ela que mostra o ritmo.",
    quanto: "1 pesagem, toda semana, no mesmo dia.",
    ajusteAparelho: "Balança no piso duro, fora do tapete, no mesmo lugar de sempre.",
    passos: [
      "Pese logo cedo, depois do banheiro e antes de água, café ou comida.",
      "Fique sem roupa ou só com a roupa de baixo.",
      "Pise com os pés no centro da balança e fique parada até o número firmar.",
      "Anote com uma casa decimal.",
    ],
    praRenderMais:
      "Mesmo dia, mesma hora e mesmo lugar. O que vale é a tendência de semanas, não uma pesagem: água, sal e intestino mexem no número de um dia pro outro.",
    comoSaberSeEstaCerto: "O número firma com você parada e, se você descer e subir de novo, dá o mesmo.",
    errosComuns: ["Pesar depois de água ou café.", "Mudar a balança de lugar.", "Pesar de roupa."],
    adaptar: {
      maisFacil: "Deixe a balança no lugar na noite anterior: de manhã é só subir.",
      maisDificil: "Pese 2 vezes seguidas. Se der diferença, suba a 3ª vez e anote o número que se repetir.",
    },
  },

  "i-medir-pescoco": daFita("Acompanhar a volta do pescoço. Junto com a cintura, ela ajuda a estimar quanto do peso é gordura.", [
    "Fique em pé, olhando pra frente, com a cabeça reta.",
    "Passe a fita no meio do pescoço, na parte mais fina, entre o queixo e a covinha entre as clavículas.",
  ], ["Levantar ou abaixar o queixo pra ler a fita."], repetirOPonto("quantos dedos ele fica acima da covinha entre as clavículas")),

  "i-medir-ombro": daFita("Acompanhar a volta dos ombros: mostra se o treino de cima está trabalhando costas e postura sem alargar o ombro.", [
    "Fique em pé, com os braços soltos ao lado do corpo.",
    "Dê a volta inteira nos ombros, na parte mais larga, com a fita por cima dos deltoides (o músculo que arredonda o ombro).",
  ], ["Levantar os ombros ou abrir os braços."],
    repetirOPonto("quantos dedos ele fica abaixo da ponta do osso do ombro"),
    "Essa sai melhor com ajuda: peça pra sua noiva passar a fita e ler. Sozinha, passe a fita, cruze as pontas na frente, solte os ombros e os braços e só então leia."),

  "i-medir-busto": daFita("Acompanhar a volta do peito no ponto mais cheio. A diferença entre ela e o sob-busto é o volume do peito.", [
    "Fique em pé, com os braços soltos.",
    "Passe a fita na parte mais projetada do peito.",
  ], ["Estufar o peito."], repetirOPonto("quantos dedos ele fica abaixo da covinha entre as clavículas")),

  "i-medir-sob-busto": daFita("Acompanhar a volta das costelas. A diferença entre o busto e ela é o volume do peito.", [
    "Fique em pé, com os braços soltos.",
    "Passe a fita logo abaixo do peito, na linha onde ele termina.",
  ], ["Descer demais e medir a barriga."], repetirOPonto("quantos dedos ele fica acima ou abaixo da ponta de baixo do osso do meio do peito")),

  // Sempre no meio do caminho entre os ossos: o "ponto mais fino" e o umbigo mudam de lugar quando a barriga
  // diminui, e esta é a medida que decide a fase. Osso não muda.
  "i-medir-cintura-fina": daFita("Acompanhar a cintura entre a costela e o quadril. É a medida que conta pra fase e pra proporção entre cintura e quadril.", [
    "Com os dedos na lateral do corpo, ache a última costela e, mais embaixo, o topo do osso do quadril.",
    "Marque com caneta de olho o meio do caminho entre os dois, dos dois lados.",
    "Passe a fita por cima das duas marcas, reta em toda a volta.",
  ], ["Procurar o ponto mais fino: ele muda de lugar quando a barriga diminui.", "Medir na altura do umbigo: essa é a próxima medida."],
    "Todo mês, ache de novo a última costela e o osso do quadril e marque o meio. Não use o umbigo como guia: ele desce quando a barriga diminui."),

  "i-medir-cintura-umbigo": daFita("Acompanhar a barriga na altura do umbigo, que muda num ritmo próprio, separado do da cintura fina.", [
    "Fique em pé, com a barriga solta.",
    "Passe a fita exatamente por cima do umbigo.",
  ], [], "O umbigo já marca a altura na frente. Com caneta de olho, marque a mesma altura nos lados, conferindo no espelho, e passe a fita por cima das marcas."),

  "i-medir-quadril": daFita("Acompanhar a volta do quadril: é onde o treino de glúteo aparece na fita.", [
    "Fique em pé, com os pés juntos.",
    "Olhe de lado no espelho e ache a parte mais saliente do bumbum.",
    "Passe a fita nessa altura, reta em toda a volta.",
  ], ["Empinar ou contrair o bumbum.", "Medir com os pés afastados."], repetirOPonto("quantos dedos ele fica abaixo do osso do quadril")),

  "i-medir-coxa-e": coxa("esquerda", "direita"),
  "i-medir-coxa-d": coxa("direita", "esquerda"),
  "i-medir-braco-e": braco("esquerdo", "esquerda", "direita"),
  "i-medir-braco-d": braco("direito", "direita", "esquerda"),

  "i-medir-fotos": {
    praQueServe: "Ver o que a fita não mostra: forma e postura mudam mesmo quando o número fica igual.",
    quanto: "3 fotos: frente, lado e costas.",
    // O timer mora aqui, e não num passo: é ajuste do celular, não uma espera com cronômetro.
    ajusteAparelho: "Celular apoiado na altura do umbigo, a 2 ou 3 metros de você, com o timer em 10 s.",
    passos: [
      "Escolha uma parede lisa e a luz do dia, sem contraluz: nada de janela atrás de você.",
      "Fique em pé, relaxada, com os braços um pouco afastados do corpo. Não encolha a barriga nem empine.",
      "Tire a de frente, a de lado e a de costas. Na de lado, é sempre o seu lado esquerdo virado pro celular.",
      "Marque no chão, com uma fita ou um chinelo, onde você ficou e onde estava o celular.",
      "Se tirou pela câmera do celular, apague da galeria depois de pôr aqui: o Google Fotos copia pra nuvem.",
    ],
    praRenderMais: "Mesmas marcas no chão, mesma luz e a mesma roupa de baixo justa (ou o mesmo biquíni): as próximas fotos saem iguais, e aí dá pra comparar.",
    comoSaberSeEstaCerto: "O corpo aparece inteiro, da cabeça aos pés, com o contorno nítido contra a parede.",
    errosComuns: ["Encolher a barriga ou empinar.", "Janela atrás de você.", "Celular inclinado, alto ou baixo demais.", "Trocar o lado de um mês pro outro."],
    adaptar: {
      maisFacil: "Peça pra sua noiva tirar as fotos, parada na marca do celular.",
      maisDificil: "Faça sempre na mesma hora do dia, antes do café, com a mesma parede e a mesma luz.",
    },
  },

  "i-medir-fita": {
    praQueServe: "Fazer toda medida do mesmo jeito. Só assim a diferença entre dois meses é do corpo, e não da fita.",
    quanto: DUAS_MEDIDAS,
    ajusteAparelho: "Fita métrica de costura, a flexível. Trena de metal não serve.",
    passos: [
      "No tronco, deixe a fita reta e paralela ao chão. Confira no espelho.",
      "No braço e na coxa, a fita dá a volta em ângulo reto com o membro, como um anel.",
      "Encoste sem apertar: ela não pode afundar a pele.",
      "No tronco, meça no fim de uma expiração normal, sem prender o ar nem encolher.",
      "Nas medidas de um lado só, faça os dois lados.",
    ],
    praRenderMais: "Meça logo cedo, depois da balança e das fotos, antes de água, café ou comida.",
    comoSaberSeEstaCerto: FITA_CERTA,
    errosComuns: ERROS_DA_FITA,
    adaptar: {
      maisFacil: "Peça pra sua noiva segurar a fita atrás e ler o número.",
      maisDificil: "Marque cada ponto com caneta de olho antes de passar a fita.",
    },
  },
};
