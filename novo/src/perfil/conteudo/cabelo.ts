import type { Fatia } from "@/catalogo/juntar";
import { naFilaDoCuidado } from "./compra-cuidado";
import type { Id, Instrucao, ItemRotina, Periodo, Produto } from "@/catalogo/tipos";
import { CABELO_PRAZO_MESES as PRAZO } from "../objetivo/metas";

// Fatia do cabelo (E6, Task 8): lavar 4 vezes na semana com o finalizador que segura na umidade, máscara no domingo,
// abacaxi ou touca pra dormir, os guias da meta (rabo alto cacheado, a referência dela), do contorno e do cronograma,
// e os produtos que repõem. Substitui os produtos de cabelo do provisório.
//
// - Fonte: objetivo-2026-12 §4 (níveis) e §6 (o que comprar); kit de 2026-11 (#todecacho como gel); pesquisa de
//   cacheado no calor úmido (gel de fixação forte no cabelo encharcado; menos umectante e óleo com ar abafado).
// - Lavar seg/qua/sex (dias de treino de baixo, os que mais suam) e domingo (com a máscara); ter/qui só reativar.
// - Marca mora no texto da instrução; o rótulo visível é neutro.
// - Caspa e ressecamento do couro (OBJETIVO §11, 2026-12-21): shampoo de cetoconazol 2% no lugar do shampoo comum na
//   lavagem de segunda e de sexta, só no couro, 3 a 5 min, por 4 semanas; depois, manutenção só na segunda (bula do
//   cetoconazol shampoo: 2×/semana por 2 a 4 semanas, depois 1× a cada 1 ou 2 semanas). Preço: Cimed genérico 100 ml
//   R$ 15,19 (Drogasil e Pacheco, 2026-12-21). Não muda os dias de lavar.
// - Creme de pentear é opcional até o cabelo crescer (rodada 1, verba): a máscara enxaguada pela metade faz de leave-in.

const TODO = [0, 1, 2, 3, 4, 5, 6];

const item = (id: string, nome: string, resumo: string, periodo: Periodo, dias: number[]): ItemRotina => ({
  id, nome, resumo, periodo, dias, instrucao: id, atributo: "cabelo",
});

export const ITENS_CABELO: ItemRotina[] = [
  item("cabelo-lavar", "Lavar o cabelo", "shampoo no couro, gel no cabelo encharcado", "depois-trabalho", [0, 1, 3, 5]),
  item("mascara", "Máscara", "junto com a lavagem de domingo", "depois-trabalho", [0]),
  item("cabelo-noite", "Cabelo pra dormir", "abacaxi frouxo ou touca", "antes-dormir", TODO),
];

const meses = (x: readonly [number, number]) => `${x[0]} a ${x[1]} meses`;

