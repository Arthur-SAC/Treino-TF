import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { CADENCIA, FLEX_CONSTRUCAO_MIN_DIA, FLEX_PRAZOS_MESES, METAS_NIVEL } from "../objetivo/metas";
import { num } from "./ajuda";
import { EXERCICIOS_INFERIOR } from "./exercicios-inferior";
import { INSTRUCOES_GINGADO, ITENS_GINGADO } from "./gingado";
import { ITENS_MOVIMENTO } from "./treino";

// Fatia da mobilidade avançada (E6, Task 13).
//
// - O item `core-profundo` (antes de dormir, todo dia): assoalho pélvico nos dois sentidos, contrair e SOLTAR por
//   completo, com o reverse Kegel (objetivo §4, atributo 5, N1; docs/OBJETIVO.md §7). Conta o nível 2 (dias-feitos).
// - Os guias: o fio entre as peças (por referência: cita o item, o exercício e o guia de outra área pelo nome ou
//   título, sem copiar o texto deles), os dois testes do nível 3 (borboleta e ponte de uma perna, metas em
//   METAS_NIVEL), pelve e coluna (alongar o lado puxado, glúteo médio, coluna, ombro sem alargar) e resistência.
// - A mobilidade de quadril da manhã (4 min) mora em treino.ts (Task 4) e não se repete aqui. Na Fundação, ela é o
//   mínimo que basta (decisão dela, 2026-12-21: mínimo agora, metas depois).
// - Flexibilidade da Construção em diante (decisão dela, 2026-12-21): item `flexibilidade`, todo dia, FLEX_CONSTRUCAO_MIN_DIA,
//   com as metas de mãos nos pés, borboleta perto do chão, espacate frontal e ponte completa (guia `flex-metas`, prazos de
//   FLEX_PRAZOS_MESES contados do início da Construção; N5 da Mobilidade). Quem tira o item da Fundação é fases.ts, por
//   FLEX_DA_CONSTRUCAO. Fontes: alongamento estático diário de 30–60 s por posição, várias semanas (revisões de
//   flexibilidade, ex.: Thomas et al. 2018; Behm 2016); prazos de espacate são prática de treinadores, não estudo.
// - Fontes: objetivo-2026-12 §3 (mobilidade: ~4 min por sessão, ≥ 10 min por semana por região; acima disso sem
//   ganho) e §4 (atributo 5 e o fio); docs/OBJETIVO.md §7; a pelve com desnível funcional; revisões de treino do
//   assoalho pélvico em homens (Myers & Smith 2019; revisões narrativas de 2022 e 2025: estudos de qualidade baixa a
//   moderada, sem protocolo ótimo → evidência fraca marcada). Os links ficam no relatório da tarefa.
// - Discrição: nome, resumo e títulos neutros; o porquê fica no texto, que só abre com a tela. Nenhum lado do corpo
//   dela no texto (o lado vem do teste, que ela faz).

const TODO = [0, 1, 2, 3, 4, 5, 6];

export const ITENS_MOBILIDADE: ItemRotina[] = [
  {
    id: "core-profundo", nome: "Core profundo", resumo: "Contrair e soltar", periodo: "antes-dormir", dias: TODO,
    instrucao: "core-profundo", atributo: "mobilidade",
  },
  {
    id: "flexibilidade", nome: "Flexibilidade", resumo: `${FLEX_CONSTRUCAO_MIN_DIA[0]}–${FLEX_CONSTRUCAO_MIN_DIA[1]} min · abrir quadril e costas`,
    periodo: "depois-trabalho", dias: TODO, instrucao: "flexibilidade", atributo: "mobilidade",
  },
];

/** O item de flexibilidade só da Construção em diante (decisão dela, 2026-12-21; fases.ts). */
export const FLEX_DA_CONSTRUCAO: readonly Id[] = ["flexibilidade"];

