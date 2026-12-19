import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina, Produto } from "@/catalogo/tipos";
import { VERBA_CUIDADO_MES } from "../objetivo/metas";

// Fatia de cores e estilo (E6, Task 10): os 3 testes de cor, a paleta, os degraus, o tamanho pela medida do quadril, a
// peça da semana no sábado e as peças que entram na compra só com a paleta confirmada (N2 de Estilo).
//
// - Fonte: objetivo-2026-12 §4 (Estilo: degraus, cozy, artista e geek, lingerie pra ela) e §6 (3 testes e paleta);
//   pesquisa-cabelo-pele-cores §3 (contraste alto; outono escuro × inverno escuro; paleta de interseção); estilo em
//   degraus de 2026-11 (vermelho sim, rosa nunca, tamanho pela medida do quadril, discreto na rua); busca de 2026-12-18
//   (tecido que respira no calor: algodão, linho, viscose; poliéster segura suor; kit de algodão cintura alta).
// - Toda peça espera o N2 (paleta confirmada): comprar cor antes do teste é o erro mais caro, e os primeiros meses da
//   verba já vão pra pele, cabelo e aparador. Pular o mês não cobra nada.
// - Rótulo visível neutro: a roupa de baixo é "Roupa de casa"; o nome real fica só no texto da instrução.
// - Rosa, lavanda e pastel só aparecem como o que evitar (errosComuns). Vermelho é a cor de destaque.

export const ITENS_ESTILO: ItemRotina[] = [
  {
    id: "estilo-semana", nome: "Peça da semana", resumo: "Olhar a lista e escolher 1 peça", periodo: "depois-trabalho", dias: [6],
    instrucao: "estilo-semana", atributo: "estilo",
  },
];

const VERBA = `R$ ${VERBA_CUIDADO_MES}`;

// Os 3 testes: mesmo preparo, mesma luz, duas selfies e a comparação.
const PREPARO = [
  "Prenda o cabelo, lave o rosto e fique sem maquiagem.",
  "Fique de frente pra janela, de dia, sem sol batendo direto no rosto.",
  "Apague a luz do cômodo.",
];
const COMPARAR = "Ponha as duas fotos lado a lado e anote qual deixou o rosto mais vivo.";
const LUZ_AMARELA = "Fazer na luz amarela de lâmpada: puxa tudo pro quente e engana o teste.";
const FILTRO = "Usar filtro ou o modo beleza da câmera.";
const TESTE_RENDER =
  "Mostre as fotos pra alguém de confiança sem dizer qual é qual: o olho de fora erra menos. Na dúvida, repita em outro dia, na mesma janela.";

const teste = (
  titulo: string, praQueServe: string, quanto: string, a: string, b: string, comoSaber: string, erro: string,
  maisFacil: string, maisDificil: string,
): Instrucao => ({
  titulo, praQueServe, quanto,
  passos: [...PREPARO, a, b, COMPARAR],
  praRenderMais: TESTE_RENDER,
  evidenciaFraca: true,
  comoSaberSeEstaCerto: comoSaber,
  errosComuns: [LUZ_AMARELA, FILTRO, erro],
  adaptar: { maisFacil, maisDificil },
});

