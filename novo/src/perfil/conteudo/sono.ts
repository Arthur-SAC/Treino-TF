import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { minutosDoDia } from "@/rotina/data";
import { SONO_RAMPA } from "../objetivo/metas";
import { ITENS_MOBILIDADE } from "./mobilidade";

// Fatia do sono (E6, Task 14). O código da rampa é da Task 14c (rotina/sono.ts, <BlocoSono>, hojeDaNoite).
//
// - Itens: PC desligado e luz apagada, antes de dormir, só nas vésperas de dia útil (domingo a quinta): sexta e sábado
//   a noite é livre. Os dois abrem o bloco da rampa (`alvo: sono`), que mostra a hora de hoje; nenhum texto daqui crava
//   horário. O PC desliga `leituraMin` antes da luz: é a hora da leitura (o item Leitura é da Task 15).
// - Os níveis contam a luz apagada (atributos.ts, METAS_NIVEL.sonoNoites); a rampa anda por SONO_RAMPA.
// - Fontes: objetivo-2026-12 §4 (sono: rampa até a hora final com 30 min de leitura, PC desligando antes);
//   docs/OBJETIVO.md §5; luz da noite (Phillips et al., PNAS 2019: ~30 lux já corta metade da melatonina, com
//   sensibilidade muito diferente entre pessoas); cafeína (Gardiner et al., Sleep Med Rev 2023: café comum ~9 h antes
//   de deitar, pré-treino ~13 h); regularidade (Windred et al., Sleep 2024: regularidade previu mortalidade melhor
//   que duração); calor (noite quente fragmenta o sono; ventilador ajuda no calor úmido, evidência fraca); banho morno a quente
//   1–2 h antes (Haghayegh et al., Sleep Med Rev 2019); sono curto, fome e testosterona (Spiegel 2004; Leproult & Van
//   Cauter 2011; Nedeltcheva 2010: em déficit, dormir pouco tira mais músculo). Os links ficam no relatório.
// - Clima quente sem nomear a cidade.

const VESPERA = [0, 1, 2, 3, 4]; // véspera de dia útil: sexta e sábado a noite é livre

export const ITENS_SONO: ItemRotina[] = [
  {
    id: "pc-desligado", nome: "PC desligado", resumo: "antes da luz apagada", periodo: "antes-dormir", dias: VESPERA,
    instrucao: "pc-desligado", atributo: "sono", alvo: { tipo: "sono" },
  },
  {
    id: "luz-apagada", nome: "Luz apagada", resumo: "no horário da sua etapa", periodo: "antes-dormir", dias: VESPERA,
    instrucao: "luz-apagada", atributo: "sono", alvo: { tipo: "sono" },
  },
];

const { passoMin: PASSO, diasPraAvancar: NOITES, leituraMin: LEITURA } = SONO_RAMPA;
const daNoite = (hhmm: string) => (minutosDoDia(hhmm) + 12 * 60) % (24 * 60);
/** Semanas boas do início ao alvo (horários contados do meio-dia: a rampa pode começar depois da meia-noite). */
const SEMANAS_DA_RAMPA = Math.ceil((daNoite(SONO_RAMPA.inicio) - daNoite(SONO_RAMPA.alvo)) / PASSO);
const CORE = ITENS_MOBILIDADE.find((i) => i.id === "core-profundo")?.nome ?? "core-profundo";

const CAFEINA = "Café, chá preto, mate, refrigerante de cola ou pré-treino com cafeína depois do almoço → um café comum pede umas 9 h até deitar, e o pré-treino, umas 13 h.";

