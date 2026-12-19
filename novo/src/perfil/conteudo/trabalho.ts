import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";

// Fatia do trabalho sentada (E6, Task 11): o guia de como sentar (item "Posição da vez", que abre o bloco da posição
// da vez), as 7 posições que o motor alterna a cada pausa (PERFIL.posicoes.ordem), as pausas e o 20-20-20.
//
// - Fonte: objetivo-2026-12 §3 (como sentar, as 7 variações e as pausas); docs/OBJETIVO.md; a pelve com desnível
//   funcional (alternar o lado e não reforçar o lado que já puxa); pesquisa de 2026-12-18 (revisão de escopo de 2025
//   sobre lombar e sentar; pausas ativas com troca de postura; cruzar a perna do mesmo lado e assimetria da pelve;
//   20-20-20 com evidência fraca). Os links ficam no relatório da tarefa, fora do repositório.
// - Discrição: o título da posição vai na notificação da pausa ("Agora: <título>") e aparece no trabalho. Rótulo e
//   título só descrevem o corpo na cadeira; o porquê fica no texto, que só abre com a tela.
// - O intervalo e o começo da pausa moram em metas (PAUSA_TRABALHO), o mesmo número dos lembretes.

const UTIL = [1, 2, 3, 4, 5];
// O intervalo da pausa é o configurado em /ajustes (o padrão mora em PAUSA_TRABALHO): o texto diz "a cada pausa" e
// nunca o número, que mudaria de um lado e ficaria velho do outro (Task 26).
const UMA_PAUSA = "Até a próxima pausa";

/**
 * A ordem das posições da vez (rodada 1 da revisão): nenhuma das que torcem a pelve (pernas cruzadas, de lado, pé
 * recolhido) seguida de outra; entre elas entra uma reta (encosto, ponta do assento, em pé, tornozelos com os joelhos
 * juntos). Na volta da lista, tornozelos → encosto. A assimetria da pelve sobe dentro de 30 min sentada de lado ou cruzada, por
 * isso as que torcem vão até uns 20 min, com troca do lado no meio, e voltam pro encosto.
 */
export const ORDEM_POSICOES: readonly Id[] = [
  "sentar-apoiada", "sentar-pernas-cruzadas", "sentar-ativa", "sentar-de-lado", "em-pe", "sentar-pe-recolhido", "sentar-tornozelos",
];

const item = (id: string, nome: string, resumo: string, extra: Partial<ItemRotina> = {}): ItemRotina => ({
  id, nome, resumo, periodo: "no-trabalho", dias: UTIL, instrucao: id, atributo: "trabalho", ...extra,
});

export const ITENS_TRABALHO: ItemRotina[] = [
  item("como-sentar", "Posição da vez", "troque a cada pausa", { alvo: { tipo: "posicao" } }),
  item("pausas", "Pausas", "levantar e se mexer 1 a 2 min"),
  item("olhos", "20-20-20", "olhar longe a cada 20 min"),
];

const APOIADA = "Sente apoiada, com o quadril no fundo do assento.";

