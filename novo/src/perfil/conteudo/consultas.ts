import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";

// Fatia das consultas (E6, Task 20): o telefonema de segunda (o roteiro da ligação e o próximo passo) e os 4 guias do
// que vem antes de começar: por que a fila entra já, os 6 meses antes, o laser antes e o que falta confirmar.
//
// - Fonte: objetivo-2026-12 §2 (fase 3) e §8; docs/OBJETIVO.md §5 e §6; pesquisa-th-saude §1, §2 e §4; busca de
//   2026-12-18 (texto da Resolução CFM 2.427/2025, art. 6º §3º; vigência mantida no STF enquanto a ADI 7806 não é
//   julgada; exames de base de protocolos brasileiros de 2023 a 2025; congelamento sem preço novo além do de 2021).
//   Os links ficam no relatório da tarefa, fora do repositório.
// - Privacidade (G19): nenhum nome de serviço, cidade, DDD ou telefone. O número fica no doc do objetivo dela, fora
//   do repo; o texto fala só em "hospital universitário da sua região".
// - Discrição: rótulo e título neutros ("Telefonema", "Consultas"); a palavra que expõe só aparece no texto, que
//   abre com a tela.
// - Nenhuma idade nem data no texto (repo público): "a data que você decidiu" mora no doc privado dela.
// - Planejamento familiar (decisões 6, 17 e 20 da conferência, 2026-12-21): vem antes da data de começar; no app, só
//   "planejamento familiar", o que elas decidiram fica no doc privado. Congelar sêmen como garantia está em aberto (ela
//   decide depois): todo texto que cita o congelamento diz "se decidir". Exames: só os que a endocrinologia pedir
//   (decisão 7: sem exame além da vitamina D).

const SEGUNDA = [1];

export const ITENS_CONSULTAS: ItemRotina[] = [
  {
    id: "consultas-passo", nome: "Telefonema", resumo: "Próximo passo das consultas", periodo: "no-trabalho", dias: SEGUNDA,
    instrucao: "consultas-passo", atributo: "consultas", opcional: true,
  },
];

