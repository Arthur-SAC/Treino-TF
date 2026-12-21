import type { Fatia } from "@/catalogo/juntar";
import { naFilaDoCuidado } from "./compra-cuidado";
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
// - Corpo todo uniforme (decisão dela, 2026-12-21; OBJETIVO §11): AREAS_DO_CORPO, e na
//   parte íntima (genitais e entorno) o degradê natural, sem clarear. Axila e virilha SÃO áreas a uniformizar. Sem exame (decisão dela): nada de pedir glicemia ou insulina aqui.
//   Niacinamida nas dobras a partir do N2 da Pele (com o gel), desodorante sem álcool, gel da noite também nas marcas das
//   costas, pintas mostradas na consulta, dermatologia pelo SUS antes do particular.

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];

const item = (id: string, nome: string, resumo: string, periodo: Periodo, dias: number[]): ItemRotina => ({
  id, nome, resumo, periodo, dias, instrucao: id, atributo: "pele",
});

export const ITENS_PELE: ItemRotina[] = [
  item("protetor", "Protetor solar", "FPS 50+ toque seco: rosto, e corpo nas partes de fora", "antes-trabalho", TODO),
  item("protetor-tarde", "Protetor de novo", "antes de sair, rosto e braços", "no-trabalho", UTIL),
  item("hidratante-corpo", "Hidratante no corpo", "loção leve com ureia, depois do banho", "depois-trabalho", TODO),
  item("pele-noite", "Pele à noite", "sabonete de rosto, sem esfregar", "antes-dormir", TODO),
];

// ─── Instruções ─────────────────────────────────────────────────────────────

const NOITES = `${METAS_NIVEL.pele.noitesSemana} noites por semana`;
const PRE_REQUISITO =
  "Protetor toda manhã é pré-requisito, sem negociação: o gel deixa a pele mais sensível ao sol e, sem protetor, a mancha volta mais escura.";
const SUBIDA = `Comece em 2 ou 3 noites por semana e ponha mais uma noite a cada 4 a 8 semanas sem irritar, até ${NOITES}.`;
const SECAR = "Seque batendo a toalha limpa, sem arrastar.";
// As seis áreas da pele uniforme no corpo (decisão dela, 2026-12-21), num lugar só.
const AREAS_DO_CORPO = ["axila", "virilha", "parte de dentro da coxa", "costas", "joelho", "cotovelo"] as const;
const AREAS = `${AREAS_DO_CORPO.slice(0, -1).join(", ")} e ${AREAS_DO_CORPO.at(-1)}`;

