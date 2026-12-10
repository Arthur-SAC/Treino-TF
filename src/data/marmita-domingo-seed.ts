// Roteiro do domingo — módulo puro, sem db e sem Date.
//
// O app já tinha um item "Marmita da semana" no domingo com um subtítulo vago
// ("Frango + ovos + feijão + macaxeira + legumes"). Item vago em dia de folga
// perde para o sofá: não diz por onde começar, e começar é a parte cara.
//
// A ordem aqui não é sugestão, é o que faz 1h30 render: o que demora mais e
// cozinha sozinho vai ao fogo primeiro, o que precisa dela fica para as janelas
// em que as panelas estão trabalhando. `maoNaMassaMin` é o tempo dela de pé;
// `sozinhoMin` é o tempo de panela, que não custa domingo.

export interface EtapaMarmita {
  id: string;
  /** 0 é a véspera. Os testes cobram sequência sem buraco. */
  ordem: number;
  titulo: string;
  /** Minutos com ela de pé na cozinha. A soma é o que respeita MARMITA_TETO_MIN. */
  maoNaMassaMin: number;
  /** Minutos cozinhando sem ela olhar — é o que faz o roteiro caber. */
  sozinhoMin: number;
  comoFazer: string;
  rende: string;
}

/** Decisão dela (2026-08-11): ~1h30 de domingo. Teto do tempo DELA, não da panela. */
export const MARMITA_TETO_MIN = 90;