// Os nomes que o fio cita, lidos das outras fatias (por referência).
const nomeItem = (lista: ItemRotina[], id: string) => lista.find((i) => i.id === id)?.nome ?? id;
const MOBILIDADE_MANHA = nomeItem(ITENS_MOVIMENTO, "mobilidade-quadril");
const DANCA = nomeItem(ITENS_GINGADO, "rebolado");
const CORE = nomeItem(ITENS_MOBILIDADE, "core-profundo");
const nomeExercicio = (id: string) => EXERCICIOS_INFERIOR.find((e) => e.id === id)?.nome ?? id;
const HIP_THRUST = nomeExercicio("hip-thrust-maquina");
const ABDUTORA = nomeExercicio("abdutora");
const POSTURA = INSTRUCOES_GINGADO["postura-em-pe"].titulo ?? "postura-em-pe";
const CAMINHADA = INSTRUCOES_GINGADO.caminhada.titulo ?? "caminhada";

const BORBOLETA_CM = num(METAS_NIVEL.mobilidadeBorboletaMaxCm);
const PONTE_S = METAS_NIVEL.mobilidadePonteS;
const SEMANAS_FITA = CADENCIA.fitaEFotosDias / 7;
const [FLEX_MIN, FLEX_MAX] = FLEX_CONSTRUCAO_MIN_DIA;
const FLEX_FAIXA = `${FLEX_MIN} a ${FLEX_MAX} min`;
const P = FLEX_PRAZOS_MESES;

