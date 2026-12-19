import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina, Periodo, Produto } from "@/catalogo/tipos";
import { METAS_NIVEL } from "../objetivo/metas";

// Fatia da pele (E6, Task 7): protetor toda manhã e de novo antes de sair no sol da tarde, pele da noite, o gel da
// noite (adapaleno) só a partir do N2, os guias da pele no calor (costas e axila) e das cicatrizes, e os produtos de
// farmácia que repõem. Substitui o protetor, a pele da noite e os produtos de pele do provisório.
//
// - Fonte: objetivo-2026-12 §4 (níveis) e §6 (o que comprar); kit de custo-benefício pro calor de 2026-11 (Anasol no
//   rosto, Sundown/Vagano no corpo, Principia GL-01 no rosto e nas costas), com preço conferido de novo em 2026-12-18.
// - O gel da noite não é item do dia (decisão do controlador, pre-flight G22, rodada 1): é guia da Pele, e o produto só
//   entra na compra com o N2 (`nivelMin`). A pele da noite aponta pro guia a partir do N2.
// - Marca e ativo moram no texto da instrução; o rótulo visível é neutro.

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];

const item = (id: string, nome: string, resumo: string, periodo: Periodo, dias: number[]): ItemRotina => ({
  id, nome, resumo, periodo, dias, instrucao: id, atributo: "pele",
});

export const ITENS_PELE: ItemRotina[] = [
  item("protetor", "Protetor solar", "FPS 50+ toque seco, rosto, orelhas e pescoço", "antes-trabalho", TODO),
  item("protetor-tarde", "Protetor de novo", "antes de sair, rosto e braços", "no-trabalho", UTIL),
  item("pele-noite", "Pele à noite", "sabonete de rosto, sem esfregar", "antes-dormir", TODO),
];

// ─── Instruções ─────────────────────────────────────────────────────────────

const NOITES = `${METAS_NIVEL.pele.noitesSemana} noites por semana`;
const PRE_REQUISITO =
  "Protetor toda manhã é pré-requisito, sem negociação: o gel deixa a pele mais sensível ao sol e, sem protetor, a mancha volta mais escura.";
const SUBIDA = `Comece em 2 ou 3 noites por semana e ponha mais uma noite a cada 4 a 8 semanas sem irritar, até ${NOITES}.`;
const SECAR = "Seque batendo a toalha limpa, sem arrastar.";