export const INSTRUCOES_SONO: Record<Id, Instrucao> = {
  "pc-desligado": {
    praQueServe:
      "Fechar o dia na hora certa. O PC desliga e começa a leitura antes da luz apagada: tela e luz forte à noite seguram o sono, e desligar é o sinal de que acabou.",
    quanto: `Na hora de hoje, que o bloco mostra: ${LEITURA} min antes da luz apagada. Domingo a quinta; sexta e sábado a noite é livre.`,
    passos: [
      "Salve o que estiver aberto e anote numa linha o que fica pra amanhã.",
      "Desligue o computador de verdade, sem deixar em repouso.",
      "Apague a luz do teto e deixe só uma luz baixa e amarelada.",
      "Ponha o celular pra carregar longe da cama, com o brilho no mínimo.",
      "Ligue o ventilador do quarto e abra a janela se a rua estiver mais fresca que o quarto.",
      "Siga pra leitura, no papel e com a luz baixa.",
    ],
    praRenderMais:
      "A luz comum de uma sala à noite já basta pra cortar metade do hormônio do sono, e tem gente muito mais sensível que a média. Luz baixa, amarelada e longe dos olhos desde o PC rende mais que qualquer filtro de tela. O resto está no guia Quarto fresco e escuro.",
    comoSaberSeEstaCerto: "Quando a luz apaga, o sono já está vindo: você não fica rolando na cama.",
    errosComuns: [
      "Deixar o PC em repouso pra terminar uma coisa → salve, anote e desligue.",
      "Trocar o PC pelo celular na cama → a tela perto do rosto faz o mesmo efeito.",
      "Luz do teto acesa até deitar → luz baixa desde o PC.",
    ],
    adaptar: {
      maisFacil: "Noite difícil: só salve e desligue; o resto fica pra amanhã.",
      maisDificil: "Desligue também a TV e deixe o celular fora do quarto.",
    },
  },

  "luz-apagada": {
    praQueServe:
      "Dormir na hora da etapa, nas vésperas de dia útil. Sono faz parte do resultado: dormir pouco tira força do treino, aumenta a fome e a vontade de beliscar, faz o déficit levar mais músculo e baixa a testosterona que hoje sustenta firmeza e músculo.",
    quanto: `Na hora que o bloco mostra, de domingo a quinta. A hora adianta ${PASSO} min a cada semana com ${NOITES} noites feitas, até a hora final.`,
    passos: [
      "Deixe o quarto escuro: luz apagada e nenhuma luz de aparelho virada pra cama.",
      "Ventilador ligado, virado pro corpo, e lençol fino de algodão.",
      "Marque a luz apagada no app e deixe o celular carregando fora de alcance, com o despertador ligado.",
      `Se ainda não fez o ${CORE}, faça agora, deitada, contando os segundos de cabeça.`,
      "Respire devagar, soltando o ar por mais tempo do que puxa, até dormir.",
      "Se o sono não vier e a cama começar a irritar, levante, leia com luz baixa e volte quando os olhos pesarem.",
    ],
    praRenderMais:
      "Acordar na mesma hora pesa tanto quanto deitar na hora: num estudo grande de 2024, a regularidade do sono previu saúde melhor que as horas dormidas. Sexta e sábado a noite é livre, mas acordar no dia seguinte até umas 2 h depois do horário de sempre segura a segunda.",
    comoSaberSeEstaCerto: "Você pega no sono sem demorar e acorda perto do despertador sem se arrastar.",
    errosComuns: [
      "Olhar o relógio pra ver quanto falta → vire o relógio e o celular pro outro lado.",
      "Compensar a semana dormindo até tarde no fim de semana → empurra a segunda.",
      CAFEINA,
      "Quarto abafado → ventilador e janela; calor acorda no meio da noite.",
    ],
    adaptar: {
      maisFacil: `Perdeu a hora por até ${PASSO} min: apague e marque. Passou disso: apague assim que der, sem marcar; a semana fica com ${NOITES} das 5 e a hora não volta atrás.`,
      maisDificil: "Celular fora do quarto e um despertador comum.",
    },
  },

  "sono-rampa": {
    titulo: "A rampa do horário",
    praQueServe:
      "Trazer a hora de deitar pra mais cedo aos poucos, sem brigar com o corpo. O relógio do corpo anda um pouco por vez; mudar tudo de uma noite pra outra deixa você deitada sem sono.",
    quanto: `Uma leitura. Cada passo da rampa é de ${PASSO} min, e o PC desliga ${LEITURA} min antes da luz apagada. A hora de cada noite está no bloco dos itens PC desligado e Luz apagada.`,
    passos: [
      "A rampa começa na hora de deitar da primeira etapa. O bloco mostra a hora de hoje.",
      `Toda semana com ${NOITES} noites de luz apagada na hora do bloco, a hora de deitar adianta um passo.`,
      "Semana fraca não adianta, mas não volta atrás: a hora fica onde estava.",
      `Com ${SEMANAS_DA_RAMPA} semanas boas ela chega na hora final e para ali.`,
      "O PC desliga antes da luz apagada: o intervalo entre os dois é o tempo da leitura.",
      "A rampa vale de domingo a quinta, as vésperas de dia útil. Sexta e sábado a noite é livre e não conta.",
    ],
    praRenderMais:
      "Luz forte de manhã empurra o sono da noite pra mais cedo: abra a janela ou pegue o sol logo cedo, antes do calor. À noite é o contrário: luz baixa desde o PC.",
    comoSaberSeEstaCerto: "A hora do bloco fica mais cedo semana a semana, e o sono começa a chegar mais cedo junto.",
    errosComuns: [
      "Adiantar tudo de uma vez → deita sem sono e rola na cama; deixe a rampa andar.",
      "Achar que sexta e sábado quebram a rampa → elas não contam.",
      "Desistir depois de uma semana fraca → a hora não volta; é só repetir a semana.",
    ],
    adaptar: {
      maisFacil: "Semana difícil: fique na hora em que está; a rampa espera.",
      maisDificil: "Acorde no mesmo horário também no fim de semana.",
    },
  },

  "sono-noite": {
    titulo: "Quarto fresco e escuro",
    praQueServe:
      "Preparar o quarto e o dia pro sono vir na hora. No calor, a temperatura do quarto é o que mais rouba sono: noite quente encurta o sono e faz acordar mais vezes.",
    quanto: "Arrumar uma vez e manter. Cada hábito vale todo dia, não só nas vésperas.",
    passos: [
      "Na tarde de sol forte, feche a cortina do quarto, pra ele não guardar o calor.",
      "À noite, abra a janela quando a rua estiver mais fresca que o quarto.",
      "Ventilador virado pro corpo, não pro teto: é o vento na pele que refresca.",
      "Lençol fino de algodão e roupa leve; nada de cobertor grosso.",
      "Banho morno a quente, como for gostoso, uma ou duas horas antes de deitar: depois dele o corpo esfria e o sono vem.",
      "Depois do PC, só luz baixa e amarelada, longe dos olhos.",
      "Cafeína só até o almoço: café, chá preto, mate e refrigerante de cola.",
      "Beba bem a água do dia e menos na última hora antes de deitar, pra não acordar pro banheiro.",
    ],
    praRenderMais:
      "Se o quarto continua quente mesmo com o ventilador, um pano úmido no pescoço ou nos pés antes de deitar ajuda a pele a perder calor. O ventilador ajuda no calor úmido; os estudos são poucos e pequenos.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você não acorda suada nem com calor no meio da noite.",
    errosComuns: [
      "Banho logo antes de deitar → uma ou duas horas antes.",
      CAFEINA,
      "Janela aberta com a rua mais quente que o quarto → só quando a rua esfriar.",
    ],
    adaptar: {
      maisFacil: "Comece só pelo ventilador e pela cortina.",
      maisDificil: "Deixe o quarto escuro a ponto de não ver a mão: cortina grossa e nenhuma luz de aparelho.",
    },
  },
};

export const SONO = { itens: ITENS_SONO, instrucoes: INSTRUCOES_SONO } satisfies Fatia;
