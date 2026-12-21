import type { Fatia } from "@/catalogo/juntar";
import { naFilaDoCuidado } from "./compra-cuidado";
import type { Id, Instrucao, ItemRotina, Produto } from "@/catalogo/tipos";
import { VERBA_CUIDADO_MES } from "../objetivo/metas";

// Fatia dos pelos (E6, Task 9; misto da decisão dela, 2026-12-21). Meta final: zero pelo, pelo laser. Até lá, MISTO:
// aparador no sábado na virilha e na parte íntima, frente e trás (menos foliculite e mancha); pele lisa com creme
// depilatório na axila (quarta e domingo) e no braço (domingo), fora do sábado, que já tem o aparador; pernas e coxas com o depilador de 15 em 15 dias, com o
// creme como opção sem dor. Lâmina nunca. Os guias da foliculite e do laser (rosto a partir do N2, corpo a partir do N3), o aparador e o
// creme. A lâmina de reposição não é produto (rodada 1): a Compras a pediria cedo demais; o nome dela mora na
// instrução do aparador.
//
// - Fonte: objetivo-2026-12 §4 (níveis) e §6 (aparador, lâmina fora, preço do laser); pesquisa-th-saude §5 e §6; busca
//   de 2026-12-18 (preço do aparador e da lâmina em vitrine, troca da lâmina a cada 4 meses pela Philips, laser em pele
//   morena: diodo e Nd:YAG longo, menos mancha que luz pulsada; esfoliação contra o encravado do depilador).
// - Pernas no domingo do fim de semana A, à tarde, depois do banho do cabelo (lote 4, 2026-12-21): no sábado à noite,
//   com o aparador, a noite passava de 50 min e o teto de app à noite é 30 (NOITE_APP_MAX_MIN; conteudo/noite.ts). De dia
//   cabem os 20 a 30 min. A perna fica lisa no fim de semana B, uma semana depois.
// - Creme depilatório (busca de 2026-12-21): Depi Roll corporal 100 g ~R$ 22 (Drogasil); Veet pele sensível 100 ml
//   ~R$ 42 (Drogasil, Drogaria São Paulo, Pague Menos) como alternativa pra pele que irrita. Escolhido o creme e não a
//   cera fria: na axila e no braço não dói, não precisa de pelo comprido pra pegar e um frasco serve pras duas áreas.
//   Pele morena: teste de 24 h antes, nunca no dia de sol forte, hidratante depois (só no dia seguinte, se arder).
// - Marca e modelo moram no texto da instrução; o rótulo visível é neutro. A cidade nunca entra no texto.
// - Os produtos aparecem na área Pele da Lista (lista-areas.ts), que mostra pele e pelos.

const SABADO = [6];
// O creme sai do sábado (o aparador já pesa a noite): quarta e domingo, 3 e 4 dias de intervalo.
const QUARTA_E_DOMINGO = [3, 0];
const DOMINGO = [0];

export const ITENS_PELOS: ItemRotina[] = [
  { id: "aparador", nome: "Aparador", resumo: "sábado à noite, com o pente", periodo: "antes-dormir", dias: SABADO, instrucao: "aparador", atributo: "pelos" },
  { id: "liso", nome: "Pele lisa", resumo: "creme na axila; no domingo, braço também", periodo: "antes-dormir", dias: QUARTA_E_DOMINGO, instrucao: "liso", atributo: "pelos" },
  {
    id: "depilar-pernas", nome: "Pernas", resumo: "depilador, de 15 em 15 dias, depois do banho", periodo: "depois-trabalho", dias: DOMINGO,
    instrucao: "depilar-pernas",
    atributo: "pelos", variante: "A",
  },
];

const VERBA = `R$ ${VERBA_CUIDADO_MES}`;
const NAO_ARRANCAR = "Entre as sessões, não arranque o pelo da área: nada de pinça, cera ou depilador. O laser precisa da raiz.";

