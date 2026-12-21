import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina, Periodo } from "@/catalogo/tipos";
import { CAMINHADA_INCLINADA_MIN, JOELHO_PAREDE_REF_CM, PASSOS_DIA } from "../objetivo/metas";
import { num } from "./ajuda";
import { EXERCICIOS_CONSTRUCAO, INSTRUCOES_CONSTRUCAO } from "./exercicios-construcao";
import { EXERCICIOS_INFERIOR, INSTRUCOES_INFERIOR } from "./exercicios-inferior";
import { EXERCICIOS_SUPERIOR, INSTRUCOES_SUPERIOR } from "./exercicios-superior";
import { TREINOS } from "./treinos";
import { FASES_COM_DESENHO, TREINOS_FASES, type FaseComDesenho } from "./treinos-fases";
import { desenhoJoelhoNaParede } from "./desenhos-treino";

// Fatia do treino (E6, Tasks 2 e 4): os itens treino-* de cada fase, as instruções do dia de baixo e de cima por fase,
// os itens do dia que movem o corpo fora do treino (mobilidade de quadril, vacuum, cães, passos, caminhada inclinada) e o guia
// do joelho na parede. Os exercícios moram em exercicios-*.ts e os treinos em treinos.ts (Fundação, ids da E3) e
// treinos-fases.ts (Construção em diante). As fases (conteudo/fases.ts) dão a cada fase só os itens treino-* dela.

// O item do treino abre a sessão (alvo) e usa a instrução do dia de baixo ou de cima, por isso não passa por item().

/**
 * "Hoje só o essencial" (OBJETIVO §6): no dia sem energia, o mínimo do treino conta como treino. O motor já aceita:
 * "Terminar treino" com séries faltando pergunta "Terminar assim mesmo?" e marca o item do dia (conta na sequência).
 */
const essencial = (oQue: string) => `Hoje só o essencial: ${oQue}. Depois, Terminar treino e Terminar assim mesmo: conta como treino.`;
const treino = (treinoId: string, nome: string, resumo: string, dia: number, parte: "inferior" | "superior", instrucao = `i-treino-${parte}`): ItemRotina => ({
  id: `treino-${treinoId}`, nome: `Treino · ${nome}`, resumo, periodo: "depois-trabalho", dias: [dia],
  instrucao, atributo: parte, alvo: { tipo: "treino", treino: treinoId },
});

/** Os 5 itens da Fundação (ids da E3, fixos: as marcações guardam por id). */
export const ITENS_TREINO_FUNDACAO: ItemRotina[] = [
  treino("inferior-a", "Inferior A", "glúteo pesado: hip thrust e leg press", 1, "inferior"),
  treino("superior-a", "Superior A", "costas e peito de cima", 2, "superior"),
  treino("inferior-b", "Inferior B", "glúteo e parte de trás da coxa", 3, "inferior"),
  treino("superior-b", "Superior B", "costas, peito de cima e ombro de trás", 4, "superior"),
  treino("inferior-c", "Inferior C", "glúteo pesado e frente da coxa", 5, "inferior"),
];

// Da Construção em diante: os mesmos dias e nomes; o resumo fala do que mudou (peso livre, braço leve).
const RESUMO: Record<string, string> = {
  "Inferior A": "glúteo pesado: hip thrust com barra e búlgaro",
  "Superior A": "costas, peito de cima e braço leve",
  "Inferior B": "glúteo: stiff, coice e abdutora",
  "Superior B": "costas, peito de cima, braço leve e glúteo",
  "Inferior C": "glúteo pesado e frente da coxa",
};
// Construção e Preparação usam o dia da Construção; as três fases depois usam o dia de manutenção.
const SUFIXO: Record<FaseComDesenho, string> = { construcao: "construcao", preparacao: "construcao", adaptacao: "th", forma: "th", manutencao: "th" };
const parteDo = (id: string) => (id.startsWith("inferior-") ? "inferior" : "superior");

/** Os itens treino-* por fase: cada fase só com os dos treinos dela. */
export const ITENS_TREINO_POR_FASE: Record<string, ItemRotina[]> = {
  fundacao: ITENS_TREINO_FUNDACAO,
  ...Object.fromEntries(
    FASES_COM_DESENHO.map((f) => [
      f,
      TREINOS_FASES.filter((t) => t.fase === f).map((t) =>
        treino(t.id, t.nome, RESUMO[t.nome], t.diaSemana, parteDo(t.id), `i-treino-${parteDo(t.id)}-${SUFIXO[f]}`)),
    ]),
  ),
};
export const ITENS_TREINO: ItemRotina[] = Object.values(ITENS_TREINO_POR_FASE).flat();