export const INSTRUCOES_ESTILO: Record<Id, Instrucao> = {
  "estilo-semana": {
    titulo: "Peça da semana",
    praQueServe:
      "Um passo pequeno por semana pro guarda-roupa que você quer, sem passar da verba: no sábado você olha, escolhe e decide se compra neste mês.",
    quanto: "Todo sábado, uns 10 min. No máximo um conjunto por mês; pular não cobra nada.",
    passos: [
      "Se ainda faltam os testes de cor, faça os 3 neste sábado, na mesma janela (guias de Estilo).",
      "Com a paleta confirmada, abra os produtos de Estilo e escolha 1 peça.",
      "Abra a Compras e veja quanto está livre da verba do mês.",
      "Na última semana do mês, se a peça cabe no que está livre e você não comprou nada de estilo no mês, compre.",
      "Se não cabe, deixe pro mês que vem.",
    ],
    praRenderMais:
      "Brechó, bazar e promoção de loja de departamento esticam a verba. Leia o tecido na etiqueta antes de olhar a cor: no calor, é ele que decide se você vai usar.",
    comoSaberSeEstaCerto: "No fim do mês a verba fechou e você tem uma peça a mais que usa de verdade.",
    errosComuns: [
      "Comprar duas no mesmo mês porque estavam baratas.",
      "Comprar cor antes de confirmar a paleta.",
      "Escolher o tamanho pela letra, e não pela medida.",
    ],
    adaptar: {
      maisFacil: "Sábado cheio: só olhe a lista, sem decidir.",
      maisDificil: "Antes da próxima compra, monte um visual inteiro de um estilo com o que você já tem.",
    },
  },

  // ─── Guias: os 3 testes ───────────────────────────────────────────────────
  "teste-branco-creme": teste(
    "Teste 1: branco ou creme",
    "Descobrir se o fundo da sua pele é quente ou frio. É o que decide se a paleta ganha os tons quentes e se o branco vira creme perto do rosto.",
    "Uma vez, de dia, uns 10 min. Grátis: uma camiseta branca pura e uma creme, ou pano, toalha ou fronha nessas cores.",
    "Segure a peça branca embaixo do queixo e tire uma selfie sem filtro.",
    "Troque pela creme, no mesmo lugar, e tire outra selfie.",
    "O tom certo acende a pele: rosto mais uniforme, olheira e marcas mais leves. Se o creme acende, é quente; se o branco acende e o creme deixa a pele amarelada, é fria.",
    "Decidir pela peça que você acha mais bonita, e não pelo rosto.",
    "Sem camiseta creme: um pano de prato ou uma fronha cor de creme serve.",
    "Faça os 3 testes no mesmo dia e compare as 6 fotos juntas.",
  ),
  "teste-tijolo-vinho": teste(
    "Teste 2: tijolo ou vinho",
    "Conferir o teste 1 pela boca e pelo rosto: o laranja-tijolo favorece a pele quente; o vinho-cereja favorece a fria.",
    "Uma vez, de dia, uns 10 min. Batom, papel colorido ou tecido nas duas cores.",
    "Segure o tijolo perto da boca e do queixo, ou passe no lábio, e tire uma selfie sem filtro.",
    "Limpe, troque pelo vinho e tire outra selfie.",
    "O tom certo acende a pele e dá cor de saúde à boca. Se o tijolo favorece, é quente; se o vinho favorece e o tijolo apaga o rosto, é fria.",
    "Testar com um tom claro: o teste é entre dois tons fortes.",
    "Sem batom: papel colorido de papelaria ou uma peça de roupa nas duas cores, embaixo do queixo.",
    "Repita com um blush pêssego-terracota contra um vinho fechado, na bochecha.",
  ),
  "teste-aluminio-cobre": teste(
    "Teste 3: alumínio ou cobre",
    "O terceiro voto: metal prateado favorece a pele fria; cobre e dourado favorecem a quente. Desempata os dois primeiros e decide a cor de brinco, óculos e relógio.",
    "Uma vez, de dia, uns 10 min. Papel alumínio da cozinha e algo cobre ou dourado: papel de bombom ou bijuteria.",
    "Dobre o alumínio numa faixa, segure embaixo do queixo e tire uma selfie sem filtro.",
    "Troque pelo cobre ou dourado, no mesmo lugar, e tire outra selfie.",
    "O metal certo acende a pele. Se o cobre ou o dourado favorecem, é quente; se o alumínio favorece, é fria.",
    "Deixar o brilho do metal bater direto na câmera: incline um pouco a faixa.",
    "Sem nada cobre ou dourado: um tecido caramelo ou mostarda faz o mesmo papel.",
    "Com 2 dos 3 testes do mesmo lado, siga o guia da paleta e confirme o nível 2 de Estilo.",
  ),

  // ─── Guias: paleta, degraus e medidas ─────────────────────────────────────
  paleta: {
    titulo: "Sua paleta: as cores que valorizam",
    praQueServe:
      "Seu contraste é alto, de cabelo e olho escuros: cor escura e intensa perto do rosto valoriza, cor clara e apagada some com você. A paleta decide o que entra na compra.",
    quanto:
      "Vale pra tudo que fica perto do rosto: camiseta, camisa, casaco, faixa de cabelo e batom. Da cintura pra baixo dá pra variar mais.",
    passos: [
      "Funcionam em qualquer resultado dos testes: preto-café, no lugar do preto puro, e chocolate.",
      "Vinho e vermelho verdadeiro: o vermelho é a sua cor de destaque.",
      "Verde-floresta e verde-garrafa.",
      "Azul-petróleo, marinho e berinjela.",
      "Se 2 dos 3 testes derem quente, acrescente tijolo, ferrugem, terracota, mostarda escura e oliva.",
      "Se der quente, use creme no lugar do branco perto do rosto.",
      "Se der fria, fique nas cores do começo e acrescente branco puro, esmeralda e cinza-carvão.",
      "Com 2 dos 3 testes do mesmo lado, confirme o nível 2 de Estilo: as peças da lista passam a valer.",
    ],
    praRenderMais:
      "Uma peça vermelha por visual e o resto nas escuras: destaca sem chamar atenção demais na rua. Combinações que funcionam: petróleo com vinho, chocolate com verde-floresta, marinho com vermelho.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Com a cor certa, as pessoas comentam que você está com cara boa, e não que a roupa é bonita.",
    errosComuns: [
      "Evitar perto do rosto: rosa, de qualquer tom, nunca.",
      "Evitar lavanda e pastel: apagam o contraste do seu rosto.",
      "Evitar tons lavados e acinzentados, como bege-acinzentado e verde-água claro.",
      "Se der quente, evitar preto puro e branco puro colados no rosto: troque por preto-café e creme.",
    ],
    adaptar: {
      maisFacil: "Na dúvida, fique só nas 9 cores do começo: funcionam nos dois resultados.",
      maisDificil: "No brechó, abra o mural de Cores no celular e compare a peça com os pinos.",
    },
  },
  "estilo-degraus": {
    titulo: "Estilo em degraus",
    praQueServe:
      "Montar o guarda-roupa aos poucos, do que você mais usa ao que mais aparece, sem passar da verba e no ritmo que é seguro pra você: discreto na rua, mais livre em casa.",
    quanto: `A verba é de ${VERBA} por mês de cuidado e estilo, juntos. Pele e cabelo levam a maior parte, e o estilo fica com o que sobra: no máximo um conjunto por mês, e pular não cobra nada.`,
    passos: [
      "Degrau 1: os 3 testes de cor. São grátis e decidem a cor de tudo que vem depois.",
      "Degrau 2, em casa: roupa de baixo de algodão e um short de tecido mole, pela medida do quadril.",
      "Degrau 2, na rua: calça de cintura alta e camiseta reta na paleta. O caimento marca a cintura sem chamar atenção.",
      "Degrau 3: um visual completo de cada estilo, misturando o que você já tem.",
      "Cozy: malha macia e larga, short de moletom fino, chocolate e vinho.",
      "Artista: camisa aberta de linho ou viscose, calça pantalona, terracota e oliva se der quente.",
      "Geek: camiseta de jogo ou de RPG numa cor da paleta, com a calça de cintura alta.",
      "Vermelho entra como peça de destaque: uma por visual.",
    ],
    praRenderMais:
      "No calor, tecido que respira vale mais que a peça da moda: algodão, linho e viscose, com caimento solto. Poliéster segura suor e esquenta. Cor escura esquenta mais no sol direto, por isso o tecido leve. Corte reto no tamanho certo feminiza mais que peça cheia de detalhe.",
    comoSaberSeEstaCerto: "Você usa toda peça que comprou pelo menos uma vez por semana, e a verba fecha o mês.",
    errosComuns: [
      "Rosa nunca, nem como detalhe.",
      "Comprar pra quando emagrecer: compre pro corpo de agora.",
      "Poliéster e tecido grosso no calor: suor e espinha nas costas.",
      "Peça que chama atenção na rua antes de você querer.",
    ],
    adaptar: {
      maisFacil: "Mês apertado: pule o estilo. Nada se perde, a lista continua lá.",
      maisDificil: "Com folga na verba, troque um conjunto barato por uma peça melhor, e não por duas.",
    },
  },
  "estilo-medidas": {
    titulo: "Tamanho certo: pela medida, não pela letra",
    praQueServe:
      "Peça apertada na coxa achata o glúteo e marca a barriga; peça folgada perde o caimento. A letra muda de loja pra loja; a medida do quadril não.",
    quanto: "Antes de toda compra de roupa de baixo, short e calça. A medida mais nova está no Progresso.",
    passos: [
      "Abra o Progresso e anote a medida do quadril mais recente.",
      "No site ou na loja, abra a tabela de medidas da marca.",
      "Procure a linha que contém a sua medida do quadril e ignore o nome do tamanho.",
      "Roupa de baixo e short vão pela medida do quadril: hoje costuma dar XG; confira na tabela a cada compra.",
      "Calça também vai pelo quadril; se a cintura sobrar, um cinto ou a costureira resolvem.",
      "Camiseta e camisa vão pelo ombro: a costura na ponta do ombro, sem cair no braço.",
      "Entre dois tamanhos, leve o maior em tecido sem elástico e o menor em malha.",
    ],
    praRenderMais:
      "O tamanho muda na Fundação: a cintura desce e o quadril fica. Compre poucas peças por vez e confira a tabela de novo a cada medição.",
    comoSaberSeEstaCerto: "A peça não marca a coxa, não enrola na cintura e você não precisa puxar ela pra baixo ao andar.",
    errosComuns: [
      "Comprar pela letra de antes: a peça G que ficou ruim era o tamanho, não o seu corpo.",
      "Comprar pela cintura: aperta a coxa e achata o glúteo.",
      "Usar a tabela de uma marca pra comprar de outra.",
    ],
    adaptar: {
      maisFacil: "Sem tabela no site: meça deitada uma peça sua que veste bem e compare com as medidas do anúncio.",
      maisDificil: "Se a última medição tiver mais de 4 semanas, meça o quadril de novo antes de comprar.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-roupa-casa": {
    titulo: "Roupa de casa: o que pedir",
    praQueServe:
      "Calcinha de algodão de cintura alta: confortável, discreta, sem marcar por baixo da roupa. É o primeiro passo do degrau de casa.",
    quanto: "Um kit de 5 por perto de R$ 60. Algodão dura uns 12 meses de uso; aí repõe.",
    passos: [
      "Procure 'calcinha algodão cintura alta kit' em loja online ou de departamento.",
      "Escolha pela medida do quadril, não pela letra: hoje costuma dar XG; confira na tabela a cada compra.",
      "Prefira cós largo e lateral larga: não corta a coxa nem marca a barriga.",
      "Cores: preto, vinho, chocolate ou verde-garrafa.",
      "Lave à mão e seque no seu quarto, na sombra.",
    ],
    praRenderMais: "Algodão no corpo e no forro: no calor, é o que segura suor e assadura. O kit sai bem mais barato por peça que a avulsa.",
    comoSaberSeEstaCerto: "Não aperta a coxa, não enrola na cintura e não marca na calça.",
    errosComuns: [
      "Comprar pela letra: a G que ficou ruim era o tamanho, não o corpo.",
      "Renda e poliéster no dia a dia do calor: assam.",
    ],
    adaptar: {
      maisFacil: "Compre 2 ou 3 avulsas pra testar a tabela da marca antes do kit.",
      maisDificil: "A peça que achata a frente fica pro degrau 3, junto com a roupa justa.",
    },
  },
  "p-short-casa": {
    titulo: "Short de casa: o que pedir",
    praQueServe: "Short de tecido mole, que cai no corpo em vez de ficar duro: é a peça que você mais vai usar em casa.",
    quanto: "Um, por perto de R$ 45. Brechó e bazar costumam sair pela metade.",
    passos: [
      "Procure short de viscose ou de malha de algodão, com elástico largo na cintura.",
      "Escolha pela medida do quadril na tabela.",
      "Comprimento no meio da coxa: mostra a perna e não sobe ao sentar.",
      "Cor: vinho, chocolate ou verde-floresta; se a paleta der quente, terracota.",
    ],
    praRenderMais: "Viscose é fresca e cai bem, mas encolhe: lave na água fria e seque na sombra.",
    comoSaberSeEstaCerto: "Não marca a coxa e não sobe ao andar.",
    errosComuns: ["Moletom grosso no calor.", "Short de praia de poliéster: esquenta e segura suor."],
    adaptar: {
      maisFacil: "Um short de algodão que você já tem faz o papel até a compra.",
      maisDificil: "Com uma camiseta da paleta, vira o visual cozy de casa.",
    },
  },
  "p-calca": {
    titulo: "Calça de cintura alta: o que pedir",
    praQueServe:
      "A cintura alta marca onde você é mais fina e o caimento solto valoriza o quadril, sem chamar atenção na rua.",
    quanto: "Uma, por perto de R$ 90. Brechó, bazar e promoção derrubam o preço.",
    passos: [
      "Procure calça reta ou pantalona de viscose, linho ou algodão leve, de cintura alta.",
      "Escolha pela medida do quadril na tabela.",
      "Confira no provador: o cós fica acima do umbigo e da barriga, sem apertar.",
      "Cor: preto-café, marinho, chocolate ou verde-floresta.",
    ],
    praRenderMais: "Barra até o chão alonga a perna; camiseta pra dentro do cós marca a cintura.",
    comoSaberSeEstaCerto: "Sentada, o cós não aperta a barriga; em pé, a calça cai reta do quadril.",
    errosComuns: ["Jeans grosso e justo no calor.", "Cintura baixa: corta a barriga no pior lugar."],
    adaptar: {
      maisFacil: "Linho misturado com viscose amassa menos e custa menos que o linho puro.",
      maisDificil: "Pantalona com camisa aberta de linho é o visual artista.",
    },
  },
  "p-peca-roupa": {
    titulo: "Peça de roupa: camiseta na paleta",
    praQueServe: "Camiseta de corte reto numa cor da paleta: perto do rosto é onde a cor mais trabalha por você.",
    quanto: "Uma por vez, por perto de R$ 45.",
    passos: [
      "Procure camiseta de algodão ou malha leve, corte reto, gola redonda ou V.",
      "Escolha uma cor da paleta: vinho, vermelho, azul-petróleo, verde-garrafa ou berinjela.",
      "Tamanho pelo ombro: a costura fica na ponta do ombro, sem cair no braço.",
      "Nada grande demais: sobra de tecido apaga a cintura.",
    ],
    praRenderMais:
      "Corte reto no tamanho certo feminiza mais que peça cheia de detalhe, e passa despercebido. Camiseta de jogo ou de RPG numa cor da paleta conta como geek.",
    comoSaberSeEstaCerto: "Na selfie na luz da janela, a cor acende o rosto como nos testes.",
    errosComuns: ["Cor fora da paleta porque estava barata.", "Poliéster no calor: segura suor."],
    adaptar: {
      maisFacil: "Uma camiseta lisa que você já tem, numa cor da paleta, serve de base.",
      maisDificil: "Com uma camisa de linho aberta por cima, vira o visual artista.",
    },
  },
};

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de referência de 2026-12-18 (kit de 5 de algodão cintura alta ~R$ 58–69 em vitrine; peças em promoção de loja
// de departamento e brechó, estimativa). Toda peça espera o N2 de Estilo (paleta confirmada); a roupa de baixo repõe
// em ~12 meses, as outras são compra única.

const peca = (id: string, nome: string, precoRef: number, unidade: string, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "online", precoRef, unidade, atributo: "estilo", nivelMin: 2, instrucao: `p-${id}`, ...extra,
});

export const PRODUTOS_ESTILO: Produto[] = [
  peca("roupa-casa", "Roupa de casa", 60, "kit 5", { duraDias: 365 }),
  peca("short-casa", "Short de casa", 45, "unidade"),
  peca("calca", "Calça", 90, "unidade"),
  peca("peca-roupa", "Peça de roupa", 45, "unidade"),
];

export const ESTILO = {
  itens: ITENS_ESTILO,
  instrucoes: INSTRUCOES_ESTILO,
  produtos: PRODUTOS_ESTILO,
} satisfies Fatia;