export const INSTRUCOES_MOBILIDADE: Record<Id, Instrucao> = {
  "core-profundo": {
    praQueServe:
      "Treinar o assoalho pélvico, o músculo que fecha a saída do xixi por baixo, nos dois sentidos. Contrair dá firmeza e controle; soltar por completo é a outra metade: músculo que não solta fica tenso, cansa e perde o controle.",
    quanto: "Uns 5 min, deitada, antes de apagar a luz, todo dia. Na sexta, a noite é livre: faça na hora em que for deitar.",
    passos: [
      "Deite de costas, joelhos dobrados e pés apoiados. Na cama serve.",
      "Mão na barriga: puxe o ar pelo nariz deixando a barriga e as costelas abrirem, e solte pela boca. Três vezes.",
      "Ache o músculo: aperte como quem segura o xixi e o gás ao mesmo tempo, puxando pra dentro e pra cima. Bumbum e coxa ficam soltos.",
      "Contrair: soltando o ar, aperte e segure 5 s, respirando normal.",
      "Soltar: largue tudo por completo e espere 10 s, até sentir a região mole e pesada.",
      "Repita contrair, segurar e soltar até completar 10 vezes.",
      "Rápidas: aperte forte e solte logo em seguida, 10 vezes, soltando por completo entre uma e outra.",
      "Reverse Kegel: puxe o ar devagar e deixe o assoalho descer e se abrir, como no começo do xixi, sem fazer força pra baixo.",
      "Fique cinco respirações assim, soltando um pouco mais a cada vez que o ar entra.",
    ],
    esperas: [{ passo: 3, segundos: 5 }, { passo: 4, segundos: 10 }],
    praRenderMais:
      "A soltura vale tanto quanto o aperto: se soltar ainda não está claro, dê o dobro do tempo a ela. Depois de umas 3 semanas fácil deitada, faça também sentada e em pé, que é onde o controle serve. Os estudos mostram ganho de controle e firmeza com semanas de treino, mas são poucos e pequenos.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Ao contrair, a base sobe um pouco e o bumbum não se mexe. Ao soltar, você sente a região descer e amolecer. Com as semanas, segurar fica fácil e soltar fica rápido.",
    errosComuns: [
      "Apertar o bumbum ou a coxa → ponha a mão no bumbum: ele fica mole o tempo todo.",
      "Prender a respiração → respire normal enquanto segura.",
      "Só contrair, nunca soltar → músculo sempre tenso perde o controle; a soltura é metade do treino.",
      "Treinar parando o xixi no banheiro → serve uma vez, pra achar o músculo; repetido, atrapalha a bexiga.",
      "Dor na pelve, no períneo ou ao urinar → pare o aperto, fique só nas respirações de soltar e procure fisioterapia pélvica.",
    ],
    adaptar: {
      maisFacil: "Só 5 vezes da parte lenta e as respirações de soltar.",
      maisDificil: "Segure o dobro do tempo e solte o dobro, sentada ou em pé.",
    },
    praVoces:
      "Contrair dá firmeza e intensidade; saber soltar no meio do caminho é o que segura o fim. Duração vem do controle: apertar e soltar na hora certa. É ele que deixa ela ir primeiro.",
  },

  flexibilidade: {
    titulo: "Flexibilidade de todo dia",
    praQueServe:
      "Abrir quadril, parte de trás da coxa e costas aos poucos, pra chegar às metas da Construção: mãos nos pés, borboleta perto do chão, espacate frontal e ponte completa. Flexibilidade pra fazer de tudo: dança, posições, sentar no chão sem travar.",
    quanto: `${FLEX_FAIXA} por dia, todo dia, com o corpo quente: logo depois do treino (e da caminhada inclinada, se fizer); nos dias sem treino, à tarde, depois de uma caminhada ou de um banho morno. Da Construção em diante.`,
    passos: [
      "Borboleta: sentada, solas dos pés juntas, incline o tronco reto pra frente, sem empurrar os joelhos. 1 min.",
      "Pinça: sentada, pernas esticadas e juntas, leve o peito na direção das coxas com as costas retas, mãos onde alcançar. 1 min.",
      "Avanço baixo: joelho de trás no colchonete, pé da frente à frente, bumbum encaixado, leve o quadril à frente. 1 min de cada lado.",
      "Meio espacate: do avanço, leve o quadril pra trás e estique a perna da frente, ponta do pé pra cima. 1 min de cada lado.",
      "Espacate frontal: com uma almofada ou livros embaixo de cada mão, deslize o pé da frente devagar até puxar sem doer. 1 min de cada lado.",
      "Esfinge: de bruços, apoie os antebraços e deixe o peito subir, com o bumbum solto. 1 min.",
      "Ponte: deitada de costas, joelhos dobrados, suba o quadril e junte as mãos embaixo do corpo, abrindo o peito. 30 s, duas vezes.",
    ],
    esperas: [
      { passo: 0, segundos: 60 }, { passo: 1, segundos: 60 }, { passo: 2, segundos: 120 }, { passo: 3, segundos: 120 },
      { passo: 4, segundos: 120 }, { passo: 5, segundos: 60 }, { passo: 6, segundos: 60 },
    ],
    praRenderMais:
      "Fique em cada posição respirando devagar e soltando um pouco mais a cada vez que o ar sai: a abertura vem da repetição de todo dia, não da força num dia só. Na posição em que um lado está bem mais duro, dê mais 30 s a ele. A ponte completa, com as mãos no chão ao lado da cabeça, só entra quando a esfinge e a ponte de ombros estiverem fáceis (guia das metas).",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Puxa e alonga, sem dor aguda nem formigamento. Com as semanas, o mesmo alongamento vai mais longe com o mesmo esforço.",
    errosComuns: [
      "Balançar pra ir mais fundo → parado, respirando.",
      "Forçar até doer → dor aguda é sinal pra voltar um pouco; o certo é um puxão que dá pra aguentar 1 min.",
      "Alongar frio, logo ao acordar → depois do treino ou de um banho morno rende mais e machuca menos.",
      "Arredondar as costas na pinça pra encostar a mão → costas retas; a mão chega sozinha com as semanas.",
    ],
    adaptar: {
      maisFacil: "Dia sem energia: só a borboleta, o avanço baixo e a esfinge, uns 5 min.",
      maisDificil: "Fim de semana: mais 1 min no espacate frontal de cada lado e a ponte completa, se o guia das metas já liberou.",
    },
  },

  "flex-metas": {
    titulo: "Metas de flexibilidade",
    praQueServe:
      "As quatro metas da Construção, com o teste de cada uma e um prazo de referência. O prazo conta do início da Construção e é estimativa: varia muito de corpo pra corpo e com a constância.",
    quanto: `O item Flexibilidade, ${FLEX_FAIXA} por dia, faz o trabalho. Os testes, a cada ${SEMANAS_FITA} semanas, junto com a fita.`,
    passos: [
      `Mãos nos pés (uns ${P.maosNosPes} meses): sentada, pernas esticadas e juntas, costas retas, encoste as mãos nos dedos dos pés sem dobrar os joelhos.`,
      `Borboleta perto do chão (uns ${P.borboletaChao} meses): o teste da borboleta, com os joelhos quase no chão.`,
      `Espacate frontal (uns ${P.espacateEPonte} meses): meça, em cm, do quadril ao chão, com as mãos apoiadas. A meta é o quadril no chão, dos dois lados.`,
      "Ponte de ombros antes: deitada de costas, suba o quadril com as mãos no chão ao lado do corpo e segure 30 s sem dor na lombar.",
      "Ponte completa no caminho: com a esfinge e a ponte de ombros fáceis, deite de costas, mãos no chão ao lado da cabeça, dedos pros ombros, e empurre até a cabeça sair do chão. Segure 5 s.",
      `Ponte completa (uns ${P.espacateEPonte} meses): braços quase esticados, segurando 10 s sem dor.`,
      "Anote os números dos testes e compare com o último.",
    ],
    esperas: [{ passo: 3, segundos: 30 }, { passo: 4, segundos: 5 }, { passo: 5, segundos: 10 }],
    praRenderMais:
      "As metas não competem com o glúteo: alongar todo dia não tira força quando o alongamento fica fora da hora da série pesada. Na ponte completa, quem mais abre é o peito e o ombro, não a lombar: se doer embaixo das costas, volte pra esfinge.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Os números dos testes melhoram de um mês pro outro, mesmo que devagar.",
    errosComuns: [
      "Comparar com quem treina há anos → compare com o seu último teste.",
      "Pular pra ponte completa sem a ponte de ombros fácil → é a lombar que paga.",
      "Desistir quando o prazo passa → o prazo é referência; a meta continua a mesma.",
    ],
    adaptar: {
      maisFacil: "Escolha uma meta por vez, começando pelas mãos nos pés.",
      maisDificil: "Depois do espacate frontal, o espacate lateral (pernas abertas pros lados) entra com o mesmo método.",
    },
  },

  "mobilidade-fio": {
    titulo: "Como as peças se ligam",
    praQueServe:
      "Mostrar como mobilidade, treino, postura e dança trabalham juntas. Nenhuma peça sozinha faz o quadril solto, a pelve nivelada e o andar natural; juntas, uma puxa a outra.",
    quanto: "Uma leitura. Nada a marcar: cada peça já está no seu dia.",
    passos: [
      `${MOBILIDADE_MANHA}, de manhã: abre o quadril. É o que deixa o agachamento ir fundo e a posição ajoelhada ficar confortável.`,
      `${HIP_THRUST} no treino de baixo: dá a força do quadril. A ${ABDUTORA.toLowerCase()} é o glúteo médio, que segura a pelve nivelada a cada passo.`,
      `${POSTURA} e ${CAMINHADA}: levam pro dia a postura que as remadas constroem e a pelve que o glúteo médio segura.`,
      `${CORE}, à noite: contrair dá firmeza; soltar destrava o quadril, o mesmo soltar que fecha a dança.`,
      `${DANCA}: junta tudo em ritmo, com quadril solto, glúteo forte e fôlego.`,
    ],
    praRenderMais:
      "Quando uma peça falha, a outra mostra: quadril que trava na dança pede a mobilidade da manhã; pelve que cai pro lado na caminhada pede o glúteo médio do treino. Corrija pela peça, não pela dança.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Com as semanas, a dança e a caminhada ficam mais soltas sem você treinar mais nenhuma das duas.",
    errosComuns: [
      "Achar que alongar resolve o quadril sem força → o glúteo médio é quem segura a pelve.",
      "Forçar o rebolado com o quadril travado → primeiro a mobilidade, depois o ritmo.",
    ],
    adaptar: {
      maisFacil: "Escolha uma ligação por semana e repare nela.",
      maisDificil: "Repare nas cinco ligações ao longo de uma semana e anote qual peça está segurando as outras.",
    },
  },

  "borboleta-teste": {
    titulo: "Teste da borboleta",
    praQueServe:
      "Medir a abertura do quadril com um número. O nível 3 pede os dois joelhos perto do chão; o teste mostra quanto falta e se a mobilidade da manhã está fazendo efeito.",
    quanto: `Uns 3 min, os dois lados. Refaça junto com a fita, a cada ${SEMANAS_FITA} semanas.`,
    passos: [
      "Sente no chão com as costas encostadas na parede, tronco reto.",
      "Junte as solas dos pés e puxe os calcanhares até um palmo da virilha.",
      "Deixe os joelhos caírem sozinhos, sem empurrar com a mão, e espere 30 s.",
      "Meça com a fita, em cm, do alto do joelho direito até o chão, e anote.",
      "Meça o joelho esquerdo do mesmo jeito e anote.",
    ],
    esperas: [{ passo: 2, segundos: 30 }],
    praRenderMais: `A meta do nível é até ${BORBOLETA_CM} cm nos dois joelhos. Meça sempre igual: mesma parede, calcanhares a um palmo, antes da mobilidade. Quem baixa o número é a mobilidade de todo dia, não forçar no teste.`,
    comoSaberSeEstaCerto: "Dois dias seguidos dão quase o mesmo número, e as costas ficaram encostadas na parede o tempo todo.",
    errosComuns: [
      "Empurrar os joelhos com a mão → o número vale só com eles caindo sozinhos.",
      "Desencostar da parede pra ganhar abertura → costas sempre na parede.",
      "Puxar os calcanhares mais perto num dia e mais longe no outro → sempre a um palmo.",
    ],
    adaptar: {
      maisFacil: "Peça pra alguém medir enquanto você fica parada.",
      maisDificil: "Fotografe de frente no mesmo lugar e compare com o último teste.",
    },
  },

  "ponte-60": {
    titulo: "Teste da ponte de uma perna",
    praQueServe:
      "Medir quanto tempo o glúteo de cada lado segura o quadril no alto sozinho. O nível 3 pede o mesmo tempo dos dois lados, e o lado que cede antes, ou que joga o trabalho pra trás da coxa, é o que precisa de mais treino.",
    quanto: `Uns 4 min, os dois lados. Refaça junto com a fita, a cada ${SEMANAS_FITA} semanas.`,
    passos: [
      "Deite de costas, joelhos dobrados, pés na largura do quadril e calcanhares a um palmo do bumbum.",
      "Encaixe o quadril, levando o bumbum de leve pra baixo, até a lombar encostar no chão.",
      "Suba o quadril com os dois pés até o corpo ficar reto do ombro ao joelho.",
      "Estique a perna esquerda, com as duas coxas na mesma altura.",
      `Segure até ${PONTE_S} s empurrando com o calcanhar direito. Se o quadril cair ou a coxa de trás puxar, pare e anote o tempo.`,
      "Desça e descanse 1 min.",
      "Repita do outro lado: perna direita esticada, força no calcanhar esquerdo.",
    ],
    esperas: [{ passo: 4, segundos: PONTE_S }, { passo: 5, segundos: 60 }],
    praRenderMais: `A meta do nível é ${PONTE_S} s dos dois lados, com o glúteo cansando, não a parte de trás da coxa. Se puxar atrás da coxa, traga o pé um pouco mais perto e empurre só com o calcanhar.`,
    comoSaberSeEstaCerto: "O bumbum do lado que trabalha queima no fim; o quadril não gira nem cai pro lado da perna no ar.",
    errosComuns: [
      "O quadril cai pro lado da perna esticada → o tempo acaba aí; anote até esse ponto.",
      "Cãibra atrás da coxa → pé mais perto do bumbum e força no calcanhar.",
      "Arquear a lombar pra subir mais → corpo reto do ombro ao joelho, não mais alto.",
    ],
    adaptar: {
      maisFacil: "Faça com os braços abertos no chão, pra equilibrar.",
      maisDificil: "Cruze os braços no peito durante o teste.",
    },
  },

  "pelve-coluna": {
    titulo: "Soltar pelve e coluna",
    praQueServe:
      "Soltar o que puxa a pelve pra um lado e endurece as costas: a lateral da cintura e a frente do quadril do lado mais alto, a coluna e o peito. Abre o ombro pra trás sem crescer nada, e com o glúteo médio fecha a conta da pelve nivelada.",
    quanto: `Uns 5 min, 2 ou 3 vezes por semana: no fim de semana ou depois do treino de cima. Na Fundação, isto basta pra pelve. Na Construção, a flexibilidade sobe pra ${FLEX_FAIXA} por dia, com metas próprias (item Flexibilidade).`,
    passos: [
      `Ache o lado mais alto pelo teste do quadril do guia ${POSTURA}. É esse lado que se alonga.`,
      "Lateral da cintura: em pé, cruze a perna do lado alto por trás da outra e incline o tronco pro lado oposto. Fique 30 s.",
      "Frente do quadril: ajoelhe com o joelho do lado alto no chão e o outro pé na frente. Encaixe o bumbum e leve o quadril à frente. Fique 30 s.",
      "Gato-vaca: de quatro, arredonde as costas soltando o ar e depois afunde a lombar puxando o ar. Oito vezes, devagar.",
      "Livro aberto: deitada de lado, joelhos dobrados e braços juntos à frente, abra o braço de cima pro outro lado, olhando pra mão. Cinco de cada lado.",
      "Peito na porta: antebraço direito no batente, na altura do ombro, e dê um passo à frente até abrir o peito. Fique 30 s.",
      "Troque pro antebraço esquerdo. Fique 30 s.",
      "Concha: deitada de lado, joelhos dobrados e pés juntos, abra o joelho de cima sem girar o quadril. Quinze vezes, começando pelo lado mais fraco.",
    ],
    esperas: [{ passo: 1, segundos: 30 }, { passo: 2, segundos: 30 }, { passo: 5, segundos: 30 }, { passo: 6, segundos: 30 }],
    praRenderMais:
      "Alongar solta, mas quem mantém a pelve nivelada é o glúteo médio forte: a concha aqui é o lembrete, a abdutora do treino é o trabalho. Nada de carga acima da cabeça: o ombro abre pela coluna e pelo peito, sem crescer.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "No espelho, os ossos do quadril ficam mais perto da mesma altura com as semanas, e as costas viram de um lado pro outro com a mesma facilidade.",
    errosComuns: [
      "Alongar os dois lados igual → o lado alto é o que precisa; o outro só mantém.",
      "Arquear a lombar na frente do quadril → encaixe o bumbum antes de levar o quadril à frente.",
      "Puxar o braço pra trás com força na porta → passo pequeno, alongamento leve.",
    ],
    adaptar: {
      maisFacil: "Só a lateral da cintura, a frente do quadril e o gato-vaca.",
      maisDificil: "Na concha, segure 2 s com o joelho aberto em toda repetição.",
    },
  },

  "resistencia-posicoes": {
    titulo: "Resistência e posições",
    praQueServe:
      "Aguentar muito tempo ajoelhada, com o quadril trabalhando por cima, sem a lombar, a frente do quadril e as coxas cederem antes. É resistência de quadril, glúteo e coxa somada à abertura de quadril; o nível 4 da mobilidade é isso.",
    quanto: "Uma ou duas vezes por semana, uns 6 min.",
    passos: [
      "Ajoelhe num colchão ou colchonete, joelhos um pouco mais abertos que o quadril.",
      "Sente quase nos calcanhares e suba até o quadril ficar um palmo acima deles.",
      "Apoie as mãos à frente, na parede ou na cabeceira.",
      "Leve o quadril pra frente e pra trás, devagar e sem parar, com os ombros parados.",
      "Continue por 2 min, soltando o assoalho a cada vez que o ar sai.",
      "Descanse 1 min, sentada nos calcanhares.",
      "Repita mais 2 min.",
    ],
    esperas: [{ passo: 4, segundos: 120 }, { passo: 5, segundos: 60 }, { passo: 6, segundos: 120 }],
    praRenderMais:
      "Quem segura o tempo é o treino: hip thrust e agachamento dão a força, a mobilidade da manhã dá a abertura, e soltar o assoalho a cada expiração evita a tensão que cansa antes. Ritmo constante rende mais que ritmo forte.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você chega ao fim com o bumbum e as coxas cansados, não a lombar nem os joelhos.",
    errosComuns: [
      "Joelho direto no chão duro → sempre em cima de colchão ou colchonete.",
      "Mexer o tronco no lugar do quadril → ombros parados, só o quadril vai e vem.",
      "Prender o ar e apertar tudo → respire e solte o assoalho a cada expiração.",
    ],
    adaptar: {
      maisFacil: "Um travesseiro embaixo do bumbum pra descansar parte do peso, e 1 min de cada vez.",
      maisDificil: "Junte os dois blocos e some 1 min por semana até 5 min seguidos; depois, sem apoiar as mãos.",
    },
    praVoces:
      "Ficar por cima muito tempo é resistência de lombar, frente do quadril e glúteo; a abertura de quadril deixa a posição confortável. Um ritmo que você sustenta é o que deixa ela ir primeiro.",
  },
};

export const MOBILIDADE = { itens: ITENS_MOBILIDADE, instrucoes: INSTRUCOES_MOBILIDADE } satisfies Fatia;