// Reescrito em 2026-12-10 junto com o cardápio em porções: as quantidades são
// as da semana que o Hoje mostra (4 almoços de frango grelhado, 3 de carne moída
// de acém com frango, frango desfiado no café de dia útil, nos 7 lanches, em 4
// jantares de marmita, nos 2 de sardinha e no caldo de domingo). Sem soja
// texturizada: saiu do cardápio por decisão dela, e o frango faz o papel dela.
// A sardinha de lata não vai ao fogo no domingo.
export const ROTEIRO_DOMINGO: readonly EtapaMarmita[] = [
  {
    id: "vespera-feijao",
    ordem: 0,
    titulo: "Sábado à noite · feijão de corda de molho",
    maoNaMassaMin: 3,
    sozinhoMin: 480,
    comoFazer:
      "Cobre 350 g de feijão de corda com água numa vasilha grande e deixa na pia até de manhã. São 3 minutos que economizam meia hora de domingo — feijão sem molho cozinha o dobro do tempo.",
    rende: "Feijão de corda pronto pra ir à pressão logo cedo — 7 conchas na semana.",
  },
  {
    id: "pressao-feijao",
    ordem: 1,
    titulo: "Feijão de corda na pressão",
    maoNaMassaMin: 5,
    sozinhoMin: 25,
    comoFazer:
      "Escorre o feijão, joga na pressão com alho, cebola, louro e água dois dedos acima. Fecha e liga em fogo alto. Quando pegar pressão, baixa e conta 15-18 minutos. Sal só no fim. Esta é a primeira panela porque é a que mais demora sozinha.",
    rende: "Potes de 100 g pros 7 almoços.",
  },
  {
    id: "frango-lote",
    ordem: 2,
    titulo: "Frango desfiado na segunda panela",
    maoNaMassaMin: 6,
    sozinhoMin: 25,
    comoFazer:
      "Enquanto o feijão trabalha: 2,2 kg de peito de frango em água com sal, alho e louro. Pressão por 20 minutos, ou fervendo por 30. Não precisa olhar. É PEITO: coxa tem bem mais gordura na mesma porção e muda a conta do dia.",
    rende:
      "2,2 kg cru — desfiado, vira o frango do café de dia útil (5 × 35 g), dos 7 lanches (70 g cada), dos 4 jantares de marmita (140 g), dos 3 almoços de acém (53 g), dos 2 jantares de sardinha (53 g) e do caldo de domingo (140 g).",
  },
  {
    id: "arroz-lote",
    ordem: 3,
    titulo: "Arroz do lote",
    maoNaMassaMin: 6,
    sozinhoMin: 18,
    comoFazer:
      "Quando o feijão sair da pressão, entra o arroz: alho refogado no óleo, 660 g de arroz, água na proporção 2:1, tampado em fogo baixo por 18 minutos. Não mexe.",
    rende: "Potes de 180 g pros 4 almoços de frango e pros 4 jantares de marmita.",
  },
  {
    id: "macaxeira-beterraba",
    ordem: 4,
    titulo: "Macaxeira e beterraba",
    maoNaMassaMin: 12,
    sozinhoMin: 25,
    comoFazer:
      "Descasca 700 g de macaxeira e corta em pedaços grandes — é a etapa mais braçal do dia, e é por isso que ela vem depois, quando as outras panelas já estão trabalhando sozinhas. Cozinha em água com sal por 20-25 minutos e tira o fio do meio. Na panela do lado, 700 g de beterraba INTEIRA e com casca, 15 minutos na pressão. Descascar antes é o erro: com casca ela não sangra a cor na água, e depois de morna a casca sai só esfregando com a mão. Guarda em pote separado — beterraba tinge o resto da marmita.",
    rende:
      "Macaxeira de 138 g pros 3 almoços de acém, 110 g pro café de quinta e 165 g pro caldo de domingo; beterraba de 100 g pros 3 almoços de acém e os 4 jantares de marmita.",
  },
  {
    id: "carne-lote",
    ordem: 5,
    titulo: "Carne moída de acém",
    // 9, não os 12 de antes: sem soja pra hidratar e espremer.
    maoNaMassaMin: 9,
    sozinhoMin: 0,
    comoFazer:
      "Refoga 1 cebola pequena e 3 dentes de alho, junta 340 g de carne moída de acém, sal, pimenta e 3 colheres de sopa de molho de tomate. Fogo alto até a água da carne secar. Pede pro açougue moer o acém na hora.",
    rende: "3 potes de 85 g de carne — os almoços de segunda, quarta e sexta (o frango desfiado entra junto na hora de esquentar).",
  },
  {
    id: "frango-grelhado",
    ordem: 6,
    titulo: "Frango grelhado do almoço",
    maoNaMassaMin: 15,
    sozinhoMin: 0,
    comoFazer:
      "670 g de peito em filés, temperados com sal, alho e limão por 10 minutos. Frigideira em fogo alto com fio de óleo, 4-5 minutos de cada lado, em duas levas pra não cozinhar no vapor. Óleo, não azeite: no fogo alto o azeite queima e custa o triplo.",
    rende: "4 porções de 123 g grelhado — os almoços de terça, quinta, sábado e domingo.",
  },
  {
    id: "macarrao-lote",
    ordem: 7,
    titulo: "Macarrão do jantar de sardinha",
    maoNaMassaMin: 3,
    sozinhoMin: 12,
    comoFazer:
      "Na panela que o arroz liberou: 210 g de macarrão em água fervendo com sal, até ficar al dente (o tempo do pacote menos 1 minuto — ele termina de cozinhar quando esquenta). Escorre e mistura um fio de óleo pra não grudar no pote.",
    rende: "2 potes de 236 g — os jantares de terça e quinta, com a sardinha de lata.",
  },
  {
    id: "desfiar-porcionar",
    ordem: 8,
    titulo: "Desfiar, esfriar e porcionar",
    maoNaMassaMin: 20,
    sozinhoMin: 0,
    comoFazer:
      "Desfia o frango cozido com dois garfos e separa 140 g pro caldo da noite. No resto, refoga rápido cebola, alho e tomate. Deixa tudo esfriar destampado antes de fechar os potes — pote fechado quente vira água no fundo e estraga em dois dias. Geladeira: o que vai até quarta. Congelador: o resto. Toda noite, passa o pote do dia seguinte pra geladeira.",
    rende: "As marmitas da semana montadas — dia útil vira esquentar, não cozinhar.",
  },
];