export const INSTRUCOES_CABELO: Record<Id, Instrucao> = {
  "cabelo-lavar": {
    titulo: "Lavar e finalizar o cacho",
    praQueServe:
      "Tirar o suor do treino do couro e deixar o cacho definido e preso no gel, que é a capa contra a umidade e a maresia. Fio que quebra menos chega mais rápido ao rabo alto.",
    quanto:
      "Segunda, quarta e sexta depois do treino, e domingo. Na terça e quinta, depois do treino, só molhe e reative o cacho com um pouco de máscara.",
    passos: [
      "Molhe bem o cabelo com água fria ou morna.",
      "Ponha o shampoo só no couro e massageie com a ponta dos dedos, sem unha. Na segunda e na sexta, use o shampoo anticaspa no lugar dele e deixe agir no couro enquanto conta 4 min.",
      "Enxágue: a espuma que escorre já limpa o comprimento.",
      "Passe uma mão de máscara do meio às pontas, como condicionador.",
      "Desembarace com os dedos, de baixo pra cima.",
      "Enxágue só metade da máscara: o que fica no fio faz de leave-in.",
      "Lave o corpo agora, depois do cabelo, pro condicionador não ficar nas costas.",
      "Nas costas e no peito, espalhe o sabonete de rosto.",
      "Deixe a espuma agir 1 min e enxágue.",
      "Se tiver creme de pentear, espalhe uma noz com o cabelo pingando. Se não tiver, siga pro gel.",
      "Ainda encharcado, espalhe o gel por cima e amasse o cacho de baixo pra cima.",
      "Tire o excesso de água apertando com uma camiseta de algodão, sem esfregar.",
      "Deixe secar sem mexer até o gel formar uma casquinha.",
      "Seco, amasse de leve com as mãos pra quebrar a casquinha.",
    ],
    esperas: [{ passo: 1, segundos: 240 }, { passo: 8, segundos: 60 }],
    praRenderMais:
      "Caspa e couro que coça: o shampoo de cetoconazol 2% na segunda e na sexta por 4 semanas; depois, só na segunda, pra não voltar. Se a caspa voltar, mais 4 semanas de duas vezes. Ele resseca um pouco: só no couro, e a máscara no comprimento como sempre. Na umidade, quem segura o cacho é o gel de fixação forte no cabelo encharcado: creme sozinho incha com o ar abafado. Em dia muito úmido, mais gel e menos máscara no fio; sem óleo puro.",
    comoSaberSeEstaCerto:
      "Seco, o cacho fica definido e solto ao toque, sem frizz por cima no fim do dia. Ficou duro: faltou amassar. Arrepiou: faltou gel ou o cabelo já estava secando.",
    errosComuns: [
      "Passar o gel no cabelo só úmido ou já seco: o cacho arrepia.",
      "Mexer ou pentear enquanto seca.",
      "Secar esfregando a toalha.",
      "Shampoo no comprimento todo: resseca as pontas.",
    ],
    adaptar: {
      maisFacil: "Sem tempo: shampoo, máscara e gel, sem as costas.",
      maisDificil: "Seque com difusor no ar morno, de baixo pra cima, sem mexer no cacho: dá volume na raiz.",
    },
  },
  mascara: {
    titulo: "Máscara de domingo",
    praQueServe:
      "Hidratar o fio uma vez por semana: o cacho fica mais macio, com menos frizz e menos quebra. Não faz o cabelo crescer mais rápido.",
    quanto: "Domingo, no lugar do condicionador da lavagem: uma mão cheia pro cabelo todo.",
    passos: [
      "Depois do shampoo, tire o excesso de água apertando o cabelo.",
      "Espalhe a máscara do meio às pontas, mecha por mecha.",
      "Prenda o cabelo no alto e deixe agir 10 min.",
      "Enxágue só metade e siga com o gel.",
    ],
    esperas: [{ passo: 2, segundos: 600 }],
    praRenderMais:
      "Uma touca plástica ou toalha morna por cima enquanto age pode ajudar o produto a entrar; deixar mais tempo não rende mais.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "O fio sai do banho escorregando, sem nós, e seco fica macio.",
    errosComuns: ["Deixar horas achando que rende mais.", "Passar na raiz: pesa e engordura o couro."],
    adaptar: {
      maisFacil: "Sem tempo no domingo: passe como condicionador e enxágue em seguida.",
      maisDificil: "A cada 2 semanas, a nutrição do cronograma entra aqui (guia do cronograma).",
    },
  },
  "cabelo-noite": {
    titulo: "Cabelo pra dormir",
    praQueServe:
      "Proteger o cacho do atrito com o travesseiro: menos frizz e menos fio quebrado, e o cacho do dia seguinte não precisa de lavagem.",
    quanto: "Toda noite, antes de deitar.",
    passos: [
      "Cabelo ainda curto: touca de cetim cobrindo tudo.",
      "Quando alcançar o alto: junte o cabelo no alto da cabeça, como um abacaxi.",
      "Prenda frouxo com um elástico de tecido macio, sem apertar.",
    ],
    praRenderMais:
      "Elástico de tecido no lugar do de borracha: não marca nem quebra o fio no mesmo ponto toda noite.",
    comoSaberSeEstaCerto: "De manhã, o cacho está no lugar e só pede água ou um pouco de máscara pra reativar.",
    errosComuns: ["Prender apertado: quebra o fio e puxa a raiz.", "Dormir com o cabelo encharcado e solto."],
    adaptar: {
      maisFacil: "Cabelo ainda curto: só a touca.",
      maisDificil: "Fronha de cetim também, pro que escapar da touca.",
    },
  },

  // ─── Guias ────────────────────────────────────────────────────────────────
  "cabelo-meta": {
    titulo: "A meta: rabo alto cacheado",
    praQueServe:
      "O cabelo da Lucia: cacheado, cheio, comprido e preso em rabo alto. O caminho é deixar crescer sem cortar comprimento e quebrar o mínimo no caminho.",
    quanto: `Estimativa: rabinho em ${meses(PRAZO.rabinho)}; rabo alto cheio, com a faixa vermelha, em ${meses(PRAZO.raboAlto)}. Varia de pessoa pra pessoa.`,
    passos: [
      "Até o rabinho: lavagem com gel 4 vezes por semana, abacaxi ou touca toda noite e só o contorno a cada 3 a 4 meses.",
      "Nos meses em que as laterais ainda não prendem, segure com presilha, faixa ou bandana.",
      "No rabinho: prenda meio cabelo no alto e deixe o resto solto.",
      "No rabo alto: junte tudo no alto com a faixa vermelha, sem puxar a raiz.",
    ],
    praRenderMais:
      "O cabelo cresce em média 1 a 1,5 cm por mês, e o cacho encolhe ao secar: esticado, ele é bem maior do que parece. O que acelera é quebrar menos, não cortar.",
    comoSaberSeEstaCerto:
      "Meça uma mecha da nuca esticada a cada 3 meses e anote: o número sobe mesmo quando o cacho parece igual.",
    errosComuns: [
      "Cortar pra crescer mais rápido.",
      "Prender sempre apertado no mesmo ponto.",
      "Química de alisar ou chapinha: quebra o cacho e o comprimento.",
    ],
    adaptar: {
      maisFacil: "Dia ruim de cabelo: bandana ou faixa e pronto.",
      maisDificil: "Trancinhas finas na frente, quando o comprimento deixar, como a Lucia. Em casa primeiro, se a rua pedir discrição.",
    },
  },
  "cabelo-corte": {
    titulo: "Corte: só o contorno",
    praQueServe:
      "Cortar não acelera o crescimento: o cabelo cresce da raiz. O contorno só tira ponta quebrada e dá forma enquanto cresce.",
    quanto: "Só o contorno, a cada 3 a 4 meses.",
    passos: [
      "Peça só o contorno, sem tirar comprimento.",
      "Se o salão fizer, peça o corte no cabelo seco e cacheado, mecha por mecha.",
      "Peça pra não mexer nas laterais curtas: elas precisam crescer pro rabo alto.",
      "Na nuca e em volta da orelha, peça só pra arredondar.",
    ],
    praRenderMais:
      "Corte a seco mostra onde cada cacho cai; corte molhado engana pelo encolhimento e costuma tirar mais do que devia.",
    comoSaberSeEstaCerto: "Você sai do salão com o mesmo comprimento e sem as pontas espetadas.",
    errosComuns: ["Deixar o salão repicar ou fazer camada curta em cima.", "Cortar todo mês."],
    adaptar: {
      maisFacil: "Sem salão no mês: espere; ponta quebrada aguenta mais um mês.",
      maisDificil: "Com o rabinho, peça camadas longas só embaixo, pra dar volume sem perder comprimento.",
    },
  },
  "cabelo-cronograma": {
    titulo: "Cronograma: a versão enxuta",
    praQueServe:
      "Melhorar o aspecto do fio: brilho, maciez e menos frizz. A evidência é fraca, e ele não faz o cabelo crescer mais rápido.",
    quanto:
      "Hidratação toda semana (a máscara de domingo) e nutrição a cada 2 semanas. Reconstrução só se o fio ficar elástico e quebrando.",
    passos: [
      "Hidratação: a máscara de domingo já é a hidratação, sem outro produto.",
      "Nutrição, a cada 2 semanas: misture meia colher de chá de azeite na máscara de domingo.",
      "Deixe agir os mesmos 10 min da máscara e enxágue bem.",
      "Reconstrução: só se o fio molhado esticar como chiclete e arrebentar. Aí, peça orientação antes de comprar.",
    ],
    esperas: [{ passo: 2, segundos: 600 }],
    praRenderMais:
      "O que mais muda o cacho no calor é o gel no cabelo encharcado e o abacaxi pra dormir, não o cronograma. Se o tempo apertar, fique só com a máscara de domingo.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Cacho macio e com brilho, sem ficar pesado nem oleoso na raiz.",
    errosComuns: ["Óleo puro no cabelo no calor úmido: pesa e engordura.", "Reconstrução toda semana: endurece o fio."],
    adaptar: {
      maisFacil: "Só a máscara de domingo, sem a nutrição.",
      maisDificil: "Anote o aspecto do cacho a cada domingo e corte o passo que não mudar nada em 4 semanas.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-shampoo": {
    titulo: "Shampoo: qual comprar",
    praQueServe: "Limpar suor e oleosidade do couro 4 vezes por semana sem ressecar o cacho.",
    quanto: "Um frasco de 300 a 350 ml dura uns 2 meses, só no couro. Entra na Compras no 4º mês, pra caber na verba: até lá, use o que tiver em casa.",
    passos: [
      "Serve um shampoo de mercado pra cacheados ou suave, na faixa barata: Novex, Seda ou Elseve.",
      "Leve o frasco maior quando a diferença de preço for pequena.",
    ],
    praRenderMais: "Shampoo só no couro: o frasco dura o dobro e as pontas não ressecam.",
    comoSaberSeEstaCerto: "O couro fica limpo até a próxima lavagem e o comprimento não fica áspero.",
    errosComuns: ["Shampoo antirresíduo toda lavagem: resseca o cacho."],
    adaptar: {
      maisFacil: "Acabou no meio da semana: lave só com a máscara até comprar.",
      maisDificil: "Caspa: na segunda e na sexta, o shampoo anticaspa entra no lugar deste (item Lavar o cabelo).",
    },
  },
  "p-shampoo-anticaspa": {
    titulo: "Shampoo anticaspa: qual comprar",
    praQueServe: "Shampoo de cetoconazol 2%: trata o fungo que faz a caspa e a coceira do couro. É remédio de farmácia, sem receita.",
    quanto: "Um frasco de 100 ml dura uns 3 meses e meio: duas lavagens por semana no primeiro mês, depois uma.",
    passos: [
      "No balcão, peça cetoconazol shampoo 2%, genérico, 100 ml: o da Cimed sai perto de R$ 15.",
      "Confira no rótulo: 20 mg/ml é o mesmo que 2%.",
      "Não leve o de uso veterinário, que aparece na mesma busca.",
    ],
    praRenderMais: "O preço do mesmo genérico varia mais que o dobro de uma farmácia pra outra: compare.",
    comoSaberSeEstaCerto: "Em 2 a 4 semanas o couro para de coçar e as escamas brancas somem.",
    errosComuns: [
      "Passar no comprimento: resseca o cacho.",
      "Enxaguar logo: precisa de 3 a 5 min no couro.",
    ],
    adaptar: {
      maisFacil: "Esqueceu na sexta: use na lavagem de domingo.",
      maisDificil: "Caspa que não melhora em 4 semanas, ou couro vermelho e ferido: dermatologista pelo SUS.",
    },
  },
  "p-mascara-cabelo": {
    titulo: "Máscara: qual comprar",
    praQueServe:
      "Um pote grande de creme de tratamento pra cacheados faz as vezes de condicionador e de leave-in nas lavagens e de máscara no domingo: um produto no lugar de três.",
    quanto: "Um pote de 1 kg dura uns 3 meses. Entra na Compras no 2º mês: até lá, o condicionador que tiver em casa.",
    passos: [
      "A referência é o creme de tratamento Novex Meus Cachos, pote de 1 kg.",
      "Se faltar, serve a máscara Elseve ou outro creme de tratamento de 1 kg pra cacheados.",
    ],
    praRenderMais: "O pote de 1 kg sai bem mais barato por grama que o de 400 g.",
    comoSaberSeEstaCerto: "O cabelo desembaraça com os dedos e não pesa na raiz.",
    errosComuns: ["Comprar máscara pequena de marca cara: o resultado no cacho é parecido."],
    adaptar: {
      maisFacil: "Se pesar demais no calor, use menos nas lavagens e mais só no domingo.",
      maisDificil: "Se o cacho seguir áspero, troque de linha no próximo pote e compare.",
    },
  },
  "p-finalizador": {
    titulo: "Finalizador: qual comprar",
    praQueServe:
      "O gel de fixação forte é a capa do cacho contra a umidade e a maresia. É o produto que mais muda o resultado no calor.",
    quanto: "Um pote de 550 g dura uns 2 meses e meio com o cabelo curto. Entra na Compras no 3º mês: até lá, o creme ou gel que tiver em casa.",
    passos: [
      "A referência é a gelatina Salon Line #todecacho Mix Verde (Super Definição), 550 g.",
      "Se faltar, serve outra gelatina #todecacho de fixação forte ou a Lola Meu Cacho Minha Vida.",
    ],
    praRenderMais:
      "A #todecacho de 550 g é o melhor preço por grama. Se arrepiar em dia muito úmido, troque pela outra opção no próximo pote e compare.",
    comoSaberSeEstaCerto: "Seca formando casquinha e, depois de amassar, o cacho segura a umidade até a noite.",
    errosComuns: ["Gel fraco ou de definição leve: não segura na umidade."],
    adaptar: {
      maisFacil: "Pouco gel em dia seco, mais gel em dia abafado.",
      maisDificil: "Com o cabelo maior, o pote acaba antes: confira o fim dele e ajuste a compra.",
    },
  },
  "p-touca-cetim": {
    titulo: "Touca: qual comprar",
    praQueServe: "Proteger o cacho do atrito da fronha enquanto o cabelo ainda não alcança o abacaxi.",
    quanto: "Uma touca dura anos; compra única.",
    passos: [
      "Procure touca de cetim dupla face, com elástico largo e macio.",
      "Escolha uma grande o bastante pro cabelo crescer dentro.",
      "Escolha em vermelho, vinho ou preto.",
    ],
    praRenderMais: "Online sai mais barato; elástico largo não marca a testa.",
    comoSaberSeEstaCerto: "Fica no lugar a noite toda sem apertar.",
    errosComuns: ["Touca apertada demais: marca a testa e cai de noite."],
    adaptar: {
      maisFacil: "Sem touca: fronha de cetim.",
      maisDificil: "Uma touca e uma fronha de cetim, pro que escapar.",
    },
  },
};

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de referência de mercado e farmácia, conferido em 2026-12-18 (Drogasil, CliqueFarma, Magalu, Buscapé);
// conferir na prateleira. `duraDias` com o cabelo na altura da orelha: lavagem 4×/semana; sobe o consumo quando
// crescer (a instrução avisa).

const cabelo = (id: string, nome: string, lugar: Produto["lugar"], precoRef: number, unidade: string, duraDias?: number): Produto => ({
  id, nome, lugar, precoRef, unidade, atributo: "cabelo", ...(duraDias === undefined ? {} : { duraDias }), instrucao: `p-${id}`,
});

export const PRODUTOS_CABELO: Produto[] = [
  cabelo("shampoo", "Shampoo", "mercado", 15, "frasco 300 ml", 60),
  cabelo("mascara-cabelo", "Máscara", "mercado", 30, "pote 1 kg", 90),
  cabelo("finalizador", "Finalizador", "mercado", 28, "pote 550 g", 75),
  cabelo("touca-cetim", "Touca", "online", 15, "unidade"),
  // 2 lavagens/semana × ~5 ml no 1º mês (40 ml) + 1/semana depois (60 ml ≈ 12 semanas) ≈ 110 dias.
  cabelo("shampoo-anticaspa", "Shampoo anticaspa", "farmacia", 15, "frasco 100 ml", 110),
];

export const CABELO = {
  itens: ITENS_CABELO,
  instrucoes: INSTRUCOES_CABELO,
  produtos: naFilaDoCuidado(PRODUTOS_CABELO),
} satisfies Fatia;
