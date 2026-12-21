import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { INSTRUCOES_TRABALHO } from "./trabalho";

// Fatia do gingado e da dança (E6, Task 12).
//
// - Gingado: postura em pé, caminhada natural (sem passarela) e sentar com presença, que aponta pras 3 posições da
//   cadeira (Task 11) sem copiar o texto delas. Item de 2 min de atenção à caminhada no passeio dos cães, seg–sex.
// - Dança (decisão dela, 2026-12-18): o item opcional "uma música, dia livre, sem cobrança" em todas as fases
//   (`opcional`: fora da conta do período; nível declarado; nenhum critério conta o item; sáb/dom). Da Construção em
//   diante entra também o rebolado com resistência (ter e qui; decisão do controlador na rodada 1). O guia de uma
//   música inteira é da dança desde a Fundação. O atributo de Dança (com os níveis) só entra da Construção em diante
//   (OBJETIVO §5); na Fundação fica só o item opcional. Quem decide a fase é fases.ts.
// - Fonte: objetivo-2026-12 §3 e §4 (gingado N3 "andar natural, sem passarela"; dança N1 resistência de rebolado, N2
//   uma música, N3 festa); docs/OBJETIVO.md §5 e §7; a pelve com desnível funcional (alongar o lado puxado, glúteo
//   médio, nada de passarela); pesquisa de 2026-12-18 (dança melhora mobilidade e resistência nas meta-análises,
//   sem estudo bom de dança e controle de pelve: evidência fraca marcada). Os links ficam no relatório da tarefa.
// - O guia de uma música aparece desde a Fundação (guia não tem fase), por isso não fala em rebolado.
// - Lugar (OBJETIVO §5, rodada final de 2026-12-21): a casa não é segura e a academia tem câmera, então no quarto, com
//   fone, com cara de alongamento. Horizonte: pole dance (uma linha no rebolado, que é da Construção em diante).

const UTIL = [1, 2, 3, 4, 5];
const DIAS_LIVRES = [0, 6];
const TER_QUI = [2, 4];

export const ITENS_GINGADO: ItemRotina[] = [
  {
    id: "gingado-caminhada", nome: "Caminhada natural", resumo: "2 min de atenção no passeio dos cães", periodo: "depois-trabalho",
    dias: UTIL, instrucao: "caminhada", atributo: "gingado",
  },
  {
    id: "danca-livre", nome: "Uma música", resumo: "se der vontade, sem cobrança", periodo: "depois-trabalho", dias: DIAS_LIVRES,
    instrucao: "danca-livre", atributo: "danca", opcional: true,
  },
  {
    id: "rebolado", nome: "Dança", resumo: "4 movimentos e uma música", periodo: "depois-trabalho", dias: TER_QUI,
    instrucao: "rebolado", atributo: "danca",
  },
];

/** O rebolado só da Construção em diante (fases.ts); o opcional "Uma música" vale em todas as fases. */
export const DA_CONSTRUCAO_EM_DIANTE: readonly Id[] = ["rebolado"];

/** As 3 posições da cadeira que também ensinam o sentar do dia a dia (objetivo §3). */
export const POSICOES_DE_PRESENCA: readonly Id[] = ["sentar-tornozelos", "sentar-pernas-cruzadas", "sentar-de-lado"];
const [TORNOZELOS, CRUZADAS, DE_LADO] = POSICOES_DE_PRESENCA.map((id) => INSTRUCOES_TRABALHO[id].titulo ?? id);