// ─── Itens do dia que movem o corpo fora do treino (todas as fases) ─────────────────────────

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];
const item = (id: string, nome: string, resumo: string, periodo: Periodo, dias: number[], atributo: string): ItemRotina =>
  ({ id, nome, resumo, periodo, dias, instrucao: id, atributo });
const passosDoDia = PASSOS_DIA.toLocaleString("pt-BR");
const [caminhadaMin, caminhadaMax] = CAMINHADA_INCLINADA_MIN;
const caminhadaFaixa = `${caminhadaMin} a ${caminhadaMax} min`;

export const ITENS_MOVIMENTO: ItemRotina[] = [
  item("mobilidade-quadril", "Mobilidade de quadril", "4 min · borboleta, 90/90 e adutor", "antes-trabalho", TODO, "mobilidade"),
  // OBJETIVO §8: "vacuum em casa todo dia, fora dos treinos de academia" (Tasks 13/14, rodada 1). Antes do café.
  item("vacuum", "Vacuum", "3 min · barriga pra dentro", "antes-trabalho", TODO, "cintura"),
  item("caminhada-inclinada", "Caminhada inclinada", `${caminhadaFaixa} depois do treino, quando der`, "depois-trabalho", UTIL, "cintura"),
  item("caes", "Passeio com os cães", "conta nos passos do dia", "depois-trabalho", TODO, "caes"),
  item("passos-dia", "Passos do dia", `${passosDoDia} passos, sem correr`, "depois-trabalho", TODO, "cintura"),
];

// ─── Instruções do dia de treino, por fase ───────────────────────────────────────────────

const AGUA =
  "Encha a garrafa antes de começar e beba uns goles entre um exercício e outro: no calor, a força cai antes de a sede chegar.";
// OBJETIVO §5: toda sessão, em toda fase, tem aquecimento específico do dia, séries de preparação no primeiro exercício
// pesado (fora das séries da semana), miolo, cardio e alongamento do que treinou. Os passos ficam no item do treino, que
// ela abre antes de "Abrir o treino". Aquecimento ~7 min e alongamento ~3 min: fora do miolo de 60 min (OBJETIVO §4).
// Exposição baixa na academia (OBJETIVO §8, item 2): nada de deitar nem ajoelhar no chão; tudo em pé ou sentada no banco.
const AQUECER_GERAL = "Aqueça 5 min na bicicleta ou na esteira, leve, num ritmo em que dá pra conversar.";
const AQUECER_INFERIOR =
  "Acorde o quadril, sem pausa: 10 agachamentos sem peso, 10 avanços pra trás alternando e 10 passos de lado pra cada lado, joelhos apontando pros pés.";
const AQUECER_SUPERIOR =
  "Acorde costas e ombros, sem pausa: 10 círculos grandes de braço pra trás, 10 remadas na polia com pouco peso e 10 aberturas de braço, juntando as escápulas.";
const PONTE = "Faça a ponte de uma perna, só no lado direito, devagar e com a pausa no topo.";
const preparo = (onde: string) =>
  `Preparação ${onde}: 8 repetições com metade do peso de trabalho e, depois de um descanso curto, 5 com três quartos. Não marque: não conta como série.`;
