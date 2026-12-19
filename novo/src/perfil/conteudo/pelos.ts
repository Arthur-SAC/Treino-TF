import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina, Produto } from "@/catalogo/tipos";
import { VERBA_CUIDADO_MES } from "../objetivo/metas";

// Fatia dos pelos (E6, Task 9): aparador no sábado (virilha, axila e parte íntima, lâmina nunca), pernas com o depilador
// de 15 em 15 dias, os guias da foliculite e do laser (rosto no N2, corpo no N3), e o aparador. A lâmina de reposição
// não é produto (rodada 1): a Compras a pediria cedo demais; o nome dela mora na instrução do aparador.
//
// - Fonte: objetivo-2026-12 §4 (níveis) e §6 (aparador, lâmina fora, preço do laser); pesquisa-th-saude §5 e §6; busca
//   de 2026-12-18 (preço do aparador e da lâmina em vitrine, troca da lâmina a cada 4 meses pela Philips, laser em pele
//   morena: diodo e Nd:YAG longo, menos mancha que luz pulsada; esfoliação contra o encravado do depilador).
// - Pernas no sábado do fim de semana A: a perna fica lisa no fim de semana B, uma semana depois.
// - Marca e modelo moram no texto da instrução; o rótulo visível é neutro. A cidade nunca entra no texto.
// - Os produtos aparecem na área Pele da Lista (lista-areas.ts), que mostra pele e pelos.

const SABADO = [6];

export const ITENS_PELOS: ItemRotina[] = [
  { id: "aparador", nome: "Aparador", resumo: "axila e virilha, sem lâmina", periodo: "antes-dormir", dias: SABADO, instrucao: "aparador", atributo: "pelos" },
  {
    id: "depilar-pernas", nome: "Pernas", resumo: "depilador, de 15 em 15 dias", periodo: "antes-dormir", dias: SABADO, instrucao: "depilar-pernas",
    atributo: "pelos", variante: "A",
  },
];

const VERBA = `R$ ${VERBA_CUIDADO_MES}`;
const NAO_ARRANCAR = "Entre as sessões, não arranque o pelo da área: nada de pinça, cera ou depilador. O laser precisa da raiz.";