export const INSTRUCOES_PELE: Record<Id, Instrucao> = {
  protetor: {
    titulo: "Protetor da manhã",
    praQueServe:
      "O sol forte o ano todo escurece as marcas de espinha e deixa as cicatrizes mais fundas à vista. O protetor diário é o que mais protege a pele lisa que você quer, e é ele que libera o gel da noite.",
    quanto: "Toda manhã: dois dedos cheios de protetor, da base à ponta, pra rosto, orelhas e pescoço.",
    passos: [
      "Lave o rosto com o sabonete de rosto.",
      SECAR,
      "Ponha o protetor em dois dedos inteiros, da base à ponta.",
      "Espalhe metade no rosto, em pontos: testa, nariz, bochechas e queixo.",
      "Espalhe a outra metade nas orelhas, no pescoço e na nuca.",
      "Deixe secar enquanto termina o café, antes de sair no sol.",
    ],
    praRenderMais:
      "Toque seco e FPS 50 ou mais: no calor, protetor cremoso derrete com o suor e você para de usar. Deixe o frasco ao lado da escova de dente. A reaplicação da tarde completa este: o da manhã não chega inteiro ao fim do expediente.",
    comoSaberSeEstaCerto: "O frasco de 60 g acaba em cerca de 4 semanas. Se durar dois meses, você está passando pouco.",
    errosComuns: [
      "Passar uma camada fina: protege bem menos que o número do rótulo.",
      "Pular no dia nublado ou em casa: o sol passa pela nuvem e pela janela.",
      "Esquecer orelhas e pescoço.",
    ],
    adaptar: {
      maisFacil: "Dia corrido: só rosto e orelhas, mas com a quantidade inteira.",
      maisDificil: "Fim de semana no sol: reaplique a cada 2 horas e logo depois de suar muito.",
    },
  },
  "protetor-tarde": {
    titulo: "Protetor da tarde",
    praQueServe:
      "Você sai no sol forte da tarde pra academia e pros cães. O protetor da manhã já saiu com o suor e a oleosidade: sem reaplicar, a tarde desfaz o cuidado da manhã.",
    quanto: "Antes de sair do trabalho: dois dedos cheios no rosto e uma camada de protetor de corpo nos braços, nas mãos e na nuca.",
    passos: [
      "No banheiro, tire o suor e o brilho do rosto com papel, batendo de leve.",
      "Reaplique o protetor de rosto: dois dedos cheios em rosto, orelhas e pescoço.",
      "Passe o protetor de corpo nos braços, nas mãos e na nuca.",
    ],
    praRenderMais:
      "Deixe os dois protetores na bolsa, junto com o lanche de antes do treino: os dois saem na mesma hora. Boné na caminhada protege o rosto sem gastar produto.",
    comoSaberSeEstaCerto: "À noite, rosto e braços não estão quentes nem marcados pela manga da camiseta.",
    errosComuns: [
      "Reaplicar por cima do suor sem tirar o brilho: o protetor escorre.",
      "Contar com o da manhã até a noite.",
    ],
    adaptar: {
      maisFacil: "Sem tempo: só o rosto.",
      maisDificil: "Boné ou chapéu na caminhada até a academia e com os cães, além do protetor.",
    },
  },
  "pele-noite": {
    titulo: "Pele da noite",
    praQueServe:
      "Tirar protetor, suor e oleosidade do dia, que no calor entopem o poro. É o que segura a espinha nova antes de ela virar marca.",
    quanto: "Todo dia antes de dormir, com o sabonete de rosto.",
    passos: [
      "Molhe o rosto com água fria ou morna, nunca quente.",
      "Massageie o sabonete de rosto por 30 segundos, sem esfregar.",
      "Enxágue até não sentir o sabonete escorregando.",
      SECAR,
    ],
    esperas: [{ passo: 1, segundos: 30 }],
    praRenderMais:
      "O ácido salicílico do sabonete solta o óleo de dentro do poro: o que faz efeito é o tempo na pele, não a força. Use uma toalha de rosto só sua e troque duas vezes por semana.",
    comoSaberSeEstaCerto: "A pele fica limpa sem repuxar. Se repuxar ou arder, use o sabonete só à noite e de manhã só água.",
    errosComuns: [
      "Esfregar com bucha ou esfoliante: irrita e marca mais.",
      "Dormir com protetor e suor no rosto.",
      "Espremer espinha: é o que vira cicatriz.",
    ],
    adaptar: {
      maisFacil: "Muito cansada: água e sabonete rápido, sem a massagem.",
      maisDificil: "No nível 2 da Pele: depois deste passo, siga o guia do gel da noite.",
    },
  },
  "pele-gel-noite": {
    titulo: "Gel da noite: quando e como começar",
    praQueServe:
      "O adapaleno 0,1% é um retinoide: abre o poro, corta a espinha nova e, com meses de uso, deixa a textura mais lisa. Não apaga cicatriz funda; isso é com a dermatologista (guia das cicatrizes). É tarja vermelha: a farmácia pode pedir receita.",
    quanto: `A partir do nível 2 da Pele. Uma ervilha pro rosto inteiro. ${SUBIDA}`,
    passos: [
      "Lave o rosto com o sabonete de rosto.",
      SECAR,
      "Espere 10 min com o rosto bem seco: pele úmida absorve mais e arde.",
      "Ponha uma ervilha de gel na ponta do dedo.",
      "Dê um toque na testa, um em cada bochecha e um no queixo.",
      "Espalhe numa camada fina, longe dos olhos, do canto do nariz e da boca.",
      "Se repuxar, passe por cima uma camada fina de hidratante sem óleo; se não tiver, pule e volte pra 2 noites.",
    ],
    esperas: [{ passo: 2, segundos: 600 }],
    praRenderMais: `${PRE_REQUISITO} ${SUBIDA}`,
    comoSaberSeEstaCerto:
      "Nas primeiras semanas a pele pode descascar, ficar seca e soltar algumas espinhas: é esperado. A melhora aparece de 8 a 12 semanas. Ardência forte, vermelhidão que não passa ou inchaço: volte uma noite.",
    errosComuns: [
      "Pular o protetor de manhã.",
      "Passar mais que uma ervilha: não acelera, só irrita.",
      "Começar toda noite logo de cara.",
      "Usar na semana de cera ou laser no rosto: pare 1 semana antes. Barbear pode: de manhã, e sem passar o gel onde cortou ou está ardendo.",
    ],
    adaptar: {
      maisFacil: "Irritou: volte pra 2 noites por semana até acalmar; hidratante sem óleo antes do gel ajuda, se tiver.",
      maisDificil: `Sem irritar por 4 a 8 semanas: mais uma noite, até ${NOITES}.`,
    },
  },

  // ─── Guias ────────────────────────────────────────────────────────────────
  "pele-calor": {
    titulo: "Pele no calor: costas e axila",
    praQueServe:
      "Suor parado na pele, roupa apertada e lâmina são o que mais dá espinha nas costas e caroço na axila no calor úmido. O que resolve é tirar o suor rápido e lavar certo.",
    quanto: "Todo dia de treino e todo dia de suor forte.",
    passos: [
      "Tome banho até 1 hora depois do treino; se não der, troque a camiseta suada na hora.",
      "No banho, lave o cabelo antes do corpo: o condicionador que escorre nas costas entope o poro.",
      "Nos dias de lavar o cabelo, espalhe o sabonete de rosto nas costas e no peito.",
      "Deixe a espuma agir 1 min e enxágue.",
      "Seque costas e axila batendo a toalha, sem esfregar.",
      "Na axila, use o aparador em vez de lâmina: a lâmina é o que mais causa foliculite.",
    ],
    esperas: [{ passo: 3, segundos: 60 }],
    praRenderMais:
      "Camiseta de treino solta, de algodão ou de tecido que seca rápido, lavada depois de cada uso. No treino, seque o suor batendo a toalha, nunca esfregando.",
    comoSaberSeEstaCerto:
      "Em 4 a 8 semanas aparecem menos espinhas novas nas costas. As marcas antigas demoram mais e não somem só com isso.",
    errosComuns: [
      "Esfregar as costas com bucha ou esfoliante: piora a espinha.",
      "Ficar com a roupa do treino até a noite.",
      "Espremer: deixa a marca escura.",
    ],
    adaptar: {
      maisFacil: "Sem banho logo depois: troque a camiseta e passe um lenço umedecido nas costas.",
      maisDificil:
        "Caroço na axila que dói, volta no mesmo lugar ou solta pus não é espinha comum: é consulta com a dermatologista.",
    },
  },
  "pele-cicatrizes": {
    titulo: "Cicatrizes: o caminho com a dermatologista",
    praQueServe:
      "Protetor, sabonete e gel da noite seguram a espinha nova e melhoram a textura de leve. Cicatriz funda, em buraco, não sai com creme: precisa de procedimento.",
    quanto:
      "Meta de médio prazo: estimativa grosseira de R$ 2 mil a R$ 8 mil no total, em várias sessões; o orçamento da consulta é o que vale.",
    passos: [
      "Antes, meses de protetor e gel da noite: pele sem espinha ativa é pré-requisito pro procedimento.",
      "Na consulta, pergunte que tipo de cicatriz você tem: buraco largo, buraco fundo e estreito, ou presa por baixo.",
      "Pergunte pelo microagulhamento: em geral 3 a 6 sessões, uma a cada 4 a 8 semanas.",
      "Pergunte pelo laser fracionado: é o que mais melhora cicatriz em buraco, e o mais caro.",
      "Se a cicatriz estiver presa por baixo, pergunte pela subcisão, que costuma ir junto com o microagulhamento.",
      "Peça o orçamento do tratamento inteiro, não por sessão.",
      "Combine a ordem com o laser de pelos do rosto, de preferência com a mesma profissional.",
    ],
    praRenderMais:
      "Ambulatório de dermatologia de hospital universitário e clínica-escola costumam cobrar bem menos. Pele morena mancha mais depois do laser: escolha quem trata pele como a sua e mantenha o protetor antes e depois.",
    comoSaberSeEstaCerto:
      "A melhora é de parte da cicatriz, não de toda. Promessa de pele perfeita é sinal pra procurar outro lugar.",
    errosComuns: [
      "Fazer procedimento com espinha ativa.",
      "Pular o protetor depois da sessão: a mancha escura vem daí.",
      "Comprar sessão avulsa em promoção sem avaliação.",
    ],
    adaptar: {
      maisFacil: "Comece só pela consulta: você sai com o diagnóstico e o orçamento, sem compromisso.",
      maisDificil: "Junte o valor numa reserva só pra isso, separada da verba do mês.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-protetor": {
    titulo: "Protetor de rosto: qual comprar",
    praQueServe: "FPS 50 ou mais, toque seco e sem óleo: no calor e na pele oleosa, é o que você aguenta usar todo dia.",
    quanto: "Um frasco de 60 g por mês, com a manhã e a reaplicação da tarde.",
    passos: [
      "A referência barata é o Anasol FPS 50 toque seco, 60 g.",
      "Se faltar, serve outro FPS 50+ de rosto com 'toque seco' ou 'oil free' no rótulo, como o Principia PS-01.",
      "Confira na embalagem o FPS e a proteção UVA.",
    ],
    praRenderMais: "Leve dois quando estiver em promoção: um fica em casa e o outro na bolsa, pra tarde.",
    comoSaberSeEstaCerto: "Seca em poucos minutos sem deixar o rosto brilhando nem branco.",
    errosComuns: [
      "Usar protetor de corpo no rosto: costuma ser mais oleoso e entope o poro.",
      "Escolher pelo FPS mais alto e passar pouco.",
    ],
    adaptar: {
      maisFacil: "Se o toque seco ainda brilhar, procure as versões 'matte' ou 'com cor'.",
      maisDificil: "Com cor uniformiza as marcas e protege também da luz visível, que escurece mancha.",
    },
  },
  "p-protetor-corpo": {
    titulo: "Protetor de corpo: qual comprar",
    praQueServe:
      "Proteger braço, nuca e mãos no caminho pra academia e com os cães, sem gastar o protetor de rosto, que é mais caro por grama.",
    quanto: "Um frasco de 200 ml dura uns 2 meses, só nas partes que ficam de fora.",
    passos: [
      "A referência é o Anasol corporal FPS 50 oil free toque seco, 200 ml.",
      "Se faltar, serve o Sundown ou o Vagano FPS 50, em loção de frasco grande: sai mais barata por ml que o spray.",
    ],
    praRenderMais: "O frasco de 120 ml custa quase o mesmo que o de 200: leve o grande.",
    comoSaberSeEstaCerto: "O braço não fica marcado pela manga da camiseta.",
    errosComuns: ["Usar no rosto: vira oleosidade e espinha."],
    adaptar: {
      maisFacil: "Sem esse frasco, o de rosto serve no braço; só sai mais caro.",
      maisDificil: "Fim de semana no sol: reaplique a cada 2 horas e depois de suar.",
    },
  },
  "p-sabonete-rosto": {
    titulo: "Sabonete de rosto: qual comprar",
    praQueServe:
      "Gel de limpeza com ácido salicílico 2%: limpa o óleo de dentro do poro do rosto e, no banho, serve pras costas também.",
    quanto: "Um frasco de 350 g dura uns 2 meses: rosto todo dia e costas 4 vezes por semana, nos dias de lavar o cabelo.",
    passos: [
      "A referência é o Principia GL-01, 350 g: gel de limpeza com ácido salicílico 2%.",
      "Se faltar, serve outro gel de limpeza com ácido salicílico 2%, sem grãos de esfoliante.",
    ],
    praRenderMais: "O frasco de 350 g sai bem mais barato por grama que os pequenos; promoção de leve dois compensa.",
    comoSaberSeEstaCerto: "A pele fica limpa e sem brilho por algumas horas, sem repuxar.",
    errosComuns: [
      "Esfoliante com grão: arranha e piora a espinha.",
      "Lavar o rosto mais de 2 vezes por dia: a pele responde com mais óleo.",
    ],
    adaptar: {
      maisFacil: "Depois que começar o gel da noite, de manhã lave só com água; o sabonete fica pra noite.",
      maisDificil: "Nas costas, a espuma fica 1 min antes de enxaguar (guia da pele no calor).",
    },
  },
  "p-adapaleno": {
    titulo: "Gel da noite: o que pedir",
    praQueServe:
      "O gel da noite é o adapaleno 0,1%, tubo de 30 g. O genérico (Medley ou Germed) tem o mesmo ativo da marca e custa menos.",
    quanto: `Uma ervilha por noite: o tubo dura uns 2 meses e meio. ${SUBIDA}`,
    passos: [
      "No balcão, peça adapaleno 0,1% gel, genérico, tubo de 30 g.",
      "É tarja vermelha: leve a receita. A farmácia não retém: guarde e use nas próximas compras. Sem receita, peça na consulta da UBS ou da dermatologista.",
      "Confira no rótulo: 1 mg/g é o mesmo que 0,1%.",
    ],
    praRenderMais: `${PRE_REQUISITO} Compare entre genéricos: o mesmo ativo varia quase o dobro de preço de uma farmácia pra outra.`,
    comoSaberSeEstaCerto: "Na caixa: adapaleno, 1 mg/g ou 0,1%. Gel é o melhor pra pele oleosa; creme serve se for o que tiver.",
    errosComuns: [
      "Levar o de 0,3%: é mais forte e irrita mais pra começar.",
      "Comprar outro ácido junto pra potencializar.",
    ],
    adaptar: {
      maisFacil: "Se a farmácia pedir receita, a consulta da UBS resolve e pode já encaminhar pra dermatologia das cicatrizes.",
      maisDificil: "Depois de 3 meses toda noite sem irritar, pergunte à dermatologista se vale algo mais forte, como a tretinoína, que só sai com receita.",
    },
  },
};

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de referência de farmácia, conferido em 2026-12-18 (Drogasil, Raia, CliqueFarma, Buscapé); conferir na
// prateleira. `duraDias` pela dose de verdade: rosto 1 colher de chá rasa de manhã + reaplicação à tarde nos dias úteis
// (~15 g/semana); corpo só braço, mão e nuca; sabonete no rosto 2×/dia e nas costas 4×/semana; gel do rosto em ervilha.

const farmacia = (id: string, nome: string, precoRef: number, unidade: string, duraDias: number, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "farmacia", precoRef, unidade, atributo: "pele", duraDias, instrucao: `p-${id}`, ...extra,
});

export const PRODUTOS_PELE: Produto[] = [
  farmacia("protetor", "Protetor de rosto", 38, "frasco 60 g", 28),
  farmacia("protetor-corpo", "Protetor de corpo", 33, "frasco 200 ml", 60),
  farmacia("sabonete-rosto", "Sabonete de rosto", 54, "frasco 350 g", 60),
  farmacia("adapaleno", "Gel da noite", 45, "tubo 30 g", 75, { nivelMin: 2 }),
];

export const PELE = {
  itens: ITENS_PELE,
  instrucoes: INSTRUCOES_PELE,
  produtos: PRODUTOS_PELE,
} satisfies Fatia;