const PREPARO_INFERIOR = preparo("no hip thrust");
const PREPARO_SUPERIOR = preparo("na remada (o 1º exercício)");
const SESSAO = "Faça os exercícios na ordem da sessão, marcando cada série. Aparelho ocupado: troque pela alternativa e siga.";
// A caminhada é item do dia próprio (caminhada-inclinada): aqui só lembra dela, pra não marcar a mesma coisa duas vezes.
const CAMINHADA = "Se der, faça a caminhada inclinada (item do dia).";
// Alongamento do que treinou: um passo por posição, cada um com o cronômetro (30 s de cada lado = 60 s).
const ALONGAR_INFERIOR = [
  "Alongue a frente do quadril: em pé, passo longo, joelho de trás um pouco dobrado, bumbum contraído, leve o quadril pra frente. 30 s, troque, 30 s.",
  "Alongue o glúteo: sentada no banco, tornozelo direito sobre o joelho esquerdo (um 4), incline o tronco reto pra frente. 30 s, troque, 30 s.",
  "Alongue a parte de trás da coxa: calcanhar num banco baixo, perna esticada, incline o tronco reto pra frente até puxar. 30 s, troque, 30 s.",
];
const ALONGAR_SUPERIOR = [
  "Alongue o peito: antebraço apoiado num batente ou na coluna, cotovelo na altura do ombro, gire o corpo pro lado contrário. 30 s, troque, 30 s.",
  "Alongue as costas: segure num apoio na altura da cintura, braços esticados, e leve o quadril pra trás, deixando o peito descer. 30 s.",
  "Solte a lombar: sentada no banco, pés no chão e afastados, deixe o tronco cair devagar entre as pernas, braços soltos, respirando. 30 s.",
];
const ESPERAS_ALONGAR_INFERIOR = [60, 60, 60];
const ESPERAS_ALONGAR_SUPERIOR = [60, 30, 30];

/** Passos e cronômetros do dia de treino: aquecimento (geral + específico), preparação, miolo, cardio e alongamento. */
function sessaoCompleta(parte: "inferior" | "superior"): Pick<Instrucao, "passos" | "esperas"> {
  const inferior = parte === "inferior";
  const alongar = inferior ? ALONGAR_INFERIOR : ALONGAR_SUPERIOR;
  const tempos = inferior ? ESPERAS_ALONGAR_INFERIOR : ESPERAS_ALONGAR_SUPERIOR;
  const passos = [
    AQUECER_GERAL,
    inferior ? AQUECER_INFERIOR : AQUECER_SUPERIOR,
    AGUA,
    ...(inferior ? [PONTE] : []),
    inferior ? PREPARO_INFERIOR : PREPARO_SUPERIOR,
    SESSAO,
    CAMINHADA,
    ...alongar,
  ];
  const inicioAlongar = passos.length - alongar.length;
  return {
    passos,
    esperas: [{ passo: 0, segundos: 300 }, ...tempos.map((segundos, k) => ({ passo: inicioAlongar + k, segundos }))],
  };
}
const QUANTO_DIA = "O treino do dia está na sessão: séries, repetições e descanso de cada exercício.";
const CALOR = "Treinar no calor sem beber → a garrafa cheia vai junto; se ficar tonta ou enjoada, pare, sente num lugar fresco e beba.";