export const INSTRUCOES_CONSULTAS: Record<Id, Instrucao> = {
  "consultas-passo": {
    titulo: "Telefonema de segunda",
    praQueServe:
      "Pôr seu nome na fila do atendimento e manter ele lá. A regra do CFM pede 1 ano de acompanhamento antes de começar, e a espera da fila vem antes desse ano: cada mês sem ligar, antes de entrar na fila, é um mês a mais no fim.",
    quanto:
      "Aparece toda segunda no expediente, fora da conta do dia. Até seu nome estar numa fila: ligue nesta segunda, uns 10 min. Na fila: uma segunda por mês. Nas outras, deixe passar.",
    passos: [
      "Antes de ligar, deixe à mão: documento com foto, CPF, cartão do SUS e onde anotar.",
      "Ligue pro hospital universitário da sua região. O número está no seu doc do objetivo; se não atender, use o do site oficial do hospital.",
      "Peça: \"Quero ser atendida no ambulatório de saúde integral da pessoa trans. Como faço pra entrar?\"",
      "Se não for lá, pergunte: \"Pra onde vocês encaminham? Qual o telefone ou o site de lá?\"",
      "Pergunte se precisa de encaminhamento da UBS. Se precisar, marque consulta na sua UBS e peça o encaminhamento.",
      "Se ninguém souber responder, ligue pra Secretaria de Saúde do seu estado e faça as mesmas perguntas.",
      "Se o serviço mais perto for em outra cidade, pergunte na UBS pelo TFD (Tratamento Fora de Domicílio): o SUS pode pagar a viagem.",
      "Anote no seu doc do objetivo: a data, com quem falou, o que disseram e o próximo passo.",
      "Já em acompanhamento: confira a data da próxima consulta e os exames pedidos, e marque o que faltar.",
    ],
    praRenderMais:
      "Ligue logo no começo do horário de atendimento, quando a linha está menos ocupada. Peça o nome de quem atendeu e um número de protocolo, e cite os dois na ligação seguinte. Duas respostas \"não sei\" seguidas: peça a ouvidoria do hospital.",
    comoSaberSeEstaCerto:
      "No fim da ligação você tem anotada uma destas três coisas: a data de uma consulta, a confirmação do seu lugar na fila ou o nome do próximo lugar pra ligar.",
    errosComuns: [
      "Desligar depois de um \"aqui não tem\": pergunte sempre pra onde encaminham.",
      "Esperar a Preparação pra ligar: o ano de acompanhamento é exigido antes, e a fila vem antes do ano.",
      "Ligar sem anotar: na próxima vez você recomeça do zero.",
      "Comprar hormônio por conta pra adiantar: sem exame e sem dose acompanhada, o risco de trombose e de problema no fígado é real.",
    ],
    adaptar: {
      maisFacil: "Sem energia pra falar: mande as mesmas perguntas por escrito, pelo canal que estiver no site oficial do hospital ou pela ouvidoria.",
      maisDificil:
        "Com consulta marcada: leve por escrito a data em que quer começar, o planejamento familiar e o laser, e pergunte quanto tempo falta até a primeira consulta com a endocrinologia.",
    },
  },

  // ─── Guias ────────────────────────────────────────────────────────────────
  "por-que-agora": {
    titulo: "Por que ligar agora",
    praQueServe:
      "Entender por que o telefonema entra já na Fundação, anos antes de o corpo estar onde você quer: a burocracia não espera o corpo.",
    quanto: "Uma leitura. A conta é de trás pra frente: a data de começar que você decidiu pede a primeira consulta do acompanhamento pelo menos 1 ano antes, e a fila antes disso.",
    passos: [
      "A Resolução CFM 2.427/2025 exige pelo menos 1 ano de acompanhamento com psiquiatria e endocrinologia antes de começar.",
      "Ela também exige avaliação cardiovascular e metabólica, com parecer favorável, antes da primeira dose.",
      "O ano conta da primeira consulta do acompanhamento, não do dia em que você liga.",
      "A fila do SUS pra essa primeira consulta é longa, e ninguém publica o tempo: varia de meses a anos, e muda de um estado pro outro.",
      "Por isso: a primeira consulta precisa vir pelo menos 1 ano antes da data que você decidiu. Entrar na fila agora é o que segura a data.",
      "No particular a regra é a mesma: o ano de acompanhamento continua. O que encurta é só a fila, e cada consulta é paga.",
      "A resolução é contestada no STF (ADI 7806), mas segue valendo até o julgamento. Planeje com ela.",
    ],
    praRenderMais:
      "Entrar cedo na fila não te obriga a nada: dá pra adiar o começo depois. Entrar tarde é o único jeito certo de perder a data.",
    comoSaberSeEstaCerto: "Seu nome está numa fila ou você tem uma consulta marcada, com a data anotada.",
    errosComuns: [
      "Contar o ano a partir da ligação: ele conta da primeira consulta.",
      "Esperar a cintura ou o quadril baterem a meta pra ligar.",
      "Achar que o particular pula o ano: a regra vale pra todo médico.",
    ],
    adaptar: {
      maisFacil: "Hoje, só descubra o nome do serviço que atende a sua região.",
      maisDificil: "Na primeira consulta, pergunte se a avaliação cardiovascular e metabólica pode correr junto com o ano, pra não atrasar no fim.",
    },
  },

  "seis-meses-antes": {
    titulo: "Seis meses antes",
    praQueServe:
      "Deixar pronto o que precisa estar feito antes da primeira dose: o planejamento familiar conversado e anotado (guia próprio), os exames e a conversa em casa. O congelamento de sêmen como garantia é opção em aberto, que você decide depois; se decidir manter, ele também entra aqui.",
    quanto:
      "Na Preparação, os ~6 meses finais da Construção. Se você decidir pelo congelamento, o orçamento vem antes, já na Construção, pra dar tempo de juntar na Reserva dos itens grandes (Finanças).",
    passos: [
      "Confira o planejamento familiar: conversado e anotado no seu doc do objetivo (guia Planejamento familiar).",
      "Se decidir pelo congelamento, peça orçamento a 2 ou 3 clínicas de reprodução assistida (espermograma, coleta, congelamento e o valor da guarda por ano).",
      "A referência de preço é antiga, de 2021: cerca de R$ 3 mil e R$ 100 por mês pra guardar. Hoje deve custar mais; vale o orçamento.",
      "Pergunte quantas coletas a clínica recomenda: costuma ser mais de uma, em dias diferentes.",
      "Antes de cada coleta, siga a abstinência que a clínica pedir (em geral de 2 a 5 dias).",
      "Se for congelar, faça antes da primeira dose: o hormônio derruba a produção de espermatozoides, e a volta depois de parar é incerta.",
      "Faça os exames que a endocrinologista pedir. Os de costume: hemograma, fígado, rim, colesterol, glicemia, prolactina, potássio, testosterona e estradiol.",
      "No retorno com os resultados, pergunte: qual remédio, qual dose e quando é o primeiro exame de controle.",
      "Converse em casa sobre o que muda: o desejo e a ereção mudam de 1 a 3 meses depois do começo.",
    ],
    praRenderMais:
      "Se decidir pelo congelamento, junte o valor na Reserva dos itens grandes (Finanças) desde a Construção, como o do laser. Serviço de reprodução de hospital universitário às vezes cobra menos: pergunte na ligação de segunda.",
    comoSaberSeEstaCerto:
      "Antes da data de começar você tem o planejamento familiar conversado e anotado, os exames recentes avaliados pela endocrinologista e a conversa feita (e, se decidiu pelo congelamento, o comprovante).",
    errosComuns: [
      "Se decidiu pelo congelamento, deixar pra depois de começar.",
      "Fechar sem saber o valor da guarda por ano: é ele que pesa com o tempo.",
      "Fazer da conversa um aviso de última hora.",
    ],
    adaptar: {
      maisFacil: "Ainda sem decidir: faça só os orçamentos; a decisão vem depois.",
      maisDificil: "Peça o contrato da guarda por escrito, com o reajuste por ano e o que acontece se atrasar um pagamento.",
    },
    praVoces:
      "O planejamento familiar e a garantia do congelamento são decisão das duas, no tempo de vocês. Depois do começo, o desejo e a ereção mudam em 1 a 3 meses; o fio passa a ser redescobrir juntas, com tempo e sem pressa. O beijo, as mãos e ela primeiro não dependem de hormônio e continuam.",
  },

  "laser-antes": {
    titulo: "Laser: o calendário",
    praQueServe:
      "Saber por que o laser no rosto não espera a Preparação: o hormônio não tira a barba, e o tratamento inteiro leva de 8 meses a 1 ano e meio.",
    quanto: "Uma leitura. O ideal é terminar as sessões principais antes da data de começar.",
    passos: [
      "O passo a passo está no guia \"Laser no rosto: a barba primeiro\", em Pelos.",
      "Conte de trás pra frente: de 8 a 12 sessões, uma a cada 4 a 6 semanas, dão de 8 meses a 1 ano e meio.",
      "A barba continua escura sem o hormônio, e pelo escuro é o que o laser pega melhor: começar antes não perde nada.",
      "O laser (e o congelamento, se você decidir) são os gastos grandes antes da data: saem da Reserva dos itens grandes (Finanças), em meses diferentes.",
      "Na primeira consulta com a endocrinologista, conte que está no laser e quantas sessões faltam.",
    ],
    praRenderMais: "Com o grosso do laser feito antes, a Preparação fica só com exames, a conversa e o que você decidir sobre o congelamento.",
    comoSaberSeEstaCerto: "Quando a Preparação chegar, você está nas últimas sessões ou já nos retoques.",
    errosComuns: [
      "Esperar o hormônio afinar a barba: ele afina o pelo do corpo, a barba fica.",
      "Pagar o laser e o congelamento (se decidir) no mesmo mês, fora da Reserva.",
    ],
    adaptar: {
      maisFacil: "Comece só por queixo e buço, a parte que mais aparece.",
      maisDificil: "Fio branco ou claro que sobrar no fim: eletrólise, fio a fio.",
    },
  },

  "o-que-confirmar": {
    titulo: "O que falta confirmar",
    praQueServe:
      "As perguntas que ainda não têm resposta certa. A pesquisa não confirmou se o ambulatório funciona no hospital universitário da sua região ou em outro serviço.",
    quanto: "Uma pergunta por vez, no telefonema de segunda.",
    passos: [
      "Onde funciona o ambulatório de saúde da pessoa trans que atende você: no hospital universitário da sua região ou em outro lugar.",
      "Se precisa de encaminhamento da UBS ou se dá pra marcar direto.",
      "Quanto tempo de espera eles estimam até a primeira consulta.",
      "Se psiquiatria e endocrinologia são no mesmo serviço, ou se cada uma tem a sua fila.",
      "Se decidir pelo congelamento: o orçamento em 2 ou 3 clínicas da sua região.",
      "O orçamento do laser no rosto, se ainda não tiver (guia em Pelos).",
      "Se decidir pelo congelamento: se o SUS da sua região faz pra quem vai começar (em geral não, mas pergunte).",
    ],
    praRenderMais: "Anote cada resposta com a data no seu doc do objetivo. O que for confirmado sai da lista.",
    comoSaberSeEstaCerto: "Cada pergunta tem uma resposta anotada, com a data e o nome de quem respondeu.",
    errosComuns: [
      "Aceitar \"acho que\" como resposta: peça pra falar com quem sabe.",
      "Tentar resolver tudo numa ligação só.",
    ],
    adaptar: {
      maisFacil: "Comece só pela primeira pergunta: ela destrava as outras.",
      maisDificil: "Com as respostas, monte a linha do tempo: primeira consulta, ano de acompanhamento, planejamento familiar e data de começar.",
    },
  },

  "planejamento-familiar": {
    titulo: "Planejamento familiar",
    praQueServe:
      "Deixar conversado e anotado, antes da data de começar, o que vocês duas querem pra família. O que vocês decidirem é de vocês e fica no seu doc do objetivo; aqui fica só a ordem: o planejamento familiar vem antes, e a data se ajusta a ele.",
    quanto:
      "Uma conversa a duas, sem pressa, e uma revisão por ano. Entra já, porque pode pedir tempo. Pra sair da Preparação basta a conversa feita e anotada, mesmo com parte da decisão ainda em aberto: o que você escolheu decidir depois não trava a fase.",
    passos: [
      "Converse com ela sobre o que vocês querem e em que prazo. Anote a decisão, com a data, no seu doc do objetivo, fora do app.",
      "Marque a data de começar só depois dessa conversa: a data se ajusta ao que vocês decidirem, nunca o contrário.",
      "Dúvidas: o planejamento familiar é atendimento da UBS, sem custo. Dá pra marcar consulta e ir as duas.",
      "O congelamento está em aberto: você decide depois. Se decidir manter como garantia, o guia Seis meses antes tem o passo a passo.",
      "Revise a decisão uma vez por ano, ou quando algo mudar, e atualize o seu doc.",
    ],
    praRenderMais:
      "Decidir cedo não obriga a nada; decidir tarde é o que aperta a data. O hormônio muda a fertilidade, e a volta depois de parar é incerta: por isso o planejamento vem antes da data de começar.",
    comoSaberSeEstaCerto: "O que vocês decidiram (e o que ficou em aberto) está escrito no seu doc, com a data, e a data de começar cabe depois disso.",
    errosComuns: [
      "Marcar a data de começar antes de conversar.",
      "Tratar o congelamento como certo ou como descartado, quando a decisão ainda está em aberto.",
      "Deixar a conversa pra Preparação.",
    ],
    adaptar: {
      maisFacil: "Hoje, só combinem quando vão conversar.",
      maisDificil: "Levem as dúvidas a uma consulta de planejamento familiar na UBS, as duas juntas.",
    },
    praVoces: "É decisão das duas, no tempo das duas. O app só guarda a ordem; o resto é de vocês.",
  },
};

export const CONSULTAS = {
  itens: ITENS_CONSULTAS,
  instrucoes: INSTRUCOES_CONSULTAS,
} satisfies Fatia;
