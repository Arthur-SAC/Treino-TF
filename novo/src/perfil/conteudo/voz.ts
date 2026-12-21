import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { VOZ_HZ, VOZ_MIN_DIA } from "../objetivo/metas";

// Fatia da voz (E6, Task 21).
//
// - O hormônio não muda a voz: é treino (OBJETIVO §3). Decisão dela, 2026-12-21: JÁ NA FUNDAÇÃO, em todas as fases
//   (antes era só da Construção em diante). Passar pesa na prioridade (OBJETIVO §1).
// - Onde: no carro parado, vidro fechado, logo depois do lanche de antes do treino e antes de sair pra academia
//   (decisão dela, 2026-12-21): no carro, onde há privacidade. Nunca dirigindo com o medidor na mão.
// - Doses de VOZ_MIN_DIA: aquecer (2 min) e cantarolar no tom com o medidor (3 min) de segunda a quinta; ler em voz
//   alta (5 min) na segunda e na quarta. 4 dias marcados pra um N2 de 3 por semana: um dia ruim não derruba a semana.
// - O tom é só uma parte. O que a pesquisa liga à voz lida como feminina: tom, ressonância (o tamanho do "tubo" da
//   boca e da garganta), peso (quanto as pregas vocais batem com força) e entonação. Os guias ensinam ressonância e
//   peso, e a passagem da leitura pra conversa.
// - Seguro: nada de apertar a garganta nem de falsete prolongado; parar com dor ou rouquidão; água por causa do calor.
//   Fono especializada recomendada (SUS ou clínica-escola costumam sair mais barato), sem nomear o lugar.
// - A faixa do medidor vem de VOZ_HZ por template; nenhum número da faixa escrito à mão.
// - O sussurro e os sons do app antigo não viraram exercício (sussurro longo cansa a voz); o que servia pra vocês
//   duas virou o praVoces do guia da conversa.
// - Fontes (links no relatório da tarefa): Leyns et al., Int J Transgend Health 2023 (programa de feminização, prática
//   em casa ~10 min 2×/dia, ganhos em tom e ressonância); Oates et al., JSLHR 2023 (efeito positivo, evidência ainda
//   fraca, sem programa padrão); Leung, Oates e Chan, JSLHR 2018 (tom, ressonância, intensidade, articulação e
//   entonação ligados à percepção de gênero; soprosidade com resultado misto); estudos de 2024–2026 com formantes
//   (ressonância muda a percepção além do tom); WPATH SOC-8 (treino que não machuque a voz). Evidência fraca.

const SEG_A_QUI = [1, 2, 3, 4];
const SEG_QUA = [1, 3];
const [TOM_MIN, TOM_MAX] = VOZ_HZ;
const FAIXA = `${TOM_MIN} a ${TOM_MAX} Hz`;
const [MIN_CURTO, MIN_LONGO] = VOZ_MIN_DIA;
// Onde e quando, igual nos três itens (decisão dela, 2026-12-21).
const CARRO =
  "No carro parado, vidro fechado, logo depois do lanche de antes do treino e antes de dar a partida. Com o carro andando, nada de medidor nem de leitura.";

export const ITENS_VOZ: ItemRotina[] = [
  {
    id: "voz-aquecimento", nome: "Aquecer a voz", resumo: "2 min · respirar, vibrar os lábios e sirene", periodo: "depois-trabalho",
    dias: SEG_A_QUI, instrucao: "voz-aquecimento", atributo: "voz",
  },
  {
    id: "voz-tom", nome: "Cantarolar", resumo: "3 min com o medidor", periodo: "depois-trabalho", dias: SEG_A_QUI,
    instrucao: "voz-tom", atributo: "voz", alvo: { tipo: "tom" },
  },
  {
    id: "voz-leitura", nome: "Ler em voz alta", resumo: "5 min com o medidor", periodo: "depois-trabalho", dias: SEG_QUA,
    instrucao: "voz-leitura", atributo: "voz", alvo: { tipo: "tom" },
  },
];


const nome = (id: string) => ITENS_VOZ.find((i) => i.id === id)?.nome ?? id;
const AQUECER = nome("voz-aquecimento");
const CANTAROLAR = nome("voz-tom");
const LER = nome("voz-leitura");