export const INSTRUCOES_PELOS: Record<Id, Instrucao> = {
  aparador: {
    titulo: "Aparar no sábado",
    praQueServe:
      "Tirar o volume da virilha e da parte íntima, frente e trás, sem lâmina. A lâmina rente é o que mais encrava o pelo e deixa mancha escura nessas dobras; o aparador corta curto sem raspar a pele. É a ponte até o laser, que é o caminho pro zero pelo. A axila não entra aqui: ela fica lisa com o creme (item Pele lisa).",
    quanto: "Todo sábado à noite, antes do banho, uns 10 min.",
    passos: [
      "Com a pele seca, encaixe o pente que veio na caixa.",
      "Comece pela virilha: estique a pele de leve com a outra mão e passe o aparador contra o crescimento do pelo, em movimentos curtos.",
      "Na parte íntima, na frente, estique a pele com a mão e passe devagar, sem apertar o aparador.",
      "Atrás: de cócoras ou com um pé no vaso, use um espelho no chão e passe de leve, sempre com o pente.",
      "Se quiser mais curto, tire o pente e passe a favor do pelo, sem apertar.",
      "Tome banho morno e lave as áreas com sabonete comum, sem bucha.",
      "Enxágue o aparador em água corrente e deixe secar aberto.",
    ],
    praRenderMais:
      "Com o pente, o pelo fica com 1 a 3 mm e quase não encrava; sem pente fica mais liso, e encrava um pouco mais. Sem a inflamação toda semana, a mancha antiga da virilha vai clareando aos poucos, em meses. Na parte íntima, o tom um pouco mais escuro que o resto é o natural: o que sai é a mancha da foliculite, não o degradê.",
    comoSaberSeEstaCerto:
      "Na segunda-feira, nada de bolinha vermelha nem coceira. Bolinha que aparece é sinal de passar sem pente rente demais ou de apertar o aparador.",
    errosComuns: [
      "Voltar pra lâmina na virilha ou na parte íntima: é ela que encrava e mancha.",
      "Apertar o aparador contra a pele pra ficar mais rente.",
      "Passar em cima de encravado inflamado: espere acalmar.",
      "Tirar o pente atrás: ali a pele é fina e o aparador corta.",
      "Passar creme depilatório na virilha ou na parte íntima: queima a pele fina e mancha. Ali é só o aparador.",
    ],
    adaptar: {
      maisFacil: "Ainda sem o aparador: tesoura de ponta redonda, com o pelo levantado por um pente. Não volte pra lâmina enquanto espera.",
      maisDificil: "Pelo que encrava mesmo com o aparador: é caso de laser (guia do laser no corpo).",
    },
  },
  liso: {
    titulo: "Pele lisa com creme",
    praQueServe:
      "Deixar axila e braço lisos sem lâmina e sem dor. O creme dissolve o pelo rente à pele: não corta em ponta como a lâmina, então encrava bem menos, e não puxa a raiz como a cera. Junto com o aparador na virilha e o depilador nas pernas, é o misto até o laser.",
    quanto:
      "Quarta e domingo à noite, uns 10 min: axila nos dois dias; braço só no domingo. Uma camada grossa que cubra o pelo: uma noz por axila, duas palmas por braço.",
    passos: [
      "Na primeira vez, faça o teste: um pouco de creme num pedaço pequeno do braço, pelo tempo mínimo da caixa. Espere 24 h: sem ardência, vermelhidão nem mancha, pode usar.",
      "Com a pele seca e sem desodorante, espalhe o creme com a espátula numa camada grossa, sem esfregar.",
      "Ardeu forte ou queimou em qualquer momento: tire na hora com a espátula e enxágue com bastante água fria.",
      "Espere 3 min, ou o tempo mínimo da caixa se for menor, e teste um pedacinho com a espátula: o pelo sai sem puxar?",
      "Se ainda não sai, espere mais 1 ou 2 min, sem passar do tempo máximo da caixa.",
      "Tire com a espátula, contra o pelo, e enxágue com água fria até não sobrar creme.",
      "Seque batendo a toalha. Hidratante só no braço, e só se não arder; na axila, nada até de manhã.",
      "De manhã, na axila, só o desodorante sem álcool. Se arder, pule o desodorante nesse dia.",
    ],
    esperas: [{ passo: 3, segundos: 180 }, { passo: 4, segundos: 60 }],
    praRenderMais:
      "À noite, e nunca com a pele ardida de sol: se passou o domingo na praia ou no sol forte, deixe pra noite seguinte. A pele recém-depilada mancha fácil no sol, e pele morena mancha mais. No dia seguinte, protetor de corpo no braço como sempre. O creme dissolve só o pelo de fora: em 3 a 5 dias ele volta, por isso duas vezes por semana na axila.",
    comoSaberSeEstaCerto: "O pelo sai inteiro com a espátula, sem puxar, e a pele fica sem ardência nem pontos vermelhos no dia seguinte.",
    errosComuns: [
      "Passar do tempo máximo da caixa: queima a pele e deixa mancha.",
      "Usar na virilha ou na parte íntima: ali é o aparador.",
      "Passar em pele cortada, irritada ou logo depois do depilador: espere 3 dias.",
      "Desodorante com álcool ou perfume logo depois: arde e irrita.",
      "Voltar pra lâmina quando o creme acabar: espere a compra.",
    ],
    adaptar: {
      maisFacil: "Semana corrida: só a axila, no domingo.",
      maisDificil: "Ardeu ou manchou mesmo seguindo o tempo: troque pela versão pra pele sensível; se continuar, pare e fale com a dermatologista.",
    },
  },
  "depilar-pernas": {
    titulo: "Pernas com o depilador",
    praQueServe:
      "Perna lisa por 2 a 3 semanas: o depilador puxa o pelo pela raiz, e com o tempo o pelo volta mais fino e dói menos. O risco é o encravado, e quem segura ele é a esfoliação.",
    quanto: "De 15 em 15 dias, no domingo do fim de semana A, à tarde, depois do banho de lavar o cabelo: 20 a 30 min nas duas pernas, das canelas às coxas.",
    passos: [
      "Um ou dois dias antes, no banho, passe a luva de esfoliar nas pernas, sem força.",
      "Depois do banho de lavar o cabelo, seque bem as pernas.",
      "Ligue o depilador na velocidade baixa.",
      "Estique a pele com a outra mão.",
      "Passe devagar contra o crescimento do pelo, com o depilador em pé na pele, sem apertar.",
      "Comece pela canela, que dói menos, e suba pro joelho e a coxa.",
      "Termine com água fria. Hoje o hidratante do corpo vai no resto do corpo; nas pernas, só amanhã (na pele recém-depilada a ureia arde).",
      "Limpe a cabeça do depilador com a escovinha e álcool 70.",
    ],
    praRenderMais:
      "Esfoliar 1 ou 2 vezes por semana entre as sessões é o que mais segura o encravado. De 15 em 15 dias o depilador pega os pelos que estavam nascendo; espaçando mais, a dor volta. Na terceira ou quarta sessão o pelo já vem mais fino.",
    comoSaberSeEstaCerto:
      "Pontinhos vermelhos no dia são normais e somem em até 2 dias. Encravado que vira bolinha com pus, ou que dói, é foliculite: veja o guia.",
    errosComuns: [
      "Passar rápido ou com a pele frouxa: quebra o pelo em vez de puxar, e ele encrava.",
      "Usar o depilador na virilha ou na parte íntima: ali é o aparador. Na axila, o creme dói menos.",
      "Esfoliar logo depois de depilar: espere 2 dias.",
      "Espremer o encravado.",
    ],
    adaptar: {
      maisFacil:
        "Sem energia ou sem aguentar a dor: o creme depilatório do item Pele lisa nas pernas e nas coxas, sem dor. Dura menos (uns 4 a 7 dias) e gasta mais creme; o depilador continua sendo o que deixa liso por mais tempo.",
      maisDificil: "Encravado demais nas pernas: o laser nas pernas entra depois da virilha e da axila (guia do laser no corpo).",
    },
  },

  // ─── Guias ────────────────────────────────────────────────────────────────
  foliculite: {
    titulo: "Foliculite: pelo encravado e mancha",
    praQueServe:
      "Bolinha vermelha, coceira e mancha escura na virilha, na axila, no pescoço e nas pernas vêm quase sempre do pelo cortado rente que volta pra dentro da pele. Cada inflamação deixa uma mancha: cortar o ciclo vale mais que tratar a mancha.",
    quanto: "Prevenção toda semana; a compressa só quando aparecer encravado.",
    passos: [
      "No corpo, lâmina nunca: aparador na virilha e na parte íntima, creme na axila e no braço, depilador nas pernas.",
      "No rosto e no pescoço a lâmina continua até o laser: barbeie a favor do pelo, sem esticar a pele e sem passar duas vezes no mesmo lugar.",
      "Espuma ou gel de barbear no rosto por 1 a 2 min antes; lâmina nova, sem apertar.",
      "No banho, 2 vezes por semana, espalhe o sabonete de rosto na virilha, longe da parte íntima; nas pernas só se encravar.",
      "Deixe a espuma agir 1 min e enxágue.",
      "Use roupa de baixo de algodão e roupa solta na virilha, ainda mais no calor.",
      "Encravado aparecendo: compressa de pano morno por 5 min, duas vezes por dia.",
      "Não fure com agulha nem tire com pinça: deixe o pelo sair sozinho.",
      "Espere a pele acalmar antes de aparar ou depilar ali de novo.",
    ],
    esperas: [{ passo: 2, segundos: 60 }, { passo: 4, segundos: 60 }, { passo: 6, segundos: 300 }],
    praRenderMais:
      "O ácido salicílico do sabonete de rosto solta a pele morta que prende o pelo. Protetor nas pernas e no pescoço segura a mancha de escurecer no sol. Clarear mancha antiga com ácido é conversa pra dermatologista, nunca por conta própria na pele fina.",
    comoSaberSeEstaCerto: "Em 4 a 8 semanas sem lâmina aparecem bem menos bolinhas novas. A mancha antiga demora mais.",
    errosComuns: [
      "Espremer ou cutucar: é o que vira mancha e cicatriz.",
      "Esfoliar a pele inflamada ou logo depois de depilar.",
      "Passar ácido na parte íntima.",
      "Achar que caroço grande que dói é encravado comum.",
    ],
    adaptar: {
      maisFacil:
        "O mínimo: nada de lâmina (aparador na virilha, creme na axila) e roupa de baixo de algodão. Se o pescoço vive encravado, barbeie só a favor do pelo, uma passada, com lâmina nova, e compressa morna antes.",
      maisDificil:
        "Bolinha com pus que se espalha, dor forte, febre ou caroço que volta no mesmo lugar: consulta na UBS ou com a dermatologista; pode precisar de remédio.",
    },
  },
  "laser-rosto": {
    titulo: "Laser no rosto: a barba primeiro",
    praQueServe:
      "A barba é o que mais pesa no rosto, e o hormônio não tira: barba é com laser. Dá pra começar antes da TH, e quanto antes começar, antes a sombra some.",
    quanto:
      "No nível 2 de Pelos. Em geral de 8 a 12 sessões no rosto, uma a cada 4 a 6 semanas, e retoque de vez em quando. Pelo branco ou loiro não responde ao laser: esse fio é com eletrólise.",
    passos: [
      "Peça orçamento em 2 ou 3 clínicas da sua cidade, do pacote de barba completa: rosto e pescoço.",
      "Pergunte qual laser usam: diodo ou Nd:YAG são os mais seguros pra pele morena; luz pulsada mancha mais.",
      "Faça a avaliação e o teste numa área pequena antes de fechar o pacote.",
      "Pergunte se o preço inclui retoque e o que acontece se faltar a uma sessão.",
      NAO_ARRANCAR,
      "Na véspera de cada sessão, barbeie o rosto.",
      "Pare o gel da noite 1 semana antes de cada sessão.",
      "Depois da sessão, protetor toda manhã e nada de sol direto no rosto por 2 semanas.",
    ],
    praRenderMais:
      "Junte o valor na Reserva dos itens grandes (Finanças), depois da reserva de emergência, em vez de tirar da verba do mês. O pacote pago de uma vez costuma sair mais barato por sessão, mas só feche depois do teste. Pele morena com o aparelho errado mancha: escolha quem atende pele como a sua.",
    comoSaberSeEstaCerto:
      "Depois de 3 ou 4 sessões a barba volta mais rala e em falhas. Promessa de resultado definitivo em 3 sessões é sinal pra procurar outro lugar.",
    errosComuns: [
      "Ir à sessão bronzeada ou com o rosto ardido de sol.",
      "Arrancar o pelo entre as sessões.",
      "Fechar pacote barato sem avaliação nem teste.",
      "Esperar o hormônio tirar a barba: ele afina o pelo do corpo, a barba fica.",
    ],
    adaptar: {
      maisFacil: "Comece pela parte que mais aparece, queixo e buço: custa menos que o rosto inteiro.",
      maisDificil: "Fio branco ou loiro que sobra no fim: eletrólise, fio a fio.",
    },
  },
  "laser-corpo": {
    titulo: "Laser no corpo",
    praQueServe:
      "Depois do rosto, o laser na virilha e na axila acaba com o encravado e a mancha de vez: sem pelo, sem inflamação. Antes de uma eventual cirurgia, o laser da parte íntima é exigido e leva de 6 a 15 meses.",
    quanto:
      "No nível 3 de Pelos. Pacote de virilha completa: R$ 1.200 a R$ 2.200 (média nacional de 2026; o da sua cidade pode ser outro). Em geral de 6 a 10 sessões, uma a cada 4 a 8 semanas.",
    passos: [
      "Junte o valor na Reserva dos itens grandes (Finanças), fora da verba do mês.",
      "Peça orçamento de virilha completa e axila juntas: no mesmo pacote costuma sair mais barato.",
      "Pergunte pelo diodo ou pelo Nd:YAG, como no rosto, e faça o teste antes.",
      NAO_ARRANCAR,
      "Até 2 dias antes de cada sessão, ou como a clínica pedir, passe o aparador sem pente.",
      "Depois da sessão, roupa de algodão solta e nada de sol direto na área por 2 semanas.",
      "Deixe as pernas por último: é a área maior e mais cara, e o depilador resolve até lá.",
    ],
    praRenderMais:
      "Virilha e axila primeiro são o que corta o encravado mais rápido. Se a cirurgia entrar nos planos, conte de 6 a 15 meses de laser da parte íntima pra trás a partir da data.",
    comoSaberSeEstaCerto: "A cada sessão volta menos pelo, e quase não aparece encravado novo.",
    errosComuns: [
      "Arrancar o pelo entre as sessões.",
      "Fazer a sessão com a pele irritada ou bronzeada.",
      "Fechar pacote sem avaliação.",
      "Tirar da verba do mês: o laser sai da Reserva dos itens grandes.",
    ],
    adaptar: {
      maisFacil: "Só a axila primeiro: é a área menor e mais barata.",
      maisDificil: "Pelo claro ou branco que sobra: eletrólise.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-creme-depilatorio": {
    titulo: "Creme depilatório: qual comprar",
    praQueServe: "Um creme depilatório corporal, pra axila e braço: sem dor, sem lâmina e barato.",
    quanto: "Um frasco de 100 g dura uns 5 semanas: uns 8 g por semana na axila e uns 12 g no braço. Entra na Compras no 2º mês, pra caber na verba: até lá, lâmina não.",
    passos: [
      "A referência barata é o Depi Roll creme depilatório corporal, 100 g: perto de R$ 22.",
      "Se a pele arder com ele, troque pelo Veet Pure pele sensível, 100 ml: perto de R$ 42.",
      "Confira na caixa: 'corporal', com espátula, e o tempo de ação.",
    ],
    praRenderMais: "Promoção de leve dois compensa: o creme fechado dura meses no armário.",
    comoSaberSeEstaCerto: "Na caixa: o creme e a espátula. Na primeira vez, o teste de 24 h passou sem ardência.",
    errosComuns: [
      "Comprar o facial ou o de virilha achando que serve pra tudo: siga a área da caixa e nunca use na parte íntima.",
      "Comprar cera quente pra fazer em casa: no calor e sozinha, queima e mancha.",
    ],
    adaptar: {
      maisFacil: "Acabou antes da compra: espere. A lâmina volta a encravar.",
      maisDificil: "Usando também nas pernas, o frasco dura umas 2 semanas: compre o de 200 g.",
    },
  },
  "p-aparador": {
    titulo: "Aparador: qual comprar e quando",
    praQueServe:
      "Um aparador à prova d'água que corta rente sem raspar a pele, pra virilha e parte íntima. É compra única: dura anos, e só a lâmina troca.",
    quanto: `Um, pra vida toda: só a lâmina troca. É compra única, então entra já na primeira semana, junto com o 1º mês do cuidado. Sozinho ele custa mais que a verba de ${VERBA} do mês, então nesse mês a Compras vai mostrar que passa: é uma vez só, e parcelar sem juros alivia. Não use a Reserva de emergência nem a dos itens grandes pra ele.`,
    passos: [
      "O recomendado é o Philips OneBlade Intimate (QP1924), feito pra virilha e parte íntima: perto de R$ 290.",
      "A alternativa é o OneBlade QP2824, de rosto e corpo: R$ 210 a R$ 275. Serve se vier com o pente de corpo.",
      "Compare 2 ou 3 lojas online e confira o modelo exato na foto da caixa.",
      "Desconfie de preço muito abaixo: aparador falsificado corta mal e machuca.",
      "A reposição é a lâmina OneBlade QP210 original, kit com 2 por perto de R$ 125.",
    ],
    praRenderMais:
      "Datas grandes de promoção derrubam o preço. Parcelar sem juros alivia o mês, mas a Compras conta o valor inteiro na semana em que você marcar.",
    comoSaberSeEstaCerto: "Na caixa: o aparador, a lâmina e o pente. Na primeira passada, corta sem puxar nem arder.",
    errosComuns: [
      "Comprar barbeador de lâmina ou aparador de barba comum: corta a pele fina da virilha.",
      "Comprar junto com outra coisa grande no mesmo mês.",
    ],
    adaptar: {
      maisFacil: "Parcelar sem juros em 3 vezes alivia o mês, mas a Compras conta o valor inteiro na semana em que você marcar.",
      maisDificil: "A lâmina de reposição só quando a da caixa começar a puxar, por volta de 4 meses.",
    },
  },
};

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de vitrine conferido em 2026-12-18 (Magazine Luiza, Mercado Livre, Drogarias Pacheco/São Paulo, Fast Shop):
// Intimate QP1924 ~R$ 290; QP2824 R$ 210–275; lâmina QP210 original R$ 90–140 avulsa, ~R$ 125 o kit com 2 (só no texto
// da instrução do aparador). O aparador passa da verba do mês sozinho (pre-flight G39): entra na 1ª semana, fora da
// fila de compra (compra-cuidado.ts), por decisão dela (compra única, 2026-12-21).

// Creme depilatório, conferido em 2026-12-21: Depi Roll corporal 100 g R$ 22,19 (Drogasil), R$ 30,99 (Pague Menos);
// Veet pele sensível 100 ml ~R$ 42 (Drogasil, Drogaria São Paulo, Pague Menos, CliqueFarma). Dose: axila 2×/semana
// ~4 g cada (8 g) + braços 1×/semana ~12 g = ~20 g/semana → 100 g ≈ 35 dias.

export const PRODUTOS_PELOS: Produto[] = [
  { id: "aparador", nome: "Aparador", lugar: "online", precoRef: 290, unidade: "unidade", atributo: "pelos", instrucao: "p-aparador" },
  { id: "creme-depilatorio", nome: "Creme depilatório", lugar: "farmacia", precoRef: 22, unidade: "frasco 100 g", atributo: "pelos", duraDias: 35, instrucao: "p-creme-depilatorio" },
];

export const PELOS = {
  itens: ITENS_PELOS,
  instrucoes: INSTRUCOES_PELOS,
  produtos: naFilaDoCuidado(PRODUTOS_PELOS),
} satisfies Fatia;