export const INSTRUCOES_PELOS: Record<Id, Instrucao> = {
  aparador: {
    titulo: "Aparar no sábado",
    praQueServe:
      "Tirar o volume da virilha, da axila e da parte íntima sem lâmina. A lâmina rente é o que mais encrava o pelo e deixa mancha escura nessas dobras; o aparador corta curto sem raspar a pele.",
    quanto: "Todo sábado à noite, antes do banho, uns 10 min.",
    passos: [
      "Com a pele seca, encaixe o pente que veio na caixa.",
      "Comece pela axila: levante o braço e passe o aparador contra o crescimento do pelo, em movimentos curtos.",
      "Passe na virilha, esticando a pele de leve com a outra mão.",
      "Na parte íntima, estique a pele com a mão e passe devagar, sem apertar o aparador.",
      "Se quiser mais curto, tire o pente e passe a favor do pelo, sem apertar.",
      "Tome banho morno e lave as áreas com sabonete comum, sem bucha.",
      "Enxágue o aparador em água corrente e deixe secar aberto.",
    ],
    praRenderMais:
      "Com o pente, o pelo fica com 1 a 3 mm e quase não encrava; sem pente fica mais liso, e encrava um pouco mais. Sem a inflamação toda semana, a mancha antiga da virilha e da axila vai clareando aos poucos, em meses.",
    comoSaberSeEstaCerto:
      "Na segunda-feira, nada de bolinha vermelha nem coceira. Bolinha que aparece é sinal de passar sem pente rente demais ou de apertar o aparador.",
    errosComuns: [
      "Voltar pra lâmina na virilha, na axila ou na parte íntima: é ela que encrava e mancha.",
      "Apertar o aparador contra a pele pra ficar mais rente.",
      "Passar em cima de encravado inflamado: espere acalmar.",
      "Desodorante na axila logo depois de aparar: deixe pra manhã.",
    ],
    adaptar: {
      maisFacil: "Ainda sem o aparador: tesoura de ponta redonda, com o pelo levantado por um pente. Não volte pra lâmina enquanto espera.",
      maisDificil: "Pelo que encrava mesmo com o aparador: é caso de laser (guia do laser no corpo).",
    },
  },
  "depilar-pernas": {
    titulo: "Pernas com o depilador",
    praQueServe:
      "Perna lisa por 2 a 3 semanas: o depilador puxa o pelo pela raiz, e com o tempo o pelo volta mais fino e dói menos. O risco é o encravado, e quem segura ele é a esfoliação.",
    quanto: "De 15 em 15 dias, no sábado do fim de semana A, antes de dormir: 20 a 30 min nas duas pernas.",
    passos: [
      "Um ou dois dias antes, no banho, passe a luva de esfoliar nas pernas, sem força.",
      "Depois do banho do aparador, seque bem as pernas.",
      "Ligue o depilador na velocidade baixa.",
      "Estique a pele com a outra mão.",
      "Passe devagar contra o crescimento do pelo, com o depilador em pé na pele, sem apertar.",
      "Comece pela canela, que dói menos, e suba pro joelho e a coxa.",
      "Termine com água fria e deixe a pele sem creme perfumado até o dia seguinte.",
      "Limpe a cabeça do depilador com a escovinha e álcool 70.",
    ],
    praRenderMais:
      "Esfoliar 1 ou 2 vezes por semana entre as sessões é o que mais segura o encravado. De 15 em 15 dias o depilador pega os pelos que estavam nascendo; espaçando mais, a dor volta. Na terceira ou quarta sessão o pelo já vem mais fino.",
    comoSaberSeEstaCerto:
      "Pontinhos vermelhos no dia são normais e somem em até 2 dias. Encravado que vira bolinha com pus, ou que dói, é foliculite: veja o guia.",
    errosComuns: [
      "Passar rápido ou com a pele frouxa: quebra o pelo em vez de puxar, e ele encrava.",
      "Usar o depilador na axila, na virilha ou na parte íntima: ali é o aparador.",
      "Esfoliar logo depois de depilar: espere 2 dias.",
      "Espremer o encravado.",
    ],
    adaptar: {
      maisFacil: "Sábado sem energia: só as canelas; a coxa fica pro sábado seguinte.",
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
      "Troque a lâmina pelo aparador na virilha, na axila e na parte íntima.",
      "No rosto e no pescoço, barbeie a favor do pelo, sem esticar a pele e sem passar duas vezes no mesmo lugar.",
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
        "O mínimo: aparador no lugar da lâmina e roupa de baixo de algodão. Se o pescoço vive encravado, o aparador sem pente no pescoço deixa o pelo curto sem raspar rente.",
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
      "Junte o valor na Reserva das Finanças em vez de tirar da verba do mês. O pacote pago de uma vez costuma sair mais barato por sessão, mas só feche depois do teste. Pele morena com o aparelho errado mancha: escolha quem atende pele como a sua.",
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
    titulo: "Laser no corpo: virilha e axila",
    praQueServe:
      "Depois do rosto, o laser na virilha e na axila acaba com o encravado e a mancha de vez: sem pelo, sem inflamação. Antes de uma eventual cirurgia, o laser da parte íntima é exigido e leva de 6 a 15 meses.",
    quanto:
      "No nível 3 de Pelos. Pacote de virilha completa: R$ 1.200 a R$ 2.200 (média nacional de 2026; o da sua cidade pode ser outro). Em geral de 6 a 10 sessões, uma a cada 4 a 8 semanas.",
    passos: [
      "Junte o valor na Reserva das Finanças, fora da verba do mês.",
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
      "Tirar da verba do mês: o laser sai da Reserva.",
    ],
    adaptar: {
      maisFacil: "Só a axila primeiro: é a área menor e mais barata.",
      maisDificil: "Pelo claro ou branco que sobra: eletrólise.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-aparador": {
    titulo: "Aparador: qual comprar e quando",
    praQueServe:
      "Um aparador à prova d'água que corta rente sem raspar a pele, pra virilha, axila e parte íntima. É compra única: dura anos, e só a lâmina troca.",
    quanto: `Um. Sozinho, custa mais que a verba de ${VERBA} do mês. A Compras mostra ele desde a primeira semana e avisa que passa da verba: é esperado. Deixe sem marcar e compre no 2º mês, depois da primeira compra de pele e cabelo, sem peça de estilo nesse mês. Se já tiver a Reserva das Finanças, tire dela o que passar.`,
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
      maisFacil: "Sem o valor de uma vez no 2º mês: guarde também a folga dele e compre no 3º.",
      maisDificil: "A lâmina de reposição só quando a da caixa começar a puxar, por volta de 4 meses.",
    },
  },
};

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de vitrine conferido em 2026-12-18 (Magazine Luiza, Mercado Livre, Drogarias Pacheco/São Paulo, Fast Shop):
// Intimate QP1924 ~R$ 290; QP2824 R$ 210–275; lâmina QP210 original R$ 90–140 avulsa, ~R$ 125 o kit com 2 (só no texto
// da instrução do aparador). O aparador passa da verba do mês sozinho (pre-flight G39): o plano de compra está na
// instrução e no relatório da task.

export const PRODUTOS_PELOS: Produto[] = [
  { id: "aparador", nome: "Aparador", lugar: "online", precoRef: 290, unidade: "unidade", atributo: "pelos", instrucao: "p-aparador" },
];

export const PELOS = {
  itens: ITENS_PELOS,
  instrucoes: INSTRUCOES_PELOS,
  produtos: PRODUTOS_PELOS,
} satisfies Fatia;