const PARAR =
  "Dor, ardência, aperto no pescoço ou rouquidão → pare na hora e volte amanhã. Rouquidão que dura mais de duas semanas é caso de otorrino.";
const FONO =
  "Uma fonoaudióloga que trabalha com voz de pessoas trans ouve o que o medidor não ouve e corrige o que você não percebe sozinha. No SUS, o ambulatório trans costuma ter fono ou encaminhar; clínica-escola de fonoaudiologia de universidade atende de graça ou por valor baixo.";

export const INSTRUCOES_VOZ: Record<Id, Instrucao> = {
  "voz-aquecimento": {
    praQueServe:
      "Acordar a voz antes de pedir dela um tom novo. Ar que sai pela barriga e lábios vibrando deixam a voz subir sem apertar a garganta. Voz fria e forçada cansa e falha.",
    quanto: `2 min, de segunda a quinta, logo antes do item ${CANTAROLAR}: com ele, ${MIN_CURTO} min no dia, e ${MIN_LONGO} nos dias da leitura. ${CARRO}`,
    passos: [
      "Sente com as costas retas no banco do carro e uma mão na barriga.",
      "Inspire pelo nariz deixando a barriga crescer, sem subir o ombro.",
      "Solte o ar devagar em \"sss\", até onde for confortável.",
      "Repita essa respiração mais 2 vezes.",
      "Vibre os lábios soltos em \"brrr\", como um motorzinho, por 30 segundos.",
      "Com os lábios vibrando, deslize do grave pro agudo e volte, como uma sirene pequena.",
      "Faça a sirene 5 vezes, subindo só até onde a voz sai sem apertar.",
      "Termine com um \"mmm\" curto e leve, sentindo a vibração nos lábios e no nariz.",
    ],
    esperas: [{ passo: 4, segundos: 30 }],
    praRenderMais:
      "Lábios vibrando e o som passando por um canudo estreitam a saída do ar: as pregas vocais vibram com menos esforço. É o aquecimento que fonoaudiólogas mais usam. Com calor e ventilador ou ar-condicionado, a garganta seca mais: um gole de água antes ajuda.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Os lábios fazem cócegas, o som sai contínuo e a sirene sobe sem a voz quebrar nem o pescoço endurecer.",
    errosComuns: [
      "Encher o peito e subir o ombro → o ar entra pela barriga.",
      "Sirene até o grito → suba só até onde sai fácil; o teto sobe sozinho com as semanas.",
      "Pular o aquecimento no dia corrido → são 2 min, e é ele que deixa o tom sem aperto.",
      PARAR,
    ],
    adaptar: {
      maisFacil: "Se o \"brrr\" não sai, faça \"uuu\" soprando por um canudo, com a mesma sirene.",
      maisDificil: "Faça a sirene com o canudo dentro de um copo com água até a metade, fazendo bolhas leves sem parar o som.",
    },
  },

  "voz-tom": {
    praQueServe:
      `Achar e segurar o tom de fala na faixa do medidor, ${FAIXA}, sem apertar. O tom é a pista mais forte sozinha, mas não basta: tom alto com voz pesada soa como voz grave esticada. Por isso o ${CANTAROLAR} vem junto com a ressonância e a leveza do guia.`,
    quanto: `3 min, de segunda a quinta, logo depois do item ${AQUECER}, com o medidor aberto aqui no item. ${CARRO}`,
    passos: [
      "Beba um gole de água.",
      "Toque em \"Ligar microfone\".",
      "Faça \"mmm\" de boca fechada no tom em que você fala hoje e olhe o número.",
      "Suba devagar, ainda em \"mmm\", até o medidor mostrar \"no alvo\".",
      "Fique perto do começo da faixa, onde a voz sai sem esforço.",
      "Segure o \"mmm\" nesse tom por 5 segundos e descanse.",
      "Repita o \"mmm\" no alvo mais 4 vezes.",
      "Diga \"mãe\", \"meu\" e \"minha\" esticando o \"m\", no mesmo tom.",
      "Diga \"Oi, tudo bem?\" e \"Obrigada\" no tom, olhando se o fim da frase continua no alvo.",
      "Toque em \"Parar microfone\".",
    ],
    esperas: [{ passo: 5, segundos: 5 }],
    praRenderMais: `Fale um pouco acima do começo da faixa, não no topo: tom alto demais cansa e soa forçado. Num programa estudado, a prática fora da sessão era curta e todo dia; o que muda a voz é a repetição, não a força. ${FONO}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "O medidor mostra \"no alvo\" na maior parte do \"mmm\" e das palavras, a garganta fica solta e, depois dos 3 min, a voz não está cansada nem rouca.",
    errosComuns: [
      "Subir apertando a garganta → volte um pouco pra baixo e suba de novo em \"mmm\", devagar.",
      "Ir pro falsete (voz fina, soprada, que quebra) → o falsete por muito tempo cansa e não vira fala; fique na voz de fala, mais leve.",
      "Começar a frase no alvo e terminar no grave → o fim da frase cai menos.",
      "Correr atrás do número a cada instante → ele se mexe o tempo todo; olhe no fim de cada \"mmm\".",
      PARAR,
    ],
    adaptar: {
      maisFacil: "Só o \"mmm\" no alvo, 5 vezes. Já marca.",
      maisDificil: "Faça 5 perguntas e 5 respostas curtas, olhando o medidor só no fim de cada uma.",
    },
  },

  "voz-leitura": {
    praQueServe:
      `Levar o tom do ${CANTAROLAR} pra fala corrida. Sustentar \"mmm\" é fácil; segurar a voz por frases inteiras é o que faz ela virar a sua.`,
    quanto: `5 min, na segunda e na quarta, depois do item ${CANTAROLAR}, com o medidor aberto aqui no item. ${CARRO}`,
    passos: [
      "Escolha um texto curto e fácil de ler, impresso ou num livro que fica no carro: livro de RPG, notícia ou diálogo de jogo.",
      "Toque em \"Ligar microfone\".",
      `Faça um \"mmm\" no tom do ${CANTAROLAR} pra achar o ponto de partida.`,
      "Leia a primeira frase nesse tom, devagar.",
      "No fim de cada frase, confira se o medidor ainda mostra \"no alvo\".",
      "Se caiu pra \"grave\", pare, faça \"mmm\" de novo e recomece a frase.",
      "Nas perguntas, deixe a voz subir no fim; nas afirmações, desça pouco.",
      "Toque em \"Parar microfone\".",
      "Grave no celular o último parágrafo que você leu.",
      "Ouça a gravação uma vez e anote numa linha o que mudar na próxima.",
    ],
    praRenderMais:
      "Ouvir a própria gravação treina o ouvido: é ele que corrige a voz quando não há medidor. Diálogo é melhor que texto corrido porque tem pergunta, resposta e emoção, como a conversa de verdade.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Você lê um parágrafo inteiro sem cair pro grave e, na gravação, a voz soa leve, não presa na garganta.",
    errosComuns: [
      "Ler rápido → a voz cai pro hábito antigo; devagar segura o tom.",
      "Texto difícil → tropeçar nas palavras tira a atenção da voz.",
      "Ouvir a gravação procurando defeito → ache uma coisa só pra mudar.",
      PARAR,
    ],
    adaptar: {
      maisFacil: "Leia só 5 frases, com \"mmm\" antes de cada uma.",
      maisDificil: "Leia um diálogo fazendo as falas de dois personagens, as duas na voz treinada.",
    },
  },

  "voz-ressonancia": {
    titulo: "Ressonância e leveza",
    praQueServe:
      "O hormônio não muda a voz: é treino. Além do tom, duas coisas fazem a voz soar feminina: a ressonância, o som pequeno e claro de uma boca e uma garganta mais curtas, e o peso, uma voz leve em vez de batida. Este guia ensina as duas.",
    quanto: `Uns 3 min, quando quiser, antes do ${CANTAROLAR}, no mesmo carro parado. Uma vez por semana já ajuda a lembrar a sensação.`,
    passos: [
      "Engula uma vez com dois dedos de leve na frente do pescoço e sinta a garganta subir e descer.",
      "Sussurre \"u\" e depois \"i\".",
      "Note que no \"i\" o som fica mais claro e pequeno: é o lado que você quer.",
      "Ofegue leve e rápido, como um cachorro pequeno, 3 vezes, e note a garganta um pouco mais alta.",
      "Mantenha essa sensação e faça um \"mmm\" leve.",
      "Abra o \"mmm\" em \"mi, mé, má\", com o som na frente da boca e os lábios num sorriso leve.",
      "Chame \"oi!\" como quem chama alguém longe. Essa é a voz pesada.",
      "Agora diga \"oi\" como quem fala com alguém do lado, leve. Esse é o peso que você quer.",
      `Diga uma frase curta no tom do ${CANTAROLAR}, com o som pequeno e o \"oi\" leve.`,
    ],
    praRenderMais:
      "Nos estudos, tom alto com ressonância grave deixa a voz ambígua; quando a ressonância sobe junto, a voz passa a ser ouvida como feminina com mais frequência. Um pouco de ar na voz ajuda alguns ouvintes, mas soprar demais cansa e some no barulho da rua.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Gravando a mesma frase pesada e leve, a leve soa mais clara e menor, e o pescoço continua solto.",
    errosComuns: [
      "Apertar a garganta pra subir → a garganta sobe por ressonância, sem força; se aperta, solte e recomece.",
      "Empurrar a garganta com os dedos → os dedos só sentem, nunca empurram.",
      "Confundir leve com sussurro → leve tem som; sussurro longo cansa a voz.",
      "Sorriso tenso → só um sorriso leve, sem mostrar força no rosto.",
      PARAR,
    ],
    adaptar: {
      maisFacil: "Só os passos do \"oi\" pesado e leve.",
      maisDificil: "Leia 3 frases alternando: uma pesada, uma leve. Grave e compare.",
    },
  },

  "voz-conversa": {
    titulo: "Da leitura pra conversa",
    praQueServe:
      "A voz treinada só vale quando aparece sozinha, sem você pensar. A passagem é em degraus: frases suas, depois alguém de confiança, ao vivo ou numa chamada, depois fora, onde você se sentir segura.",
    quanto: `Quando o item ${LER} já sair no alvo quase o tempo todo. Um degrau por vez, sem pressa.`,
    passos: [
      "Escreva 5 frases que você fala todo dia: pedir, agradecer, perguntar o preço, cumprimentar.",
      "Diga cada uma no tom, com o medidor ligado, até sair no alvo de primeira.",
      "Nas perguntas, deixe a voz subir no fim; nas respostas, desça pouco, sem cair pro grave.",
      "Fale 5 minutos na voz treinada com alguém em quem você confia, ao vivo ou numa chamada.",
      "Quando cansar, volte pra sua voz de sempre e pare por hoje.",
      "Quando a conversa com essa pessoa estiver fácil, use a voz numa conversa curta fora, onde você se sentir segura.",
      "Anote numa linha como foi e o que a outra pessoa respondeu.",
    ],
    esperas: [{ passo: 3, segundos: 300 }],
    praRenderMais: `Entonação conta: a fala que sobe e desce com a emoção é ouvida como mais feminina do que a fala reta, desde que não vire canto. Rir também treina: deixe a risada sair no mesmo tom leve. ${FONO}`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Uma conversa inteira na voz treinada sem a garganta cansar, e a outra pessoa responde ao que você disse, não à sua voz.",
    errosComuns: [
      "Pular pra rua antes da conversa com quem você confia → ali você erra sem custo.",
      "Forçar a voz cansada pra não perder o degrau → voz cansada que força é a que machuca.",
      "Falar mais baixo pra disfarçar → volume normal; leve não é baixo.",
      PARAR,
    ],
    adaptar: {
      maisFacil: "Só as 5 frases, sozinha.",
      maisDificil: "Uma ligação curta inteira na voz treinada.",
    },
    praVoces:
      "Na intimidade, a voz treinada fica perto e devagar: volume baixo, tom mantido, frases curtas. Baixo no volume, nunca no tom. Sussurro longo cansa a voz; fale baixinho com som em vez de só ar.",
  },
};

export const VOZ = { itens: ITENS_VOZ, instrucoes: INSTRUCOES_VOZ } satisfies Fatia;