export const INSTRUCOES_TRABALHO: Record<Id, Instrucao> = {
  "como-sentar": {
    titulo: "Como sentar",
    praQueServe:
      "A base de toda posição do expediente. Sentar assim tira carga da lombar e do pescoço e deixa a pelve reta, sem puxar pra um lado. E nenhuma posição é boa por horas: a melhor postura é a próxima. Por isso a posição muda a cada pausa.",
    quanto: "Ajustar a cadeira e a tela: uma vez. A posição da vez: uma a cada pausa, no expediente. O intervalo é o dos lembretes, nos Ajustes.",
    passos: [
      "Apoie os pés inteiros no chão. Se não alcançar, ponha uma caixa ou uma resma de papel embaixo deles.",
      "Ajuste a altura da cadeira até os joelhos ficarem mais ou menos na altura do quadril.",
      "Sente com o quadril encostado no fundo do assento.",
      "Incline o encosto um pouco pra trás, entre 100 e 110°, apoiando a lombar.",
      "Apoie os antebraços com os cotovelos a uns 90° e os ombros soltos, sem subir.",
      "Deixe o topo do monitor na altura dos olhos, a mais ou menos um braço de distância.",
      "Se cruzar as pernas, alterne o lado a cada vez: cruzar sempre a mesma puxa a pelve pra um lado.",
      "Na pausa, levante e volte na posição da vez que aparece aqui.",
    ],
    praRenderMais:
      "Comece cada dia cruzando ou inclinando pelo lado que você usa menos. O hábito de sempre puxa a pelve pro lado de sempre, e é isso que faz uma perna parecer maior. A troca a cada pausa faz o resto sem você pensar.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Os pés não ficam pendurados, a lombar encosta sem você fazer força e, no fim do expediente, o quadril e o pescoço não estão duros.",
    errosComuns: [
      "Sentar na beirada, longe do encosto, o dia inteiro.",
      "Pés pendurados ou apoiados só na ponta.",
      "Monitor baixo, que puxa o pescoço pra frente.",
      "Cruzar sempre a mesma perna.",
      "Ficar horas na mesma posição, mesmo na certa.",
    ],
    adaptar: {
      maisFacil: "Cadeira sem ajuste: um casaco dobrado atrás da lombar e a resma embaixo dos pés resolvem quase tudo.",
      maisDificil: "No notebook: suba a tela com um suporte ou uma pilha de livros e use teclado e mouse separados.",
    },
  },

  "sentar-apoiada": {
    titulo: "Costas no encosto",
    praQueServe:
      "A posição base: a que menos cansa a lombar. É a de partida e a que você usa sempre que não souber qual escolher.",
    quanto: `${UMA_PAUSA}, depois troque.`,
    passos: [
      "Apoie os pés inteiros no chão, ou na resma.",
      "Encoste o quadril no fundo do assento.",
      "Deixe a lombar apoiada no encosto, um pouco reclinado.",
      "Solte os ombros e apoie os antebraços.",
    ],
    praRenderMais:
      "Com as costas apoiadas de verdade, o corpo não faz força pra ficar reto e o ombro não sobe. Encosto reto demais: uma almofada pequena atrás da lombar.",
    comoSaberSeEstaCerto: "Você solta os ombros e respira fundo sem desmontar a posição.",
    errosComuns: ["Escorregar o quadril pra frente e sentar no meio das costas.", "Encosto reto demais, que empurra você pra frente."],
    adaptar: {
      maisFacil: "Encosto que não reclina: almofada ou casaco atrás da lombar.",
      maisDificil: "Junte os joelhos, alinhados, sem apertar: é a base do sentar com presença.",
    },
  },

  "sentar-ativa": {
    titulo: "Na ponta do assento",
    praQueServe:
      "Acordar o tronco: sem o encosto, os músculos das costas e da barriga seguram você. Quebra o tempo largada na cadeira.",
    quanto: "5 a 10 min logo depois da pausa; mais que isso cansa e você começa a curvar. Depois volte pro encosto.",
    passos: [
      "Escorregue até a metade da frente do assento.",
      "Afaste os pés na largura do quadril, firmes no chão.",
      "Sente em cima dos ossinhos do bumbum, sem rolar o quadril pra trás.",
      "Cresça o topo da cabeça pro teto e solte os ombros.",
      "Puxe o umbigo de leve pra dentro e respire normal.",
      "Quando começar a curvar, volte a encostar.",
    ],
    praRenderMais:
      "O umbigo puxado de leve é o mesmo músculo do vacuum, em intensidade baixa: um trabalho discreto da cintura enquanto você digita.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "O peso fica nos dois ossinhos por igual e a lombar tem a curva natural, sem arquear.",
    errosComuns: ["Passar do limite e curvar no fim.", "Arquear a lombar pra parecer reta.", "Jogar o peso num lado só."],
    adaptar: {
      maisFacil: "Fique só até sentir cansar e volte pro encosto.",
      maisDificil: "Junte os joelhos e mantenha alinhados enquanto trabalha.",
    },
  },

  "sentar-tornozelos": {
    titulo: "Tornozelos cruzados",
    praQueServe:
      "Joelhos juntos e pés recolhidos: um sentar fechado e alongado que não torce a pelve como cruzar a coxa. É também o jeito de sentar que você quer levar pro dia a dia.",
    quanto: `${UMA_PAUSA}; troque o tornozelo de cima no meio do tempo.`,
    passos: [
      APOIADA,
      "Junte os joelhos.",
      "Leve os pés pra trás, embaixo da cadeira.",
      "Cruze os tornozelos, um por cima do outro.",
      "No meio do tempo, alterne qual tornozelo fica por cima.",
    ],
    praRenderMais:
      "Mantenha os joelhos juntos sem apertar: a parte de dentro da coxa trabalha leve e a linha das pernas fica fechada.",
    comoSaberSeEstaCerto: "Joelhos juntos, o quadril reto no assento e nada de incômodo atrás do joelho.",
    errosComuns: ["Sempre o mesmo tornozelo por cima.", "Abrir os joelhos e deixar só os pés cruzados."],
    adaptar: {
      maisFacil: "Só junte os pés, sem cruzar.",
      maisDificil: "Sente ativa na ponta do assento nessa posição por alguns minutos.",
    },
  },

  "sentar-pernas-cruzadas": {
    titulo: "Pernas cruzadas",
    praQueServe:
      "Coxa sobre coxa. É confortável e tem um desenho bonito, mas é a que mais puxa a pelve pra um lado. Por isso é curta, com troca de lado no meio.",
    quanto: "Até uns 20 min: troque a perna de cima no meio e depois volte pro encosto até a próxima pausa.",
    passos: [
      APOIADA,
      "Cruze uma coxa por cima da outra, perto do joelho.",
      "Deixe o pé de cima solto, apontando pra baixo.",
      "Mantenha os dois lados do bumbum no assento.",
      "No meio do tempo, troque: a outra perna por cima.",
    ],
    praRenderMais:
      "Comece pela perna que você cruza menos. Estudos pequenos ligam cruzar sempre do mesmo lado à pelve inclinada pro lado preferido; alternar tira esse peso.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "O peso fica nos dois lados do bumbum. Se um lado sai do assento, descruze.",
    errosComuns: ["Sempre a mesma perna por cima.", "Ficar cruzada até a próxima pausa, sem voltar pro encosto.", "Tirar um lado do bumbum do assento."],
    adaptar: {
      maisFacil: "Troque por tornozelos cruzados, que torce menos.",
      maisDificil: "Mantenha o tronco reto e os ombros nivelados enquanto cruza.",
    },
  },

  "sentar-de-lado": {
    titulo: "Pernas de lado",
    praQueServe:
      "Joelhos juntos e as duas pernas inclinadas pro mesmo lado: um sentar com presença, fechado e alongado. A rotação leve do quadril quebra a mesmice da cadeira.",
    quanto: "Até uns 20 min: troque o lado no meio e depois volte pro encosto até a próxima pausa.",
    passos: [
      APOIADA,
      "Junte os joelhos e os pés.",
      "Incline as duas pernas pro mesmo lado, com os pés juntos no chão.",
      "Mantenha o tronco de frente pra mesa.",
      "No meio do tempo, leve as pernas pro outro lado.",
    ],
    praRenderMais:
      "Comece pelo lado que você usa menos e deixe o peso nos dois ossinhos do bumbum: assim a posição não reforça o lado que já puxa.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Joelhos juntos sem esforço, o tronco de frente e nenhuma torção na lombar.",
    errosComuns: ["Sempre o mesmo lado.", "Girar o tronco junto com as pernas."],
    adaptar: {
      maisFacil: "Incline pouco as pernas.",
      maisDificil: "Estique a ponta dos pés de leve, mantendo os joelhos juntos.",
    },
  },

  "sentar-pe-recolhido": {
    titulo: "Um pé recolhido",
    praQueServe:
      "Um pé à frente e o outro puxado pra trás, embaixo da cadeira. Muda o ângulo do quadril e alonga de leve a frente do quadril de trás, que encurta com horas sentada.",
    quanto: `${UMA_PAUSA}; alterne o pé de trás no meio do tempo.`,
    passos: [
      APOIADA,
      "Deixe um pé apoiado à frente.",
      "Puxe o outro pé pra trás, embaixo da cadeira, apoiado na ponta.",
      "Mantenha os joelhos na largura do quadril.",
      "No meio do tempo, alterne os pés.",
    ],
    praRenderMais: "Se a frente de um quadril está mais dura, comece com esse pé atrás: é o lado encurtado que puxa a pelve.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Um alongamento leve na frente da coxa de trás, sem dor no joelho.",
    errosComuns: ["O tempo todo com o mesmo pé atrás.", "Forçar o pé de trás até doer o joelho."],
    adaptar: {
      maisFacil: "Recolha o pé só um pouco.",
      maisDificil: "Faça na ponta do assento, sentada ativa.",
    },
  },

  "em-pe": {
    titulo: "Em pé",
    praQueServe:
      "Tirar o corpo da cadeira: em pé o quadril abre, o glúteo trabalha e a circulação das pernas volta. Interromper o tempo sentada também baixa a glicose depois das refeições.",
    quanto: "Quando der: alguns minutos em pé lendo, numa ligação ou numa conversa. Se não der, fique com as costas no encosto.",
    passos: [
      "Levante com os pés na largura do quadril.",
      "Divida o peso igual nas duas pernas.",
      "Destrave os joelhos, sem esticar até o fim.",
      "Solte os ombros pra baixo e pra trás.",
      "Leia, atenda ou converse assim enquanto der.",
    ],
    praRenderMais:
      "Jogar o peso sempre na mesma perna reforça a pelve torta; dividir igual é o que ajuda. Se der pra andar em vez de ficar parada, ande: caminhar leve vale mais que ficar em pé.",
    comoSaberSeEstaCerto: "Os dois pés pesam igual no chão e a lombar não reclama.",
    errosComuns: ["Apoiar o peso num quadril só.", "Travar os joelhos pra trás."],
    adaptar: {
      maisFacil: "Só levante e sente de novo.",
      maisDificil: "Aperte o glúteo devagar algumas vezes enquanto está em pé.",
    },
  },

  pausas: {
    titulo: "Pausas",
    praQueServe:
      "Quebrar o tempo sentada. Pausa ativa com troca de posição é o que tem melhor evidência contra dor e desconforto no trabalho, e caminhar leve baixa a glicose depois das refeições. É também a hora de trocar a posição da vez.",
    quanto: "1 a 2 min a cada pausa, no expediente. O intervalo é o dos lembretes, nos Ajustes.",
    passos: [
      "Levante da cadeira.",
      "Caminhe até o bebedouro, a janela ou o corredor.",
      "Em pé, faça 10 contrações de glúteo: aperte devagar, segure um instante e solte.",
      "Em casa, troque as contrações por 1 série de 10 pontes no chão.",
      "Volte e sente na posição da vez.",
    ],
    praRenderMais:
      "Leve a garrafa e beba na ida: no calor, a pausa é a melhor hora da água. A contração de glúteo é discreta e acorda o glúteo depois de horas sentada em cima dele.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você volta com os ombros mais baixos e já sabe qual é a posição da vez.",
    errosComuns: ["Levantar e ficar rolando o celular.", "Pular a pausa quando o trabalho aperta: é quando mais precisa."],
    adaptar: {
      maisFacil: "Só levante, solte os ombros e sente de novo.",
      maisDificil: "Suba e desça um lance de escada.",
    },
  },

  olhos: {
    titulo: "20-20-20",
    praQueServe: "Descansar o foco dos olhos de horas de tela perto.",
    quanto: "20 segundos, a cada 20 min de tela.",
    passos: ["Olhe pra algo a uns 6 metros de distância por 20 segundos.", "Pisque devagar algumas vezes."],
    esperas: [{ passo: 0, segundos: 20 }],
    praRenderMais:
      "A conta exata tem evidência fraca; o que ajuda de fato é tirar o olho da tela com frequência e piscar. Junte com a pausa e com a janela.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Os olhos não ardem nem embaçam no fim da tarde.",
    errosComuns: ["Olhar pra outra tela.", "Esquecer de piscar."],
    adaptar: { maisFacil: "Só levante a cabeça e olhe pela janela.", maisDificil: "Feche os olhos por alguns instantes depois." },
  },
};

export const TRABALHO = { itens: ITENS_TRABALHO, instrucoes: INSTRUCOES_TRABALHO } satisfies Fatia;