export const INSTRUCOES_TREINO: Record<Id, Instrucao> = {
  "i-treino-inferior": {
    praQueServe:
      "O treino de baixo do dia: bumbum e coxa crescendo, que é a prioridade da Fundação. A ponte do lado direito vem antes pra ensinar o glúteo direito a fazer a força.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("inferior"),
    praRenderMais: "Chegue perto da falha (sobrando 1–2 repetições) nas séries de trabalho. É isso que faz crescer, não o número de exercícios.",
    comoSaberSeEstaCerto:
      "Você sai com o bumbum e a coxa cansados, não a lombar nem os joelhos. As últimas repetições de cada série saem difíceis, sem a forma se desfazer.",
    errosComuns: [
      "Pular o aquecimento por pressa → são poucos minutos, e o hip thrust sai melhor.",
      "Marcar a preparação como série → ela não conta; marque só as séries de trabalho.",
      "Esperar o aparelho liberar → troque pela alternativa e siga; a sessão guarda o que você fez em cada um.",
      "Parar toda série longe do limite → nas séries de trabalho, as últimas repetições precisam sair difíceis.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a ponte e o hip thrust"),
      maisDificil: "Dia bom: faça a caminhada inclinada até o fim da faixa.",
    },
  },
  "i-treino-superior": {
    praQueServe:
      "O treino de cima do dia: costas e postura, peito de cima e ombro de trás, com a barriga firme no fim. Ombro de lado pesado e braço ficam de fora: alargam o tronco e não combinam com o desenho que você quer.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("superior"),
    praRenderMais: "Chegue perto da falha (sobrando 1–2 repetições) nas séries de trabalho. Nas remadas, puxe juntando as escápulas e pare com o cotovelo na linha do tronco.",
    comoSaberSeEstaCerto:
      "Você sente as costas e a parte de trás do ombro, não o pescoço nem o braço. Os ombros terminam o treino mais baixos e mais pra trás do que começaram.",
    errosComuns: [
      "Subir os ombros em direção às orelhas nas remadas → desça os ombros antes de puxar.",
      "Pesar demais e roubar com o tronco → menos peso e movimento limpo.",
      "Marcar a preparação como série → ela não conta; marque só as séries de trabalho.",
      "Pular o exercício de barriga no fim → é ele que segura a lombar no hip thrust.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a remada e a extensão lombar"),
      maisDificil: "Dia bom: faça a caminhada inclinada até o fim da faixa.",
    },
  },

  // Construção e Preparação: peso livre preferido, mais volume de glúteo, braço leve.
  "i-treino-inferior-construcao": {
    praQueServe:
      "O treino de baixo da Construção: o máximo de bumbum e coxa, com peso livre como preferido. O músculo construído agora é o que fica depois.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("inferior"),
    praRenderMais:
      "Nas máquinas, chegue perto da falha (sobrando 1–2 repetições). No peso livre, pare uma repetição antes de a forma quebrar. Suba a carga quando todas as séries chegarem no máximo da faixa.",
    comoSaberSeEstaCerto:
      "A carga do hip thrust sobe de semana em semana ou de quinze em quinze dias. Você sai com o bumbum e a coxa cansados, não a lombar nem os joelhos.",
    errosComuns: [
      "Pular as séries de preparação → o peso livre pesado pede o corpo pronto; são poucos minutos.",
      "Repetir a mesma carga por semanas → quando bater o máximo da faixa em todas as séries, suba o menor degrau.",
      "Levar o peso livre até a falha → pare uma antes; a máquina é que vai até o limite.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a ponte, o hip thrust e a abdutora"),
      maisDificil: "Dia bom: faça a caminhada inclinada até o fim da faixa.",
    },
  },
  "i-treino-superior-construcao": {
    praQueServe:
      "O treino de cima da Construção: costas e postura, peito de cima, braço leve pra força e um exercício de bumbum. Ombro de lado pesado continua de fora: alarga o tronco.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("superior"),
    praRenderMais:
      "No braço, pare com duas repetições sobrando: é força, não volume. Nas remadas, puxe juntando as escápulas e pare com o cotovelo na linha do tronco.",
    comoSaberSeEstaCerto:
      "Você sente as costas, o peito de cima e o bumbum; o braço cansa sem queimar. Os ombros terminam mais baixos e mais pra trás do que começaram.",
    errosComuns: [
      "Fazer série a mais de braço porque sobrou tempo → o volume baixo é o que segura o braço sem crescer.",
      "Subir os ombros em direção às orelhas nas remadas → desça os ombros antes de puxar.",
      "Pular o exercício de bumbum → ele completa a semana de glúteo.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a remada, o supino inclinado e a extensão"),
      maisDificil: "Dia bom: faça a caminhada inclinada até o fim da faixa.",
    },
  },

  // Adaptação, Forma e Manutenção: a melhor estimativa de hoje (as fases avisam pra revisar ao chegar).
  "i-treino-inferior-th": {
    praQueServe:
      "O treino de baixo desta fase: segurar o bumbum e a coxa que você construiu. A carga continua pesada; o número de séries é menor. Escrito antes de você chegar aqui: revise com o seu corpo de agora.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("inferior"),
    praRenderMais:
      "O que segura o músculo é a carga: tente manter o peso do hip thrust e do agachamento mesmo com menos séries. Se a força cair, baixe as repetições antes de baixar o peso.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "A carga dos exercícios principais fica parecida mês a mês. A medida do quadril não cai junto com a cintura.",
    errosComuns: [
      "Tirar peso pra fazer mais repetições → mantenha o peso e faça menos repetições.",
      "Cansaço maior que o de antes e treinar igual → dia ruim, faça só o principal; conta como treino.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a ponte, o hip thrust e a abdutora"),
      maisDificil: "Dia bom: uma série a mais no hip thrust.",
    },
  },
  "i-treino-superior-th": {
    praQueServe:
      "O treino de cima desta fase: costas e postura, peito de cima e braço leve, com carga pesada e menos séries. Escrito antes de você chegar aqui: revise com o seu corpo de agora.",
    quanto: QUANTO_DIA,
    ...sessaoCompleta("superior"),
    praRenderMais:
      "Mantenha a carga das remadas e do supino inclinado; se a força cair, baixe as repetições antes do peso. Nas remadas, pare com o cotovelo na linha do tronco.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente as costas e o peito de cima. Os ombros terminam mais baixos e mais pra trás do que começaram.",
    errosComuns: [
      "Subir os ombros em direção às orelhas nas remadas → desça os ombros antes de puxar.",
      "Tirar peso pra fazer mais repetições → mantenha o peso e faça menos repetições.",
      CALOR,
    ],
    adaptar: {
      maisFacil: essencial("a remada e o supino inclinado"),
      maisDificil: "Dia bom: faça a caminhada inclinada até o fim da faixa.",
    },
  },

  // ─── Itens do dia ───
  "mobilidade-quadril": {
    praQueServe:
      "Abrir o quadril: a parte de dentro da coxa e a rotação do quadril. Ajuda o agachamento a ir mais fundo e deixa o quadril mais solto pro resto do dia.",
    quanto: "4 min, uma posição por minuto, todo dia; na segunda, quarta e sexta (treino de baixo), mais 1 min de tornozelo. Mais tempo do que isso não traz ganho a mais.",
    passos: [
      "Borboleta: sentada no chão, junte as solas dos pés e deixe os joelhos caírem pros lados. Fique 1 min.",
      "90/90 com a perna direita na frente: as duas pernas dobradas em ângulo reto, uma na frente e outra do lado. Tronco reto. Fique 1 min.",
      "Troque: 90/90 com a perna esquerda na frente. Fique 1 min.",
      "Adutor: sentada, abra as pernas esticadas em V até sentir a parte de dentro da coxa e incline o tronco pra frente, costas retas. Fique 1 min.",
      "Tornozelo, só na segunda, quarta e sexta: de pé, de frente pra parede, leve o joelho até ela e volte, sem tirar o calcanhar do chão. 10 vezes de cada lado (o teste do joelho na parede mede o ganho).",
    ],
    esperas: [{ passo: 0, segundos: 60 }, { passo: 1, segundos: 60 }, { passo: 2, segundos: 60 }, { passo: 3, segundos: 60 }],
    praRenderMais:
      "Solte o ar devagar e deixe o peso do corpo fazer o trabalho; a cada expiração, desça um pouco mais. Constância vale mais que força: todo dia, poucos minutos.",
    comoSaberSeEstaCerto: "Puxa na parte de dentro da coxa e em volta do quadril, num desconforto leve, sem dor no joelho.",
    errosComuns: [
      "Forçar os joelhos pra baixo com a mão → deixe cair sozinhos.",
      "Arredondar as costas pra ir mais longe → tronco reto, mesmo indo menos.",
      "Prender a respiração → solte o ar devagar.",
    ],
    adaptar: {
      maisFacil: "Sente em cima de uma almofada ou dobra de toalha.",
      maisDificil: "Na borboleta, incline o tronco pra frente com as costas retas.",
    },
    praVoces:
      "Quadril aberto deixa confortáveis, por mais tempo, as posições de joelhos e de quadril aberto, sem a parte de dentro da coxa puxar.",
  },
  vacuum: {
    praQueServe:
      "Treinar o transverso, o músculo fundo que fecha a barriga como uma cinta. Com ele forte, a barriga fica mais recolhida em pé e a cintura aparece mais. Não tira gordura: isso é do déficit e da caminhada.",
    quanto: "Uns 3 min, toda manhã, antes do café, de estômago vazio. 5 vezes de 15 s.",
    passos: [
      "Deite de costas, joelhos dobrados e pés apoiados.",
      "Puxe o ar pelo nariz e solte todo o ar pela boca, devagar, até esvaziar.",
      "Sem puxar ar, leve o umbigo pra dentro e pra cima, na direção da coluna.",
      "Segure 15 s respirando curto, só pelo peito, sem soltar a barriga.",
      "Solte a barriga e respire normal por 15 s.",
      "Repita até completar 5 vezes.",
    ],
    esperas: [{ passo: 3, segundos: 15 }, { passo: 4, segundos: 15 }],
    praRenderMais:
      "Depois de umas 2 semanas fácil deitada, faça de quatro apoios e, depois, sentada no trabalho, até 20 s. Os estudos mostram o músculo ficando mais grosso, não a cintura medida menor: é ajuda, não atalho.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "A barriga afunda abaixo das costelas e fica firme ao toque; costelas e ombros não sobem, o bumbum fica solto.",
    errosComuns: [
      "Puxar o ar pra barriga entrar → solte o ar antes; quem puxa é o músculo.",
      "Erguer costelas e ombros → só o umbigo vai pra dentro.",
      "Prender o ar até ficar tonta → respire curto pelo peito; tontura é sinal pra parar.",
      "Fazer logo depois de comer → antes do café.",
    ],
    adaptar: {
      maisFacil: "3 vezes de 10 s, deitada.",
      maisDificil: "De quatro apoios ou sentada, 20 s cada, e uma série a mais no expediente.",
    },
  },
  "caminhada-inclinada": {
    praQueServe:
      "Gastar mais sem roubar a recuperação: caminhar na subida queima bem e é o cardio que menos atrapalha o músculo. Corrida fica de fora.",
    quanto: `${caminhadaFaixa} depois do treino, quando der. Se a perda de peso estiver lenta, é aqui que se ajusta, nunca no prato.`,
    passos: [
      "Na esteira, ponha a inclinação entre 6 e 10 e uma velocidade em que você anda sem segurar no apoio.",
      `Caminhe ${caminhadaMin} min num ritmo em que dá pra conversar, sem correr.`,
      `Se der, caminhe mais ${caminhadaMax - caminhadaMin} min no mesmo ritmo.`,
      "Termine baixando a inclinação e bebendo água.",
    ],
    esperas: [{ passo: 1, segundos: caminhadaMin * 60 }, { passo: 2, segundos: (caminhadaMax - caminhadaMin) * 60 }],
    praRenderMais:
      "Solte as mãos do apoio: segurar tira o trabalho das pernas e do quadril. Na esteira da academia, no ar-condicionado, rende mais do que caminhar na rua no sol forte.",
    comoSaberSeEstaCerto: "Você respira mais forte, mas consegue falar frases inteiras. As pernas não queimam como no treino.",
    errosComuns: [
      "Segurar no apoio com a inclinação no máximo → menos inclinação e mãos soltas.",
      "Correr pra acabar logo → caminhada; corrida atrapalha o músculo da coxa.",
      "Pular a água depois → no calor, beba ao terminar.",
    ],
    adaptar: {
      maisFacil: "Inclinação menor, ou só os primeiros 10 min.",
      maisDificil: "Inclinação maior mantendo o ritmo de conversa.",
    },
  },
  caes: {
    praQueServe: "Mexer o corpo todo dia e dar a volta dos cães. Cada passo do passeio conta nos passos do dia.",
    quanto: "A volta de sempre, todo dia, de preferência numa hora mais fresca.",
    passos: [
      "Antes de sair, encoste o dorso da mão no chão do passeio por 7 s. Se não aguentar, está quente demais pras patas: espere ou vá pela sombra.",
      "Coloque o tênis e a guia, e leve água pra você e pros cães.",
      "Caminhe num ritmo em que dá pra conversar, com o celular no bolso.",
      "Volte, dê água aos cães e beba também.",
    ],
    esperas: [{ passo: 0, segundos: 7 }],
    praRenderMais: "Passeio no fim da tarde ou no começo da noite, depois do treino: o chão está mais frio e o passeio vira parte dos passos.",
    comoSaberSeEstaCerto: "Você volta mais solta do que saiu, e os cães não ficam ofegantes demais nem procurando sombra o tempo todo.",
    errosComuns: [
      "Sair no sol forte do meio do dia → chão quente queima as patas; espere esfriar.",
      "Passear olhando o celular → é tempo de andar e respirar.",
      "Esquecer a água → no calor, os cães desidratam rápido.",
    ],
    adaptar: { maisFacil: "Uma volta curta.", maisDificil: "Acrescente um trecho de subida ou mais um quarteirão." },
  },
  "passos-dia": {
    praQueServe:
      "Gastar mais no dia sem cansar o treino. O benefício pra saúde cresce até mais ou menos essa conta de passos; pra perder a barriga, é gasto que não custa recuperação.",
    quanto: `${passosDoDia} passos por dia, somando tudo: casa, trabalho, cães e caminhada. Corrida não entra.`,
    passos: [
      "Abra o contador de passos do celular ou do relógio e deixe-o contando o dia todo.",
      "Nas pausas do trabalho, levante e ande um pouco, nem que seja até a água.",
      "Some o passeio dos cães e a caminhada inclinada, quando houver.",
      "À noite, confira o número. Se faltar muito, uma volta curta no quarteirão fecha a conta.",
    ],
    praRenderMais:
      "Andar um pouco depois das refeições ajuda o corpo a lidar com o açúcar do prato. No calor, prefira a sombra e as horas mais frescas.",
    comoSaberSeEstaCerto: "O contador passa do número na maioria dos dias da semana.",
    errosComuns: [
      "Compensar com corrida → caminhada; corrida atrapalha o músculo.",
      "Deixar tudo pra noite → espalhe pelo dia, nas pausas e com os cães.",
      "Andar no sol forte do meio do dia → sombra ou hora mais fresca.",
    ],
    adaptar: {
      maisFacil: "Dia ruim: o passeio dos cães e as pausas já contam.",
      maisDificil: "Uma volta a mais depois do jantar.",
    },
  },

  // ─── Guia ───
  "i-joelho-na-parede": {
    titulo: "Teste do joelho na parede",
    figura: desenhoJoelhoNaParede(), // Task 26: o erro dela foi aqui; o desenho mostra joelho, calcanhar e a medida do dedão
    praQueServe:
      "Medir quanto o tornozelo dobra. Tornozelo duro limita o agachamento fundo (goblet e búlgaro) e faz o calcanhar subir. É um teste só, repetido de tempos em tempos.",
    quanto: "Uns 3 minutos, os dois lados. Refaça junto com a fita, a cada 4 semanas.",
    passos: [
      "Tire o tênis. Ponha uma fita métrica no chão, reta, saindo da parede, com o zero encostado nela.",
      "Ponha o pé direito em cima da fita, apontando pra parede: o dedão e o meio do calcanhar na linha da fita.",
      "Dê um passo pra trás com o pé esquerdo e apoie as mãos na parede, só pra equilíbrio.",
      "Dobre o joelho direito pra frente, na direção do segundo dedo do pé, até encostar na parede.",
      "O calcanhar direito não pode sair do chão. Se saiu, o pé está longe demais: chegue mais perto da parede.",
      "Se encostou fácil, afaste o pé meio dedo e tente de novo. Pare no ponto mais longe em que o joelho ainda encosta com o calcanhar no chão.",
      "Meça da ponta do dedão até a parede, em centímetros, e anote.",
      "Troque de pé e repita do outro lado.",
    ],
    praRenderMais: `Faça duas tentativas de cada lado e anote a melhor, sempre descalça e no mesmo lugar. Perto de ${num(JOELHO_PAREDE_REF_CM)} cm ou mais é o comum em adultos; abaixo disso, ponha uma anilha fina embaixo dos calcanhares no goblet.`,
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "O joelho toca a parede na direção do segundo dedo, o calcanhar fica colado no chão e o pé não gira pra fora. Dois dias seguidos dão quase o mesmo número.",
    errosComuns: [
      "O calcanhar sobe um pouco e você não percebe → peça pra alguém olhar, ou ponha um papel embaixo do calcanhar: se ele soltar, não vale.",
      "O joelho cai pra dentro pra alcançar a parede → aponte o joelho pro segundo dedo.",
      "Medir do calcanhar ou do meio do pé → a medida é da ponta do dedão até a parede.",
      "O pé gira pra fora → dedão e calcanhar em cima da linha da fita.",
    ],
    adaptar: {
      maisFacil: "Filme de lado com o celular e confira o calcanhar no vídeo.",
      maisDificil: "Refaça depois de 4 semanas de mobilidade e compare com a primeira medida.",
    },
  },
};

export const TREINO = {
  itens: [...ITENS_TREINO, ...ITENS_MOVIMENTO],
  exercicios: [...EXERCICIOS_INFERIOR, ...EXERCICIOS_SUPERIOR, ...EXERCICIOS_CONSTRUCAO],
  treinos: TREINOS,
  instrucoes: { ...INSTRUCOES_TREINO, ...INSTRUCOES_INFERIOR, ...INSTRUCOES_SUPERIOR, ...INSTRUCOES_CONSTRUCAO },
} satisfies Fatia;