export const INSTRUCOES_GINGADO: Record<Id, Instrucao> = {
  "postura-em-pe": {
    titulo: "Postura em pé",
    praQueServe:
      "Ficar em pé com presença: peito aberto, pelve nivelada e o peso dividido. As costas bonitas e a cintura mais marcada começam aqui, sem subir o ombro.",
    quanto: "Uma checagem rápida sempre que ficar em pé parada: na fila, no elevador, no ponto.",
    passos: [
      "Afaste os pés na largura do quadril, com o peso igual nos dois.",
      "Destrave os joelhos.",
      "Deixe a pelve neutra: nem bumbum empinado nem encaixado demais.",
      "Puxe o umbigo de leve pra dentro.",
      "Abra o peito levando as escápulas pra baixo, sem empurrar o ombro pra trás.",
      "Cresça o topo da cabeça, com o queixo paralelo ao chão.",
    ],
    praRenderMais:
      "Descansar sempre na mesma perna é o hábito que mais reforça o desnível da pelve. Se precisar apoiar numa perna, alterne o lado a cada vez.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "No espelho, de lado: orelha, ombro e quadril quase numa linha. De frente: os ossos do quadril na mesma altura.",
    errosComuns: ["Peso sempre na mesma perna.", "Empinar o bumbum arqueando a lombar.", "Ombro puxado pra trás e pra cima."],
    adaptar: {
      maisFacil: "Só divida o peso igual nas duas pernas.",
      maisDificil:
        "Teste no espelho: mãos no osso da lateral da cintura, dos dois lados. O lado mais alto costuma ser o encurtado: alongue a lateral da cintura dele. O glúteo médio do lado mais baixo é o que mais precisa do treino.",
    },
  },

  caminhada: {
    titulo: "Caminhada natural",
    praQueServe:
      "Andar solto, com o quadril acompanhando o passo sozinho. Sem passarela: pé cruzando na frente do outro força a pelve, chama atenção e piora o desnível. O natural vem de pelve nivelada, glúteo médio forte e passo do tamanho certo.",
    quanto: "2 min de atenção no começo do passeio dos cães, de segunda a sexta. No resto do passeio, só ande.",
    passos: [
      "Olhe pra frente, com o queixo paralelo ao chão.",
      "Deixe os pés caírem em duas linhas, na largura do quadril, sem cruzar na frente.",
      "Passo do seu tamanho, sem esticar a perna pra frente.",
      "Pise com o calcanhar e role até a ponta do pé.",
      "Divida o peso igual nas duas pernas, sem afundar no lado de sempre.",
      "Solte os braços perto do corpo, balançando sem travar.",
      "Ande assim por 2 min e depois solte a atenção.",
    ],
    esperas: [{ passo: 6, segundos: 120 }],
    praRenderMais:
      "O glúteo médio do treino (abdutora e a ponte de lado) segura a pelve nivelada a cada passo; sem ele, o quadril cai pro lado da perna no ar e o andar endurece. Alongar a frente do quadril do lado puxado solta o lado que trava.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "O andar parece seu, não ensaiado: os pés não se cruzam e os dois lados pisam com o mesmo peso.",
    errosComuns: [
      "Cruzar um pé na frente do outro, como em passarela.",
      "Rebolar de propósito: chama atenção e cansa a lombar.",
      "Olhar pro chão.",
    ],
    adaptar: {
      maisFacil: "Uma coisa por vez: hoje os pés em duas linhas; amanhã o passo sem esticar a perna.",
      maisDificil: "Mantenha as duas linhas puxando a guia ou carregando sacola.",
    },
  },

  "sentar-com-presenca": {
    titulo: "Sentar com presença",
    praQueServe:
      "O jeito de sentar que você quer levar pro dia a dia: joelhos juntos, pernas recolhidas ou de lado, tronco alto. Três posições da cadeira do trabalho ensinam isso; aqui é como levar pra fora dela.",
    quanto: "Sempre que sentar fora do trabalho: no ônibus, no sofá, à mesa. Sem contar.",
    passos: [
      `Escolha uma das três: ${TORNOZELOS}, ${CRUZADAS} ou ${DE_LADO}. O passo a passo de cada uma está no guia dela.`,
      "Antes de sentar, junte os joelhos.",
      "Sente com o quadril no fundo do assento.",
      "Monte a posição escolhida e cresça o tronco.",
      "Na próxima vez que sentar, use o outro lado.",
    ],
    praRenderMais:
      "Joelhos juntos sem apertar e mãos soltas no colo dão a mesma linha fechada da cadeira do trabalho, em qualquer banco. Alternar o lado continua valendo fora do trabalho.",
    comoSaberSeEstaCerto: "Você senta assim sem pensar, e quem vê só repara numa pessoa bem sentada.",
    errosComuns: ["Sempre o mesmo lado.", "Apertar os joelhos até cansar.", "Encolher o tronco junto com as pernas."],
    adaptar: {
      maisFacil: `Comece só por ${TORNOZELOS.toLowerCase()}.`,
      maisDificil: "Use as três no mesmo dia, trocando a cada vez que sentar.",
    },
  },

  "danca-livre": {
    titulo: "Uma música",
    praQueServe:
      "Dançar uma música porque deu vontade, não porque é tarefa. Solta o quadril, gasta energia e vai criando a base da dança. Sem cobrança: fazer é bônus, pular não conta contra nada.",
    quanto: "Uma música, num dia livre, se quiser, sem cobrança.",
    passos: [
      "No quarto, de porta fechada e com fone, ponha uma música de que você goste. Se alguém entrar, você está alongando: o movimento de quadril passa por mobilidade.",
      "Comece passando o peso de um pé pro outro na batida.",
      "Deixe o quadril ir junto com o pé que recebe o peso.",
      "Solte os braços e os ombros.",
      "Dance do seu jeito até a música acabar.",
    ],
    praRenderMais:
      "Música de ritmo médio, que dá vontade de mexer, é mais fácil que música rápida. O guia Uma música inteira, na dança, tem o passo a passo completo.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você termina a música com vontade de outra, não com alívio de ter acabado.",
    errosComuns: ["Transformar em obrigação.", "Ficar parada esperando saber dançar.", "Olhar no espelho o tempo todo, se isso trava."],
    adaptar: { maisFacil: "Meia música, ou só balançando sentada.", maisDificil: "Duas músicas seguidas." },
  },

  "uma-musica": {
    titulo: "Uma música inteira",
    praQueServe:
      "Dançar uma música do começo ao fim sem parar. Dança treina ritmo, equilíbrio e mobilidade de quadril sem parecer treino, e é o caminho pro andar solto e pra dançar numa festa.",
    quanto: "Uma música de ritmo médio, do começo ao fim. No quarto, com fone: se alguém entrar, é alongamento de quadril.",
    passos: [
      "Escolha uma música de ritmo médio de que você goste.",
      "Afaste os pés na largura do quadril, com os joelhos soltos.",
      "Passe o peso de um pé pro outro na batida: esse é o passo base.",
      "Deixe o quadril acompanhar o pé que recebe o peso.",
      "Solte os braços acompanhando o lado do quadril.",
      "Quando cansar ou errar, volte pro passo base em vez de parar.",
      "Vá até o fim da música.",
    ],
    praRenderMais:
      "O passo base é a âncora: sempre que travar ou perder a batida, volte pra ele. Repetir a mesma música por uma semana tira a vergonha do corpo mais rápido do que trocar todo dia.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "A música acaba e você não parou nenhuma vez.",
    errosComuns: ["Parar quando erra.", "Joelhos travados, retos.", "Começar com música rápida demais."],
    adaptar: {
      maisFacil: "Metade da música hoje e a outra metade amanhã.",
      maisDificil: "Dançar com alguém olhando: é o passo pra festa.",
    },
    praVoces: "Uma música a duas, na sala, é o ensaio da festa.",
  },

  rebolado: {
    titulo: "Dança", // o h1 bate com o nome do item (Task 26)
    praQueServe:
      "Rebolado com resistência: mover só o quadril (frente e trás, lado a lado, círculo e oito) com os joelhos dobrados, até aguentar uma música inteira. Dá força e controle de quadril e solta o movimento que a pelve trava.",
    quanto: "Terça e quinta: 8 de cada movimento e depois uma música inteira. No quarto, com fone: se alguém entrar, você está alongando o quadril.",
    passos: [
      "Afaste os pés na largura do quadril, joelhos dobrados e mãos na cintura.",
      "Leve o bumbum pra trás e depois encaixe pra frente, devagar: 8 vezes.",
      "Leve o quadril de um lado pro outro sem mexer os ombros: 8 vezes.",
      "Faça círculos com o quadril: 8 pra um lado e 8 pro outro.",
      "Desenhe um oito deitado com o quadril: 8 vezes.",
      "Ponha uma música e misture os quatro na batida, de joelhos dobrados, até ela acabar.",
      "No fim, respire fundo 2 vezes, soltando a barriga e o assoalho pélvico.",
    ],
    praRenderMais:
      "Comece cada movimento pelo lado que trava mais e dê a ele 2 repetições a mais, como o lado fraco no treino. Quanto mais dobrados os joelhos, mais resistência. Horizonte, quando duas músicas saírem fáceis: uma aula de pole dance.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Os ombros ficam parados enquanto o quadril mexe, e a música acaba antes das pernas.",
    errosComuns: [
      "Mexer o tronco junto, no lugar do quadril.",
      "Joelhos esticados: tira a resistência e joga tudo na lombar.",
      "Pressa: devagar e controlado vale mais que rápido.",
    ],
    adaptar: {
      maisFacil: "Joelhos quase retos e só os dois primeiros movimentos, segurando numa cadeira.",
      maisDificil: "Joelhos mais dobrados, duas músicas seguidas ou uma música mais rápida.",
    },
    praVoces: "Resistência e controle do quadril sustentam o ritmo a duas por mais tempo; o oito de joelhos dobrados é o mesmo movimento.",
  },
};

export const GINGADO = { itens: ITENS_GINGADO, instrucoes: INSTRUCOES_GINGADO } satisfies Fatia;