export const INSTRUCOES_PELE: Record<Id, Instrucao> = {
  protetor: {
    titulo: "Protetor da manhã: rosto e corpo",
    praQueServe:
      "O sol forte o ano todo escurece marca de espinha, cicatriz e também braço, nuca, colo e perna: é o que deixa a pele do corpo irregular, com a marca da manga. Pele morena mancha fácil e a mancha demora meses pra sair. O protetor diário no rosto e no corpo é o que mais protege a pele uniforme que você quer, e é ele que libera o gel da noite.",
    quanto:
      "Toda manhã, todo dia: no rosto, dois dedos cheios de protetor de rosto. No corpo, protetor de corpo: cerca de 1 colher de chá (5 ml) pros dois braços e mãos juntos e mais 2 ml na nuca, no pescoço e no colo. De short, mais 4 ml nas pernas.",
    passos: [
      "Lave o rosto com o sabonete de rosto.",
      SECAR,
      "Ponha o protetor de rosto em dois dedos inteiros, da base à ponta.",
      "Espalhe metade no rosto, em pontos: testa, nariz, bochechas e queixo.",
      "Espalhe a outra metade nas orelhas e no pescoço.",
      "Troque pro protetor de corpo: uma colher de chá rasa na palma e espalhe nos braços, do ombro às mãos, inclusive o dorso das mãos.",
      "Passe 2 ml (uma noz pequena) na nuca e no colo, até onde a roupa deixa a pele de fora.",
      "De short ou saia, passe nas pernas, nas coxas e nos joelhos também.",
      "Deixe secar enquanto termina o café, antes de sair no sol.",
    ],
    praRenderMais:
      "Toque seco e FPS 50 ou mais: no calor, protetor cremoso derrete com o suor e você para de usar. Deixe os dois frascos ao lado da escova de dente. A reaplicação da tarde completa este: o da manhã não chega inteiro ao fim do expediente. Manga comprida leve e boné também contam como protetor, sem gastar produto.",
    comoSaberSeEstaCerto:
      "O frasco de rosto de 60 g acaba em cerca de 4 semanas e o de corpo de 200 ml em cerca de 3 semanas. Se durar muito mais, você está passando pouco. Em meses, a marca da manga e o tom do braço e da nuca vão igualando.",
    errosComuns: [
      "Passar uma camada fina: protege bem menos que o número do rótulo.",
      "Pular no dia nublado ou em casa: o sol passa pela nuvem e pela janela.",
      "Esquecer orelhas, pescoço, nuca e dorso das mãos.",
      "Passar o protetor de corpo no rosto: é mais oleoso e entope o poro.",
    ],
    adaptar: {
      maisFacil: "Dia corrido: rosto e orelhas com a quantidade inteira, e o corpo só onde a roupa deixa a pele de fora (braços e nuca).",
      maisDificil: "Fim de semana no sol: reaplique no rosto e no corpo a cada 2 horas e logo depois de suar muito.",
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
  "hidratante-corpo": {
    titulo: "Hidratante no corpo",
    praQueServe:
      "Pele do corpo seca, áspera e com pele de galinha em braço e coxa, joelho e cotovelo escuros: é o que deixa a textura irregular e o tom desigual. A ureia amolece a pele grossa e segura a água, e a pele hidratada reflete luz de forma mais uniforme. É o passo que dá textura lisa ao corpo inteiro, junto com o protetor, que cuida do tom.",
    quanto:
      "Todo dia, logo depois do banho: uns 12 ml (duas palmas cheias de loção) pro corpo inteiro. Um frasco de 500 g dura uns 40 dias.",
    passos: [
      "Saia do banho e seque batendo a toalha, deixando a pele ainda levemente úmida.",
      "Ponha uma palma cheia de loção com ureia 5 a 10% na mão.",
      "Espalhe em braços e ombros, até as mãos.",
      "Passe nas pernas, das coxas aos pés, e dê uma segunda camada em joelhos, cotovelos e canelas. No domingo das pernas (de 15 em 15 dias, fim de semana A), pule as pernas: nelas, só amanhã.",
      "Passe no tronco e nas costas até onde alcançar, e na axila e virilha só se a pele não estiver irritada.",
      "Espere 5 min antes de vestir a roupa.",
    ],
    esperas: [{ passo: 5, segundos: 300 }],
    praRenderMais:
      "Loção leve, não creme: no calor úmido, creme grosso pesa, gruda e dá espinha nas costas. A ureia em 10% também é esfoliante suave e clareia aos poucos joelho e cotovelo; em pele irritada, arde, e aí vale a de 5%. Ponha o frasco ao lado da toalha pra lembrar na saída do banho.",
    comoSaberSeEstaCerto:
      "Em 2 a 4 semanas a pele fica macia sem repuxar e a aspereza de braço e coxa diminui. Joelho e cotovelo escuros levam meses pra clarear, e a pele de galinha melhora, mas não some por inteiro.",
    errosComuns: [
      "Passar com a pele seca e fria: absorve menos do que logo depois do banho.",
      "Passar em pele recém-depilada, cortada ou irritada: a ureia arde.",
      "Usar no rosto: o de rosto é outro e sem óleo.",
      "Pular nos dias de calor forte: é a pele do sol que mais precisa.",
    ],
    adaptar: {
      maisFacil: "Dia de pouca energia: só braços, coxas, joelhos e cotovelos, que é onde mais aparece.",
      maisDificil: "Joelho e cotovelo muito escuros: segunda camada à noite, só neles, e passe protetor por cima de manhã se ficarem de fora.",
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
      maisDificil: "No nível 2 da Pele: depois deste passo, siga o guia do gel da noite e passe a niacinamida nas dobras (instrução do produto).",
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
      "Nas costas, 3 noites por semana: mais uma ervilha, numa camada fina só em cima das marcas, onde a mão alcançar.",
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
      "Na axila, creme depilatório em vez de lâmina (item Pele lisa) e desodorante sem álcool: a lâmina é o que mais causa foliculite, e o álcool arde na pele irritada.",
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
  "pele-uniforme": {
    titulo: "Pele uniforme no corpo todo",
    praQueServe:
      `Tom e textura parecidos no corpo inteiro, ${AREAS}, vêm de três coisas juntas: proteger do sol, parar a inflamação que deixa mancha e manter a pele hidratada. O que se alcança é uma pele bem mais uniforme, não perfeita: mancha antiga e funda clareia devagar e nem sempre some.`,
    quanto: "É rotina de todo dia, e o resultado se mede em meses, não em semanas.",
    passos: [
      `As seis áreas: ${AREAS}. Tire uma foto de cada uma no começo.`,
      "Sol: protetor de corpo toda manhã nos braços, mãos, nuca, colo e pernas, e de novo à tarde. Marca de manga e de short aparece quando um pedaço é protegido e o outro não.",
      "Hidratante: loção com ureia depois do banho, todo dia, com segunda camada em joelho e cotovelo (item Hidratante no corpo).",
      "Lâmina nunca: aparador na virilha e na parte íntima, creme na axila e no braço, depilador nas pernas (guia da foliculite). Lâmina gera encravado, que inflama e deixa mancha.",
      "Axila: desodorante sem álcool. O álcool arde na pele recém-depilada e irritada, e irritação de todo dia vira mancha.",
      "Dobras: no nível 2 da Pele, niacinamida em camada fina na axila, na virilha e na parte de dentro da coxa, à noite (instrução do produto). Clareia aos poucos sem irritar.",
      "Costas: sabonete de rosto no banho e, no nível 2, o gel da noite nas marcas (guia do gel da noite).",
      "Atrito: nas coxas que se encostam, use um short justo de algodão por baixo da saia ou do vestido; na axila, roupa que não esfrega e sem ficar com a camiseta suada.",
      "Axila, virilha e nuca escuras também podem vir de excesso de peso e resistência à insulina: a perda de gordura do plano ajuda.",
      "Na parte íntima (genitais e entorno), o degradê natural é o normal: um tom mais escuro que o resto não é mancha. Ali não vai clareador nem ácido, nem com receita; só se trata a foliculite.",
      "Não esfregue nem use bucha, esfoliante forte ou 'clareador' caseiro: irrita e escurece mais.",
      "Repita as fotos no mesmo lugar, com a mesma luz, a cada 4 semanas, pra ver a diferença.",
      "Mancha antiga, funda ou que escureceu rápido, ou pinta que mudou: procure a dermatologista; sozinha, o que se faz é proteger e hidratar.",
    ],
    praRenderMais:
      "A ordem do que mais rende: protetor, depois parar a lâmina e o atrito, depois hidratante, e por último a niacinamida. Pele morena mancha de novo com qualquer inflamação nova, então o que impede mancha nova vale mais que o que tenta apagar a antiga. O ácido e o clareador sem orientação são o que mais piora.",
    comoSaberSeEstaCerto:
      "Em 2 a 3 meses a marca da manga e do short suaviza e a pele fica mais macia; axila e virilha clareiam em 6 meses ou mais. Se a mancha aumentar, dor ou ferida aparecer, vá à dermatologista.",
    errosComuns: [
      "Esperar resultado em semanas e desistir no segundo mês.",
      "Proteger só o rosto e deixar braços e nuca no sol.",
      "Voltar pra lâmina 'só uma vez' na axila ou virilha.",
      "Usar produto clareador sem orientação.",
      "Tentar deixar a parte íntima (genitais e entorno) do tom do resto: o degradê natural fica.",
    ],
    adaptar: {
      maisFacil: "O mínimo que mais rende: protetor de corpo de manhã e nada de lâmina.",
      maisDificil:
        "Consulta com a dermatologista pra mancha antiga: ela pode indicar um creme clareador seguro pra pele morena ou um procedimento, sempre fora da parte íntima (genitais e entorno), e vale pedir o plano completo.",
    },
  },
  "pele-cicatrizes": {
    titulo: "Cicatrizes: o caminho com a dermatologista",
    praQueServe:
      "Protetor, sabonete e gel da noite seguram a espinha nova e melhoram a textura de leve. Cicatriz funda, em buraco, não sai com creme: precisa de procedimento.",
    quanto:
      "Meta de médio prazo: estimativa grosseira de R$ 2 mil a R$ 8 mil no total, em várias sessões; o orçamento da consulta é o que vale.",
    passos: [
      "Peça na UBS o encaminhamento pra dermatologia do SUS; o particular só se o SUS não sair.",
      "Antes, meses de protetor e gel da noite: pele sem espinha ativa é pré-requisito pro procedimento.",
      "Na consulta, pergunte que tipo de cicatriz você tem: buraco largo, buraco fundo e estreito, ou presa por baixo.",
      "Pergunte pelo microagulhamento: em geral 3 a 6 sessões, uma a cada 4 a 8 semanas.",
      "Pergunte pelo laser fracionado: é o que mais melhora cicatriz em buraco, e o mais caro.",
      "Se a cicatriz estiver presa por baixo, pergunte pela subcisão, que costuma ir junto com o microagulhamento.",
      "Peça o orçamento do tratamento inteiro, não por sessão.",
      "Combine a ordem com o laser de pelos do rosto, de preferência com a mesma profissional.",
      "Na mesma consulta, mostre as pintas do corpo, principalmente as que cresceram, mudaram de cor ou de borda.",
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
      "Proteger braços, mãos, nuca, colo e, de short, pernas, todo dia, sem gastar o protetor de rosto, que é mais caro por grama.",
    quanto: "Um frasco de 200 ml dura uns 22 dias: ~7 ml de manhã e ~3 ml à tarde nos dias úteis, só nas partes que ficam de fora.",
    passos: [
      "A referência é o Anasol corporal FPS 50 oil free toque seco, 200 ml.",
      "Se faltar, serve o Sundown ou o Vagano FPS 50, em loção de frasco grande: sai mais barata por ml que o spray.",
    ],
    praRenderMais: "O frasco de 120 ml custa quase o mesmo que o de 200: leve o grande.",
    comoSaberSeEstaCerto: "O braço e a nuca não ficam marcados pela manga da camiseta.",
    errosComuns: ["Usar no rosto: vira oleosidade e espinha."],
    adaptar: {
      maisFacil: "Sem esse frasco, o de rosto serve no braço; só sai mais caro.",
      maisDificil: "Fim de semana no sol: reaplique a cada 2 horas e depois de suar.",
    },
  },
  "p-hidratante-corpo": {
    titulo: "Hidratante de corpo com ureia: qual comprar",
    praQueServe:
      "Loção leve com ureia 5 a 10%: amolece a pele áspera e a pele de galinha, segura a água e clareia de leve joelho e cotovelo, sem pesar no calor úmido.",
    quanto: "Um frasco de 500 g dura uns 40 dias, com uns 12 g por dia no corpo todo.",
    passos: [
      "A referência barata é a Loção corporal Wever 10% ureia, 500 g: custa em torno de R$ 32 e vem em frasco grande.",
      "Se faltar, serve a Principia LH-01 10% ureia, 500 ml (uns R$ 69), ou qualquer loção com ureia 5 a 10% e sem perfume forte.",
      "Confira no rótulo 'ureia' na lista e a palavra 'loção', não 'creme'.",
    ],
    praRenderMais: "Marcas de dermatologia como Ureadin e Eucerin têm o mesmo ativo, mas saem por R$ 90 a R$ 180 por 400 ml: não precisa.",
    comoSaberSeEstaCerto: "A loção espalha fácil, absorve em poucos minutos e a pele não fica grudenta.",
    errosComuns: [
      "Comprar creme grosso: pesa no calor.",
      "Pagar caro por marca quando o ativo é o mesmo.",
    ],
    adaptar: {
      maisFacil: "Pele irritada ou sensível: escolha a de 5% e passe só nas áreas ásperas.",
      maisDificil: "Se o frasco acabar antes de 40 dias, você está passando bastante: está certo, só calcule a reposição.",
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
  "p-niacinamida": {
    titulo: "Niacinamida das dobras: qual comprar e como usar",
    praQueServe:
      "Sérum de niacinamida 10%: clareia aos poucos a mancha de axila, virilha e parte de dentro da coxa e acalma a pele, sem o ardor do ácido. Entra no nível 2 da Pele, um mês antes do gel da noite.",
    quanto: "À noite, depois do banho, com a pele seca: 2 gotas em cada axila, 2 em cada virilha e 2 na parte de dentro de cada coxa. Um frasco de 30 ml dura uns 3 meses. No nível 2 da Pele, ele entra na Compras primeiro e o gel da noite no mês seguinte: os dois juntos passam da verba.",
    passos: [
      "A referência é o Principia NC-10 (niacinamida 10% + zinco), 30 ml: perto de R$ 59.",
      "Espalhe as gotas numa camada fina, com a pele seca, sem esfregar.",
      "Nunca na parte íntima nem na mucosa: só na virilha e nas dobras.",
      "Na noite do creme depilatório (quarta e domingo), pule a axila; no sábado do aparador, pule a virilha; no domingo das pernas, pule a coxa.",
      "Ardeu ou coçou: pare por 3 noites e volte em noites alternadas.",
    ],
    praRenderMais: "A mancha clareia em 2 a 3 meses de uso todo dia, devagar; sem protetor e sem parar o atrito, ela volta.",
    comoSaberSeEstaCerto: "A pele fica macia, sem arder, e nas fotos de 4 em 4 semanas a mancha das dobras fica mais clara.",
    errosComuns: [
      "Passar na parte íntima: ali o degradê é natural e a pele é mucosa.",
      "Misturar com ácido ou clareador por conta própria.",
    ],
    adaptar: {
      maisFacil: "Frasco no fim: só nas axilas, que é onde mais aparece.",
      maisDificil: "Depois de 3 meses sem melhora, leve as fotos à dermatologista.",
    },
  },
  "p-desodorante": {
    titulo: "Desodorante sem álcool: qual comprar",
    praQueServe: "Roll-on sem álcool: não arde na axila depilada nem irrita a pele que está clareando.",
    quanto: "Um roll-on de 50 ml dura uns 5 semanas, de manhã.",
    passos: [
      "Serve qualquer roll-on com 'sem álcool' no rótulo: Nivea ou Dove, perto de R$ 9 a R$ 11.",
      "Sem perfume é o mais seguro pra pele que irrita.",
    ],
    praRenderMais: "É troca, não gasto novo: quando o seu acabar, leve o sem álcool no lugar.",
    comoSaberSeEstaCerto: "Não arde na axila nem depois do creme depilatório.",
    errosComuns: ["Spray com álcool na axila recém-depilada: arde e mancha."],
    adaptar: {
      maisFacil: "Ardeu mesmo assim: pule um dia e use o sem perfume.",
      maisDificil: "Mancha amarela na roupa: os 'invisible' marcam menos.",
    },
  },
  "p-adapaleno": {
    titulo: "Gel da noite: o que pedir",
    praQueServe:
      "O gel da noite é o adapaleno 0,1%, tubo de 30 g. O genérico (Medley ou Germed) tem o mesmo ativo da marca e custa menos.",
    quanto: `Uma ervilha por noite no rosto e mais uma nas marcas das costas, 3 noites por semana: o tubo dura uns 7 semanas. ${SUBIDA}`,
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
// (~15 g/semana); corpo: braço, mão, nuca e colo toda manhã + reaplicação da tarde; sabonete no rosto 2×/dia e nas costas 4×/semana; gel do rosto em ervilha.

const farmacia = (id: string, nome: string, precoRef: number, unidade: string, duraDias: number, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "farmacia", precoRef, unidade, atributo: "pele", duraDias, instrucao: `p-${id}`, ...extra,
});

export const PRODUTOS_PELE: Produto[] = [
  farmacia("protetor", "Protetor de rosto", 38, "frasco 60 g", 28),
  // Corpo: ~7 ml de manhã todo dia (braços e mãos 5, nuca e colo 2) + ~3 ml à tarde seg–sex (5/7): 7 + 3×5/7 ≈ 9,1 ml/dia,
  // 200 ÷ 9,1 ≈ 22 dias (de short, a manhã sobe 4 ml e dura menos). Antes: só a tarde, ~3,3 ml/dia, 60 dias.
  farmacia("protetor-corpo", "Protetor de corpo", 33, "frasco 200 ml", 22),
  farmacia("sabonete-rosto", "Sabonete de rosto", 54, "frasco 350 g", 60),
  // Gel: rosto ~0,4 g toda noite (2,8 g/semana) + costas ~0,4 g em 3 noites (1,2 g) = 4 g/semana → 30 g ≈ 52 dias.
  // Antes, só o rosto: 75 dias.
  farmacia("adapaleno", "Gel da noite", 45, "tubo 30 g", 52, { nivelMin: 2 }),
  // Hidratante: loção com ureia 10%, 500 g (Wever, ~R$ 32 na Drogasil em 2026-12-21; Principia LH-01 500 ml ~R$ 69 como alternativa;
  // Ureadin/Eucerin 400 ml R$ 90–180, descartadas). ~12 g/dia pro corpo todo (duas palmas cheias; a regra de 2 mg/cm² dá ~35 g,
  // mas loção leve com ureia usa-se mais fino): 500 ÷ 12 ≈ 41 dias, arredondado pra 40.
  farmacia("hidratante-corpo", "Hidratante de corpo", 32, "frasco 500 g", 40),
  // Desodorante sem álcool (busca de 2026-12-21, Drogasil): roll-on Nivea ou Dove 50 ml, R$ 8,47 a R$ 10,99. ~5 semanas.
  farmacia("desodorante", "Desodorante", 10, "roll-on 50 ml", 35),
  // Niacinamida nas dobras (busca de 2026-12-21): Principia NC-10 30 ml, R$ 58,99 a R$ 61,90 na maioria das farmácias
  // (Pague Menos, Drogaria São Paulo, Drogal; R$ 71 na Drogasil). 12 gotas por noite ≈ 0,3 ml → 30 ml ≈ 100 dias. N2 da Pele.
  farmacia("niacinamida", "Sérum das dobras", 59, "frasco 30 ml", 100, { nivelMin: 2 }),
];

export const PELE = {
  itens: ITENS_PELE,
  instrucoes: INSTRUCOES_PELE,
  produtos: naFilaDoCuidado(PRODUTOS_PELE),
} satisfies Fatia;
