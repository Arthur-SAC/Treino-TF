import type { Fatia } from "@/catalogo/juntar";
import type { Cardapio, Id, Instrucao, ItemRotina, Periodo, Produto, Receita, Refeicao } from "@/catalogo/tipos";
import { AGUA_ML_DIA, AGUA_ML_TREINO_A_MAIS, CREATINA_G, VITAMINA_D_LIMITE_UI_DIA, VITAMINA_D_UI_SEMANA } from "../objetivo/metas";
import { num } from "./ajuda";
import { TROCAS_COMIDA } from "./trocas";

// Fatia da comida (E6, Task 6): os itens de refeição e de água, as instruções deles, os produtos de mercado, as
// receitas e o cardápio de todas as fases. Substitui o cardápio provisório da E5.
//
// Como as contas são feitas:
// - kcal e proteína por 100 g pela TACO (4ª ed., NEPA/UNICAMP); o que a TACO não tem vem do rótulo (whey, tortilha) ou
//   da tabela do IBGE (leite), e o teste do perfil (tests/perfil/lista.test.ts) confere cada receita contra a tabela;
// - `gramas` da receita = panela inteira, crua; a tela mostra o peso pronto pelo `Produto.pronto`, que é a razão das kcal
//   da TACO (cru ÷ pronto). O que a TACO não tem pronto (macarrão) vai pela referência de rótulo;
// - teto de 2.200 kcal na Fundação (decisão dela, 2026-12-18) e proteína entre 150 e 165 g todo dia: o acerto foi em
//   arroz, flocão e gordura, nunca na proteína nem no volume do prato (cenoura e tomate seguram o volume);
// - sexta: noite livre, sem jantar; a proteína fecha no lanche depois do treino;
// - prato a dois (rodízio B e sobremesa): a receita rende 2, ela come 1 e a outra porção entra só na compra
//   (`porcoesCasal`), nunca nas kcal dela.

// ─── Itens ──────────────────────────────────────────────────────────────────

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];
const SEG_A_QUI = [1, 2, 3, 4];
const FIM_DE_SEMANA = [0, 6];

type Momento = Refeicao["momento"];
const item = (
  id: string, nome: string, resumo: string, periodo: Periodo, dias: number[], momento?: Momento, variante?: "A" | "B",
): ItemRotina => ({
  id, nome, resumo, periodo, dias, instrucao: id, atributo: "comida",
  ...(momento ? { alvo: { tipo: "refeicao" as const, momento } } : {}),
  ...(variante ? { variante } : {}),
});

const milhar = (n: number) => n.toLocaleString("pt-BR");
const vitaminaD = `${milhar(VITAMINA_D_UI_SEMANA)} UI`;
const vitaminaDPorDia = milhar(Math.round(VITAMINA_D_UI_SEMANA / 7 / 10) * 10);
const litros = (ml: number) => `${num(ml / 1000)} ${ml === 1000 ? "litro" : "litros"}`;
const aMais = `${num(AGUA_ML_TREINO_A_MAIS)} ml`;

export const ITENS_COMIDA: ItemRotina[] = [
  item("cafe", "Café da manhã", "cuscuz e ovos; no fim de semana, caprichado", "antes-trabalho", TODO, "cafe"),
  item("creatina", "Creatina", `${num(CREATINA_G)} g com o café`, "antes-trabalho", TODO),
  item("marmita", "Marmita pesada", "cada parte na balança, bolsa gelada", "antes-trabalho", UTIL, "almoco"),
  item("agua-do-dia", "Água", `${litros(AGUA_ML_DIA)} no dia, aos goles`, "no-trabalho", TODO),
  item("almoco", "Almoço", "por volta de 12h", "no-trabalho", TODO, "almoco"),
  // OBJETIVO §9: núcleo (todas as fases, nunca tranca). Domingo, com o almoço: a refeição com gordura ajuda a absorver.
  item("vitamina-d", "Vitamina D", "1 cápsula com o almoço", "no-trabalho", [0]),
  // Decisão dela, 2026-12-21: no carro, cuscuz + banana (vergonha de comer no fim do expediente). Abre o "depois do
  // trabalho", logo antes da voz no carro parado (fases.ts).
  item("lanche-pre", "Lanche antes do treino", "no carro, cuscuz e banana", "depois-trabalho", UTIL, "lanche"),
  item("lanche", "Lanche planejado", "a proteína da tarde", "depois-trabalho", [0, ...UTIL], "lanche"),
  item("jantar", "Jantar", "o prato pesado da noite", "depois-trabalho", SEG_A_QUI, "jantar"),
  item("lanche-mesa", "Lanche da mesa", "wrap frio, fruta e amendoim", "depois-trabalho", [6], "lanche", "A"),
  item("amendoim", "Amendoim porcionado", "já pesado, dentro do lanche da mesa", "depois-trabalho", [6], undefined, "A"),
  item("jantar-fds", "Jantar", "o prato da noite", "depois-trabalho", FIM_DE_SEMANA, "jantar", "A"),
  item("cozinhar", "Cozinhar a dois", "prato do rodízio", "depois-trabalho", FIM_DE_SEMANA, "jantar", "B"),
  item("sobremesa", "Sobremesa", "porção da vez, já servida", "depois-trabalho", [6], "sobremesa", "B"),
];

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de referência de mercado local, dezembro de 2026, estimado (conferir na prateleira). Comida nunca conta na
// verba de cuidado; o whey é comida.
// `pronto` = peso pronto ÷ cru, pela razão das kcal da TACO (cru ÷ pronto): frango 119/159 grelhado; acém moído
// 137/212 cozido; arroz 358/128; feijão 329/76 (com caldo); flocão 351/113 (cuscuz); mandioca 151/125; cenoura 34/30;
// amendoim 544/606 (torrado). Feijão: escorrido, ~2,5× o cru (o caldo vai por cima, à vontade). Macarrão: a TACO não tem o cozido; 2,5 é a referência de rótulo.

const comida = (id: string, nome: string, precoRef: number, unidade: string, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "mercado", precoRef, unidade, atributo: "comida", ...extra,
});
const pronto = (fator: number, estado: string) => ({ pronto: { fator, estado } });

export const PRODUTOS_COMIDA: Produto[] = [
  comida("frango", "Peito de frango", 20, "kg", pronto(0.75, "grelhado")),
  comida("acem", "Acém moído", 34, "kg", pronto(0.65, "cozido")),
  comida("sardinha", "Sardinha em lata", 6.5, "lata 125 g", { embalagemG: 125 }),
  comida("ovos", "Ovos", 22, "bandeja 30 un", { embalagemG: 1500 }),
  comida("arroz", "Arroz", 6, "kg", pronto(2.8, "cozido")),
  comida("feijao", "Feijão carioca", 8, "kg", pronto(2.5, "cozido, escorrido")),
  comida("flocao", "Flocão de milho", 3.5, "pacote 500 g", { embalagemG: 500, ...pronto(3.1, "cuscuz pronto") }),
  comida("cenoura", "Cenoura", 6, "kg", pronto(1.1, "cozida")),
  comida("tomate", "Tomate", 7, "kg"),
  comida("banana", "Banana-prata", 6, "kg"),
  comida("laranja", "Laranja-pera", 5, "kg"),
  // 460 g na garrafa; uns 25 g por semana: dura mais de 4 meses, repõe a cada 3.
  comida("azeite", "Azeite", 32, "garrafa 500 ml", { embalagemG: 460, duraDias: 90 }),
  // Whey concentrado (rótulo, ~70% de proteína). Pote de 900 g, 35 g por dose, 6 doses por semana: dura 4 semanas.
  // Preço de vitrine em 2026-12-22: R$ 150–160 o pote de 900 g (Max Titanium 100% Whey, Dark Lab Whey 100%).
  comida("whey", "Whey concentrado", 155, "pote 900 g", { lugar: "online", embalagemG: 900, duraDias: 28 }),
  // Pacote de 500 g; uns 140 g por semana (vitamina e panqueca de domingo), mais a sobremesa da vez: um pacote a cada 3 semanas.
  comida("aveia-flocos", "Aveia em flocos", 10, "pacote 500 g", { embalagemG: 500, duraDias: 21 }),
  comida("tortilha-trigo", "Tortilha de trigo", 9, "pacote 240 g", { embalagemG: 240 }),
  comida("mussarela", "Mussarela", 42, "kg"),
  // Pacote de 500 g; uma porção a cada 2 semanas: dura meses.
  comida("amendoim", "Amendoim cru", 12, "pacote 500 g", { embalagemG: 500, duraDias: 180, ...pronto(0.9, "torrado") }),
  comida("pao-frances", "Pão francês", 15, "kg"),
  comida("mandioca", "Mandioca", 5, "kg", pronto(1.2, "cozida")),
  comida("macarrao", "Macarrão", 5, "pacote 500 g", { embalagemG: 500, ...pronto(2.5, "cozido") }),
  comida("creme-leite", "Creme de leite", 3.5, "caixa 200 g", { embalagemG: 200 }),
  comida("farinha-rosca", "Farinha de rosca", 5, "pacote 500 g", { embalagemG: 500, duraDias: 180 }),
  comida("leite-condensado", "Leite condensado", 7, "lata 395 g", { embalagemG: 395 }),
  comida("leite", "Leite integral", 5.5, "caixa 1 L", { embalagemG: 1000 }),
  comida("acucar", "Açúcar", 5, "pacote 1 kg", { embalagemG: 1000, duraDias: 180 }),
  comida("chocolate", "Chocolate meio amargo", 8, "barra 80 g", { embalagemG: 80 }),
  comida("maca", "Maçã", 10, "kg"),
  // Só nas sobremesas do rodízio: um pote dura meses.
  // Creatina monoidratada pura, pote de 300 g: 3 g por dia = 100 dias.
  comida("creatina", "Creatina monoidratada", 70, "pote 300 g", { lugar: "online", embalagemG: 300, duraDias: 100 }),
  // Vitamina D3 em cápsula, caixa com 8: 1 por semana = 8 semanas (56 dias). A de 30 cápsulas de 10.000 UI custa
  // R$ 80–128 em vitrine (2026-12-22); a de 8 (Biolab), R$ 26. Suplemento é comida, como a creatina: fora da verba de
  // cuidado. Contada em cápsulas (`dose`), nunca em gramas.
  comida("vitamina-d", `Vitamina D3 ${vitaminaD}`, 26, "caixa 8 cápsulas", {
    lugar: "farmacia", duraDias: 56, dose: { singular: "cápsula", plural: "cápsulas" },
  }),
  comida("mel", "Mel", 16, "pote 300 g", { embalagemG: 300, duraDias: 120 }),
];

// ─── Instruções ─────────────────────────────────────────────────────────────
// Sem grama aqui: as gramas moram só nas receitas e aparecem no bloco do item aberto (no prato e na panela).

const PESAR = "Ponha o pote vazio na balança e zere antes de cada alimento.";
// A regra do calor pra comida pronta (vale pra marmita, cuscuz e frango): uns 3 dias na geladeira. O lote do domingo vai
// até quarta; o resto da semana sai de um segundo preparo na quarta à noite ou de porção congelada.
const TRES_DIAS = "no calor, comida pronta aguenta uns 3 dias na geladeira";
// O frango de sexta e de sábado (wrap da sexta, café do sábado B, lanche da mesa do sábado A) sai do lote do domingo,
// congelado em porção no mesmo dia; descongela na geladeira na véspera.
const CONGELAR_FRANGO =
  "No domingo, com o frango do lote pronto, separe as porções do wrap de sexta e do sábado em potes, pese e congele no mesmo dia.";
const FRANGO_CONGELADO = "o frango da porção congelada no domingo (passada pra geladeira na véspera)";
const BOLSA = "Feche a marmita e ponha direto na bolsa térmica com o gelo reutilizável congelado.";

// Calibrar o peso pronto (revisão da E6): os fatores de `Produto.pronto` são de tabela e podem não bater com a panela
// dela. Na primeira vez que cozinha o lote, ela pesa o cru e o pronto; o texto sai do fator de cada produto. Os passos
// ficam no fim da instrução (não são lidos todo dia como o primeiro). O feijão é escorrido: o fator dele é do grão sem
// o caldo, então a panela inteira daria falso alarme.
const PESAR_CRU_E_PRONTO =
  "Na primeira vez: pese o cru antes de cozinhar e a panela pronta depois (descontando o peso da panela). Anote os dois números.";
const fatorPronto = (id: string) => {
  const p = PRODUTOS_COMIDA.find((x) => x.id === id)?.pronto;
  if (!p) throw new Error(`calibrar: "${id}" sem peso pronto`);
  return num(p.fator);
};
const calibrar = (alimentos: [id: string, nome: string][]) =>
  `O pronto deve pesar perto do cru vezes este número: ${alimentos.map(([id, nome]) => `${nome} ${fatorPronto(id)}`).join("; ")}. Se der bem diferente, o peso do prato precisa de ajuste.`;
const CALIBRAR_FEIJAO =
  `Feijão: escorra a panela toda numa peneira sobre outra panela, pese só o grão escorrido e devolva o caldo. O grão deve pesar perto do cru vezes ${fatorPronto("feijao")}.`;

export const INSTRUCOES_COMIDA: Record<Id, Instrucao> = {
  cafe: {
    praQueServe:
      "Dar proteína logo cedo e chegar ao almoço sem fome forte. O café carrega um quarto da proteína do dia, e a proteína espalhada no dia é o que segura o músculo enquanto a barriga sai.",
    quanto: "Uma refeição, sentada, antes de sair. O peso de cada parte está no prato de hoje, aqui embaixo.",
    passos: [
      "Molhe o flocão com água e uma pitada de sal e deixe hidratar enquanto a cuscuzeira esquenta.",
      "Cozinhe o cuscuz na cuscuzeira até soltar.",
      "Mexa os ovos numa frigideira antiaderente, sem óleo.",
      "Pese o cuscuz pronto e os ovos no peso do prato de hoje.",
      "Coma a fruta junto ou leve na bolsa pro meio da manhã.",
      "No sábado e no domingo, o café é o caprichado do dia: a receita está no prato de hoje, aqui embaixo, com calma e sentada.",
      PESAR_CRU_E_PRONTO,
      calibrar([["flocao", "cuscuz"]]),
    ],
    praRenderMais:
      `Cozinhe o cuscuz no domingo pra segunda, terça e quarta, e de novo na quarta à noite pra quinta e sexta (ou congele porções): ${TRES_DIAS}. De manhã é só esquentar e mexer os ovos.`,
    comoSaberSeEstaCerto: "Você chega ao almoço com fome normal, não com a fome que faz beliscar no caminho.",
    errosComuns: ["Pular o café e compensar à noite.", "Só café preto até o almoço.", "Ovo frito no óleo: soma gordura que o dia não tem."],
    adaptar: {
      maisFacil: "Ovos cozidos na véspera, cuscuz pronto da geladeira e a fruta inteira na bolsa.",
      maisDificil: "Acrescente tomate picado nos ovos: volume no prato sem mexer na conta.",
    },
  },
  marmita: {
    praQueServe:
      "Ter o almoço certo no horário, sem depender de comprar na rua. No calor, comida pronta fora da geladeira estraga rápido: a marmita só serve se for gelada até a hora de comer.",
    quanto: "Uma marmita por dia útil, cada parte pesada pronta, no peso do prato de hoje.",
    passos: [
      PESAR,
      "Pese a carne pronta no peso de hoje.",
      "Pese o arroz e a cenoura prontos, um de cada vez.",
      "Pese o feijão escorrido na escumadeira; o caldo vai por cima, à vontade.",
      BOLSA,
      "No trabalho, passe a marmita pra geladeira assim que chegar, se tiver uma.",
      CONGELAR_FRANGO,
      PESAR_CRU_E_PRONTO,
      calibrar([["arroz", "arroz"], ["frango", "frango"], ["acem", "acém"]]),
      CALIBRAR_FEIJAO,
    ],
    praRenderMais:
      `Cozinhe o grosso no domingo, monte as marmitas de segunda a quarta e congele as de quinta e sexta: ${TRES_DIAS}. Na noite anterior, passe a do dia seguinte do congelador pra geladeira.`,
    comoSaberSeEstaCerto: "A marmita fecha no peso, chega fria na hora do almoço e te segura até o lanche.",
    errosComuns: [
      "Pesar a olho: a diferença some na conta do dia.",
      "Marmita na bolsa sem gelo no calor: a comida passa da hora de ser segura antes do almoço.",
      "Pesar cru o que o cardápio mostra pronto.",
    ],
    adaptar: {
      maisFacil: "Pese só a carne e use uma concha medida pro resto.",
      maisDificil: "Monte também o lanche antes do treino na mesma bolsa.",
    },
  },
  "agua-do-dia": {
    praQueServe:
      "Repor o que o calor tira. Com sol forte e treino, perder água sem perceber derruba a força e a disposição antes de a sede aparecer.",
    quanto: `${litros(AGUA_ML_DIA)} no dia, aos goles. No dia de treino, mais ${aMais} na academia.`,
    passos: [
      "Encha a garrafa grande de manhã e deixe na mesa, à vista.",
      "Beba alguns goles a cada lembrete, sem esperar a sede.",
      "Encha de novo no almoço e no meio da tarde.",
      "No dia de treino, leve uma garrafa a mais pra academia.",
      "À noite, beba o que faltar até umas duas horas antes de deitar.",
    ],
    praRenderMais:
      "Garrafa marcada com a hora em que cada parte deveria acabar. Água gelada desce mais fácil no calor; uma rodela de limão também vale.",
    comoSaberSeEstaCerto: "Urina clara, cor de palha, ao longo do dia. Escura no meio da tarde é sinal de que ficou pra trás.",
    errosComuns: [
      "Deixar tudo pra noite e acordar pra ir ao banheiro.",
      "Contar café e refrigerante como água.",
      "Esperar a sede no calor: ela chega depois de a força cair.",
    ],
    adaptar: {
      maisFacil: "Comece com a garrafa do trabalho; a de casa vem depois.",
      maisDificil: "Uma garrafa a mais nos dias de sol forte na rua, além do treino.",
    },
  },
  almoco: {
    praQueServe: "Fazer a refeição grande do meio do dia no horário, com a proteína que o treino da tarde vai usar.",
    quanto: "O prato de hoje, sentada, por volta de 12h. No fim de semana, o mesmo prato feito em casa.",
    passos: [
      "Esquente a marmita até ferver nas bordas, mexendo no meio.",
      "Coma sentada, longe da tela se der.",
      "Beba água junto.",
    ],
    praRenderMais: "Coma a carne primeiro: a saciedade vem da proteína, e você não fica com fome antes do lanche.",
    comoSaberSeEstaCerto: "Você não sente fome forte às 15h e chega no lanche antes do treino com apetite normal.",
    errosComuns: ["Comer em pé e com pressa.", "Adiar o almoço até a fome apertar.", "Trocar a marmita por salgado na rua."],
    adaptar: {
      maisFacil: "No fim de semana, monte o prato na balança e coma o que sobrou da semana, se estiver no peso.",
      maisDificil: "Acrescente salada de folhas e tomate: volume sem pesar na conta.",
    },
  },
  creatina: {
    praQueServe:
      "Dar mais força e mais repetições nas séries pesadas, o que vira mais músculo com o tempo. É o suplemento com mais evidência pra isso, e serve igual pra quem treina há pouco.",
    quanto: `${num(CREATINA_G)} g por dia, todo dia, com qualquer refeição. Não precisa de fase de carga nem de pausa.`,
    passos: [
      "Pese a dose na balança uma vez e marque a colher que dá esse peso.",
      "Misture a dose num copo de água, no café ou na vitamina.",
      "Beba na hora, sem deixar o copo parado.",
    ],
    praRenderMais:
      "O efeito vem da creatina acumulada no músculo, não do horário: o que conta é não pular dia. Deixe o pote ao lado da cuscuzeira.",
    comoSaberSeEstaCerto:
      "Nas primeiras 2 a 4 semanas o músculo segura uns 1 a 2 kg de água: a balança sobe sem ser gordura, e a cintura não muda por isso. Depois de um mês, as últimas repetições das séries pesadas saem mais fácil.",
    errosComuns: [
      "Achar que engordou com a balança subindo no primeiro mês e parar.",
      "Tomar só no dia de treino: o músculo enche com a dose de todo dia.",
      "Comprar creatina com mistura ou 'fórmula': é só a monoidratada pura.",
    ],
    adaptar: {
      maisFacil: "Deixe a dose dentro da vitamina de whey dos dias que têm vitamina e no café nos outros.",
      maisDificil: "Anote o peso e a cintura das 4 primeiras semanas pra ver a água entrar e estabilizar.",
    },
  },
  "vitamina-d": {
    praQueServe:
      "Repor a vitamina D, que o corpo usa no músculo, nos ossos e na disposição. Sol forte não garante: quem passa o dia em lugar fechado e usa protetor fabrica pouca, mesmo no litoral.",
    quanto: `1 cápsula de ${vitaminaD}, 1 vez por semana, no domingo, com o almoço. Dá uns ${vitaminaDPorDia} UI por dia, abaixo do limite seguro de ${milhar(VITAMINA_D_LIMITE_UI_DIA)} UI por dia. Sem exame, por decisão sua.`,
    passos: [
      "Na farmácia, peça D3 10.000 UI em caixa com 8 cápsulas, a da semana. Se o balcão pedir receita, peça na próxima consulta da UBS.",
      "Deixe a caixa junto do pote de creatina, longe do sol e do calor do fogão.",
      "No domingo, tome 1 cápsula no meio do almoço, com água.",
      "Marque o item na hora: é ele que lembra que a da semana já foi.",
    ],
    praRenderMais:
      "A vitamina D se dissolve em gordura: com a refeição que tem azeite e carne ela é mais bem aproveitada do que em jejum ou só com café. Por isso o almoço, e não o café da manhã.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Uma caixa de 8 dura 2 meses. Se o cansaço vinha de vitamina D baixa, melhora em 2 a 3 meses tomando toda semana; se não melhorar, a causa é outra (sono, treino, déficit): leve isso à próxima consulta.",
    errosComuns: [
      `Tomar a cápsula de ${vitaminaD} todo dia → é a dose da semana; todo dia passa do limite seguro e acumula no corpo.`,
      "Esquecer no domingo e tomar duas no domingo seguinte → tome a esquecida no dia em que lembrar, até quarta; depois disso, pule e volte no domingo.",
      "Tomar em jejum ou só com café → com o almoço, que tem gordura.",
      "Comprar vitamina D com cálcio ou multivitamínico → só a D3 pura, na dose da semana.",
    ],
    adaptar: {
      maisFacil: "Esqueceu o domingo: tome com o almoço do dia em que lembrar, até quarta. Depois disso, espere o domingo.",
      maisDificil: "Anote de 0 a 10 como está o cansaço no primeiro domingo de cada mês, pra ver se mudou em 3 meses.",
    },
  },
  "lanche-pre": {
    praQueServe:
      "Chegar ao treino com energia. Carboidrato de 30 a 60 minutos antes ajuda a aguentar as séries pesadas, principalmente depois de um dia sentada.",
    quanto:
      "Um lanche no carro, antes de dar a partida pro treino. De segunda a quinta, logo que sai do trabalho; na sexta, a saída é mais cedo: uns 45 minutos antes do treino, também no carro.",
    passos: [
      "De manhã, ponha o cuscuz pesado num pote fechado dentro da bolsa térmica, junto da marmita e do gelo; a banana vai inteira, com casca.",
      "Saindo do trabalho, entre no carro e coma ali, sentada, antes de dar a partida. Dá pra amassar a banana por cima do cuscuz.",
      "Beba alguns goles de água junto.",
      "Nos dias de voz, o treino de voz vem logo depois, no mesmo carro parado.",
    ],
    praRenderMais:
      "No calor, cuscuz pronto não passa a tarde fora da geladeira: por isso a bolsa térmica com o gelo, a mesma da marmita. A banana aguenta o dia fora. O cuscuz sai do mesmo lote do café (domingo pra segunda a quarta; quarta à noite pra quinta e sexta). Comer no carro tira o lanche da frente de quem está no trabalho; o efeito no treino é o mesmo.",
    comoSaberSeEstaCerto: "As primeiras séries saem com força e você não sente tontura nem fraqueza no meio do treino.",
    errosComuns: [
      "Pular o lanche e treinar no vazio depois de 4 horas sem comer.",
      "Comer em cima da hora e treinar com o estômago cheio.",
      "Trocar por doce de cantina.",
    ],
    adaptar: {
      maisFacil: "Esqueceu o cuscuz: só a banana, ou duas, no carro.",
      maisDificil: "Se o treino atrasar, coma mais perto dele, ainda no carro: de 30 a 60 minutos antes rende mais.",
    },
  },
  lanche: {
    praQueServe:
      "Fechar a proteína do dia sem cozinhar, depois do treino ou à tarde. A proteína do dia inteiro é o que mais pesa pro músculo; a vitamina só torna fácil chegar lá.",
    quanto: "Um lanche por dia, de domingo a sexta. Na sexta, a vitamina vem com o wrap, porque não tem jantar.",
    passos: [
      "Ponha a água gelada no liquidificador ou na coqueteleira.",
      "Junte o whey, a aveia e a banana.",
      "Bata até ficar liso e beba.",
      `Na sexta, monte o wrap com ${FRANGO_CONGELADO} e o tomate.`,
    ],
    praRenderMais:
      "O horário exato depois do treino conta pouco; o que conta é a proteína do dia fechar. Se o banho vier antes, tudo bem.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você não belisca entre o treino e o jantar, e o total de proteína do dia fecha.",
    errosComuns: ["Beliscar na cozinha no lugar do lanche.", "Dose de whey a olho: pese a dose na balança uma vez e use a mesma colher."],
    adaptar: {
      maisFacil: "Sem liquidificador: whey na coqueteleira com água e a banana comida inteira.",
      maisDificil: "Bata com gelo e canela: mais volume no copo, a mesma conta.",
    },
  },
  jantar: {
    praQueServe: "O último prato do dia, com proteína de novo: o músculo se refaz à noite, e quem dorme com fome belisca.",
    quanto: "O prato de hoje, sentada. Frango segunda e quarta; sardinha terça e quinta.",
    passos: [
      PESAR,
      "Pese a proteína pronta no peso de hoje.",
      "Pese o resto do prato, um alimento de cada vez.",
      "Pese o feijão escorrido na escumadeira; o caldo vai por cima, à vontade.",
      "Coma sentada, sem tela se der.",
    ],
    praRenderMais: "Sardinha de lata duas vezes por semana dá o ômega-3 da semana sem custo de peixe fresco.",
    comoSaberSeEstaCerto: "Você vai dormir sem fome e sem empanzinar.",
    errosComuns: ["Jantar tarde demais, perto de deitar.", "Repetir o prato sem pesar."],
    adaptar: {
      maisFacil: "Use a marmita congelada da semana como jantar, se estiver no peso.",
      maisDificil: "Acrescente salada de folhas e tomate.",
    },
  },
  "lanche-mesa": {
    praQueServe: "Comer bem durante a mesa de RPG sem pedir comida na hora. A laranja e o amendoim aguentam a tarde fora da geladeira; o wrap de frango, não.",
    quanto: "Um lanche, comido na pausa da mesa. Chá gelado sem açúcar à vontade.",
    passos: [
      `Na véspera, monte o wrap com ${FRANGO_CONGELADO} e o tomate.`,
      "Enrole bem apertado e guarde na geladeira.",
      "Na hora de sair, embrulhe no papel-alumínio e ponha na bolsa térmica com o gelo.",
      "Leve a laranja inteira e o amendoim já pesado num pote.",
      "Coma na pausa da mesa, não no meio da cena.",
    ],
    praRenderMais:
      "O wrap vai sempre na bolsa térmica com o gelo reutilizável, do momento em que sai da geladeira até a hora de comer. Na mesa do prédio, dá pra esquentar o wrap numa frigideira antes de descer.",
    comoSaberSeEstaCerto: "Você não pede comida na hora e chega no jantar com fome normal.",
    errosComuns: ["Esperar a fome apertar pra decidir.", "Comer o amendoim direto do pacote."],
    adaptar: {
      maisFacil: "Leve só o wrap e a fruta; o amendoim fica pra próxima.",
      maisDificil: "Faça pipoca de panela com azeite pra mesa, no lugar do amendoim, com a mesma medida.",
    },
  },
  amendoim: {
    praQueServe: "Ter um petisco na mesa sem comer o pacote. A porção já está contada no lanche da mesa.",
    quanto: "A porção do lanche da mesa, pesada antes de sair.",
    passos: [
      "Torre o amendoim na frigideira seca, mexendo até dourar.",
      "Espere esfriar e pese a porção do lanche da mesa num pote.",
      "Guarde o pacote antes de sair.",
    ],
    praRenderMais: "Torre o pacote inteiro de uma vez e porcione em potes: dura semanas em pote fechado.",
    comoSaberSeEstaCerto: "O pote acaba e você para.",
    errosComuns: ["Levar o pacote pra mesa.", "Amendoim frito e salgado de saquinho: mais gordura e sal."],
    adaptar: { maisFacil: "Compre já torrado sem sal e só pese.", maisDificil: "Separe a porção em dois potes, um pra cada metade da mesa." },
  },
  "jantar-fds": {
    praQueServe: "O prato da noite no fim de semana de mesa: comida de verdade depois de uma tarde de lanche.",
    quanto: "O prato de hoje, em casa ou na marmita quente pra mesa.",
    passos: [
      PESAR,
      "Pese a proteína pronta no peso de hoje.",
      "Pese o resto do prato, um alimento de cada vez.",
      "Se a mesa for no prédio, leve na marmita quente e coma na pausa.",
    ],
    praRenderMais: "Deixe a marmita do sábado pronta na sexta de manhã: na noite livre ninguém cozinha.",
    comoSaberSeEstaCerto: "Você janta no horário e não termina a noite procurando o que comer.",
    errosComuns: ["Pular o jantar porque o lanche foi grande.", "Pedir comida no fim da mesa."],
    adaptar: { maisFacil: "Use uma marmita congelada da semana.", maisDificil: "Acrescente salada de folhas e tomate." },
  },
  cozinhar: {
    praQueServe: "Cozinhar junto e comer um prato especial sem sair da conta do dia. O prato rende duas porções: a sua é uma.",
    quanto: "Um prato do rodízio por noite, sábado e domingo; o da semana está no prato de hoje.",
    passos: [
      "Abra o prato de hoje e separe os ingredientes na bancada.",
      "Sigam os passos da receita na tela.",
      "Pese a travessa pronta inteira, desconte o peso da travessa vazia e sirva a metade no seu prato.",
      "Guardem a sobra na geladeira assim que esfriar.",
    ],
    praRenderMais: "Escolham quem cuida da proteína e quem cuida do resto: a receita sai na metade do tempo.",
    comoSaberSeEstaCerto: "O prato sai bom, a sua porção fecha no peso e o dia fica dentro da conta.",
    errosComuns: ["Servir a olho e repetir.", "Trocar o prato por pedido de última hora."],
    adaptar: {
      maisFacil: "Façam o prato do rodízio mais simples da lista em qualquer fim de semana.",
      maisDificil: "Acrescentem uma salada grande pra dividir: volume sem pesar na conta.",
    },
    praVoces: "A receita rende duas porções iguais: pesar a sua não muda nada no prato da outra.",
  },
  sobremesa: {
    praQueServe: "Fechar a noite com doce sem sair do plano: a porção já está na conta do sábado.",
    quanto: "Uma porção, a da vez do rodízio, servida no prato.",
    passos: ["Faça a sobremesa da vez pela receita.", "Divida em duas porções iguais na balança e sirva a sua num prato.", "Guarde a outra porção antes de comer a sua."],
    praRenderMais: "Coma devagar, sentada, depois do jantar: a vontade de doce passa com a porção, não com a travessa.",
    comoSaberSeEstaCerto: "Você termina satisfeita e não volta na geladeira.",
    errosComuns: ["Comer direto da travessa.", "Fazer receita grande e deixar sobra pra semana."],
    adaptar: {
      maisFacil: "Na dúvida, a banana com chocolate, ou morango no lugar da banana quando estiver barato: pronta em minutos.",
      maisDificil: "Façam juntas, cada uma montando a sua porção.",
    },
  },
};

// ─── Receitas ───────────────────────────────────────────────────────────────
// kcal e proteína por porção, das gramas cruas pela tabela (por 100 g): frango 119/21,5; acém moído 137/19,4;
// sardinha em óleo 285/15,9; ovos 143/13; arroz 358/7,2; feijão 329/20; flocão 351/7,2; cenoura 34/1,3; tomate 15/1,1;
// banana-prata 98/1,3; laranja-pera 37/1,0; azeite 884/0; whey 400/70 (rótulo);
// aveia 394/13,9; tortilha 300/8 (rótulo); mussarela 330/22,6; amendoim 544/27,2; pão francês 300/8; mandioca 151/1,1;
// macarrão 371/10; creme de leite 221/1,5; farinha de rosca 371/11,4; leite condensado 313/7,7; leite 60/3,2 (IBGE);
// açúcar 387/0,3; chocolate meio amargo 475/4,9; maçã 56/0,3; mel 309/0.

type Ing = Receita["ingredientes"];
const receita = (id: string, nome: string, porcoes: number, ingredientes: Ing, passos: string[], kcalPorcao: number, proteinaPorcao: number): Receita =>
  ({ id, nome, porcoes, ingredientes, passos, kcalPorcao, proteinaPorcao });
const i = (produto: string, gramas: number) => ({ produto, gramas });

const TEMPERE = "Tempere o frango com sal e alho.";
const GRELHE = "Grelhe na frigideira antiaderente até o meio ficar branco, sem nada rosado.";
const GRELHE_AZEITE = "Grelhe com o azeite até o meio ficar branco, sem nada rosado.";
const FEIJAO = "Pese o feijão escorrido na escumadeira; o caldo vai por cima, à vontade.";
const ACEM = "Peça acém limpo, sem a capa de gordura, moído na hora.";
const CREATINA = "Misture a creatina num copo de água e beba junto.";

// O almoço de frango do fim de semana: a base do sábado e a do domingo (que só soma a vitamina D).
const ALMOCO_FRANGO = {
  ingredientes: [i("frango", 200), i("arroz", 70), i("feijao", 50), i("cenoura", 100), i("azeite", 5)],
  passos: [TEMPERE, GRELHE_AZEITE, "Cozinhe o arroz, o feijão e a cenoura.", FEIJAO, "Pese cada parte pronta e monte o prato."],
  kcal: 731,
  proteina: 59,
};

const DO_DIA: Receita[] = [
  receita("cafe-cuscuz", "Cuscuz com ovos e laranja", 1, [i("flocao", 45), i("ovos", 150), i("laranja", 150), i("creatina", CREATINA_G)], [
    "Molhe o flocão com água e sal e deixe hidratar.",
    "Cozinhe na cuscuzeira até soltar.",
    "Mexa os ovos na frigideira antiaderente, sem óleo.",
    "Sirva com a laranja.",
    CREATINA,
  ], 428, 24),
  // Café de fim de semana caprichado (OBJETIVO §9, 2026-12-10: "no final de semana um café mais elaborado"), dentro do
  // teto. Sábado e domingo nunca repetem o cuscuz dos dias úteis nem um ao outro: domingo a panqueca; sábado A o cuscuz
  // recheado com ovo e queijo; sábado B o recheado com frango (o id "cafe-frango" fica: é o café do sábado B desde a E6).
  receita("cafe-frango", "Cuscuz recheado com frango e queijo, e laranja", 1,
    [i("flocao", 50), i("ovos", 100), i("frango", 80), i("mussarela", 20), i("tomate", 60), i("laranja", 150), i("creatina", CREATINA_G)], [
      "Molhe o flocão com água e sal e deixe hidratar.",
      `Misture no flocão ${FRANGO_CONGELADO}, desfiado, e o tomate picado.`,
      "Cozinhe na cuscuzeira até firmar.",
      "Mexa os ovos na frigideira antiaderente, sem óleo.",
      "Abra o cuscuz no prato, ponha os ovos e a mussarela por cima e tampe 1 minuto pra derreter.",
      "Sirva com a laranja.",
      CREATINA,
    ], 544, 40),
  receita("cafe-cuscuz-queijo", "Cuscuz recheado com ovo e queijo", 1,
    [i("flocao", 50), i("ovos", 100), i("mussarela", 30), i("tomate", 60), i("creatina", CREATINA_G)], [
      "Molhe o flocão com água e sal, misture o tomate picado e deixe hidratar.",
      "Cozinhe na cuscuzeira até soltar.",
      "Mexa os ovos na frigideira antiaderente, sem óleo.",
      "Ponha metade do cuscuz no prato, os ovos e a mussarela no meio e o resto do cuscuz por cima.",
      "Tampe 1 minuto pra a mussarela derreter.",
      CREATINA,
    ], 427, 24),
  receita("cafe-panqueca", "Panqueca de banana com aveia e mel", 1,
    [i("ovos", 150), i("aveia-flocos", 20), i("banana", 100), i("mel", 10), i("creatina", CREATINA_G)], [
      "Amasse a banana com um garfo.",
      "Misture os ovos e a aveia até virar uma massa mole (ou bata no liquidificador).",
      "Aqueça a frigideira antiaderente, sem óleo, em fogo baixo.",
      "Faça 3 ou 4 panquecas pequenas e vire cada uma quando a borda firmar.",
      "Sirva com o mel por cima e uma pitada de canela, se tiver.",
      CREATINA,
    ], 422, 24),
  receita("marmita-acem", "Marmita de acém", 1, [i("acem", 200), i("arroz", 50), i("feijao", 50), i("cenoura", 100)], [
    ACEM,
    "Refogue o acém na panela sem óleo, com sal, alho e cebola, até soltar e dourar.",
    "Cozinhe o arroz, o feijão e a cenoura em rodelas.",
    FEIJAO,
    "Pese cada parte pronta no peso do prato de hoje e monte a marmita.",
  ], 652, 54),
  receita("marmita-frango", "Marmita de frango", 1, [i("frango", 215), i("arroz", 50), i("feijao", 50), i("cenoura", 100)], [
    TEMPERE,
    GRELHE,
    "Cozinhe o arroz, o feijão e a cenoura em rodelas.",
    FEIJAO,
    "Pese cada parte pronta no peso do prato de hoje e monte a marmita.",
  ], 633, 61),
  receita("almoco-casa", "Almoço de frango", 1, [...ALMOCO_FRANGO.ingredientes], [...ALMOCO_FRANGO.passos], ALMOCO_FRANGO.kcal, ALMOCO_FRANGO.proteina),
  // Domingo: o almoço de frango, só com a cápsula de vitamina D da semana a mais (OBJETIVO §9). Mesma conta.
  receita("almoco-domingo", "Almoço de domingo", 1,
    [...ALMOCO_FRANGO.ingredientes, i("vitamina-d", 1)],
    [...ALMOCO_FRANGO.passos, "Tome a cápsula de vitamina D no meio do almoço, com água."],
    ALMOCO_FRANGO.kcal, ALMOCO_FRANGO.proteina),
  // O lanche no carro (decisão dela, 2026-12-21): troca o pão de forma (50 g, 126 kcal) por flocão (35 g, 123 kcal),
  // carboidrato equivalente; a proteína do dia cai 2 g e fica dentro do piso.
  receita("cuscuz-banana", "Cuscuz com banana", 1, [i("flocao", 35), i("banana", 110)], [
    "Separe o cuscuz do lote no peso do prato de hoje, num pote fechado.",
    "Ponha o pote na bolsa térmica, junto da marmita e do gelo.",
    "Leve a banana inteira, com casca.",
  ], 231, 4),
  receita("vitamina-whey", "Vitamina de whey", 1, [i("whey", 35), i("aveia-flocos", 20), i("banana", 80)], [
    "Ponha um copo de água gelada no liquidificador.",
    "Junte o whey, a aveia e a banana.",
    "Bata até ficar liso.",
  ], 297, 28),
  receita("lanche-sexta", "Vitamina de whey e wrap de frango", 1,
    [i("whey", 35), i("aveia-flocos", 20), i("banana", 80), i("tortilha-trigo", 80), i("frango", 170), i("tomate", 80)], [
      "Bata o whey, a aveia e a banana com água gelada.",
      `Recheie as tortilhas com ${FRANGO_CONGELADO}, desfiado, e o tomate em rodelas.`,
      "Enrole bem apertado.",
    ], 751, 72),
  receita("jantar-frango", "Jantar de frango", 1, [i("frango", 160), i("arroz", 40), i("feijao", 40), i("cenoura", 100), i("azeite", 5)], [
    TEMPERE,
    GRELHE_AZEITE,
    "Cozinhe o arroz, o feijão e a cenoura.",
    FEIJAO,
    "Pese cada parte pronta e monte o prato.",
  ], 543, 47),
  receita("jantar-sardinha", "Sardinha com ovos e cuscuz", 1, [i("sardinha", 125), i("ovos", 100), i("flocao", 20), i("tomate", 120)], [
    "Cozinhe o cuscuz na cuscuzeira.",
    "Mexa os ovos na frigideira antiaderente.",
    "Abra a lata e escorra o óleo.",
    "Sirva a sardinha com o tomate picado.",
  ], 587, 36),
  receita("jantar-leve", "Frango com legumes", 1, [i("frango", 120), i("arroz", 30), i("feijao", 30), i("cenoura", 150)], [
    TEMPERE,
    GRELHE,
    "Cozinhe o arroz, o feijão e a cenoura.",
    FEIJAO,
    "Pese cada parte pronta e monte o prato ou a marmita quente.",
  ], 400, 36),
  receita("jantar-domingo", "Jantar de domingo", 1, [i("frango", 160), i("arroz", 50), i("feijao", 50), i("cenoura", 100), i("azeite", 5)], [
    TEMPERE,
    GRELHE_AZEITE,
    "Cozinhe o arroz, o feijão e a cenoura.",
    FEIJAO,
    "Pese cada parte pronta e monte o prato.",
  ], 612, 49),
  receita("lanche-mesa", "Wrap de frango, laranja e amendoim", 1,
    [i("tortilha-trigo", 80), i("frango", 100), i("tomate", 80), i("laranja", 150), i("amendoim", 30)], [
      `Recheie as tortilhas com ${FRANGO_CONGELADO}, desfiado, e o tomate.`,
      "Enrole apertado e embrulhe no papel-alumínio.",
      "Guarde o wrap na geladeira até a hora de sair.",
      "Pese o amendoim torrado num pote.",
      "Leve a laranja inteira.",
      "Na hora de sair, ponha o wrap na bolsa térmica com o gelo reutilizável congelado.",
    ], 590, 38),
  receita("banana-a-mais", "Banana a mais", 1, [i("banana", 230)], ["Leve duas bananas inteiras, com casca, na bolsa.", "Coma quando quiser, de tarde."], 225, 3),
  receita("arroz-a-mais", "Arroz a mais com azeite", 1, [i("arroz", 28), i("azeite", 9)], [
    "Cozinhe este arroz junto com o do dia.",
    "Pese no prato do almoço, ao lado do resto.",
    "Regue com o azeite.",
  ], 180, 2),
];

// Rodízio B: rende 2 (ela come 1; a outra porção é a do casal, só na compra). Temperos (sal, alho, cebola, cominho,
// canela, fermento) não entram na compra nem na conta.
const PRATOS: Receita[] = [
  receita("pizza-frigideira", "Pizza de frigideira", 2,
    [i("flocao", 120), i("ovos", 150), i("tomate", 150), i("mussarela", 80), i("frango", 220)], [
      TEMPERE,
      GRELHE,
      "Desfie o frango.",
      "Molhe o flocão com um pouco de água e deixe hidratar 10 minutos.",
      "Bata o flocão hidratado com os ovos até virar uma massa mole.",
      "Espalhe metade na frigideira quente e tampe.",
      "Doure dos dois lados e repita com a outra metade.",
      "Cubra com o tomate em rodelas, a mussarela e o frango, e tampe até derreter.",
    ], 592, 48),
  receita("hamburguer", "Hambúrguer caseiro", 2, [i("acem", 300), i("pao-frances", 200), i("tomate", 120), i("mussarela", 40)], [
    ACEM,
    "Tempere o acém com sal, alho e cebola.",
    "Molde 4 discos finos.",
    "Grelhe na frigideira quente, sem óleo, virando uma vez, até não sair caldo rosado.",
    "Ponha a mussarela por cima no fim e tampe até derreter.",
    "Monte no pão com o tomate em rodelas.",
  ], 581, 42),
  receita("escondidinho", "Escondidinho de frango", 2, [i("mandioca", 380), i("frango", 320), i("mussarela", 60), i("tomate", 100)], [
    "Cozinhe a mandioca até desmanchar.",
    "Amasse com um pouco da água do cozimento.",
    TEMPERE,
    GRELHE,
    "Desfie o frango e refogue com o tomate picado.",
    "Monte numa travessa: frango embaixo, purê em cima, mussarela por último.",
    "Leve ao forno a 200 °C por 15 a 20 minutos, até a mussarela dourar.",
  ], 584, 44),
  receita("strogonoff", "Strogonoff leve de frango", 2, [i("frango", 320), i("creme-leite", 100), i("tomate", 200), i("arroz", 160)], [
    "Cozinhe o arroz.",
    "Corte o frango em cubos e tempere com sal.",
    "Doure o alho e a cebola picados na panela, sem óleo.",
    "Junte o frango e doure até o meio ficar branco.",
    "Junte o tomate batido e cozinhe até engrossar.",
    "Desligue o fogo e misture o creme de leite.",
  ], 602, 42),
  receita("tacos", "Tacos de carne", 2, [i("tortilha-trigo", 190), i("acem", 250), i("feijao", 40), i("tomate", 150), i("mussarela", 40)], [
    "Cozinhe o feijão, escorra e amasse um pouco.",
    ACEM,
    "Refogue o acém sem óleo, com sal e cominho, até dourar.",
    "Aqueça as tortilhas na frigideira seca.",
    "Recheie com a carne, o feijão, o tomate picado e a mussarela.",
  ], 599, 41),
  receita("bolonhesa", "Macarrão à bolonhesa", 2, [i("macarrao", 180), i("acem", 300), i("tomate", 300)], [
    ACEM,
    "Doure o alho e a cebola picados na panela, sem óleo.",
    "Junte o acém com sal e refogue até dourar.",
    "Junte o tomate picado e cozinhe em fogo baixo até virar molho.",
    "Cozinhe o macarrão em água com sal e escorra.",
    "Misture o molho no macarrão.",
  ], 562, 40),
  receita("parmegiana", "Parmegiana de frango no forno", 2,
    [i("frango", 300), i("ovos", 50), i("farinha-rosca", 50), i("tomate", 200), i("mussarela", 50), i("arroz", 100)], [
      "Cozinhe o arroz.",
      "Tempere os filés de frango com sal e alho.",
      "Passe cada filé no ovo batido.",
      "Passe na farinha de rosca e ponha numa forma forrada com papel-manteiga.",
      "Asse a 200 °C por uns 20 minutos, virando na metade, até dourar.",
      "Cubra com o tomate batido e a mussarela e volte ao forno por 5 a 10 minutos.",
    ], 584, 49),
  receita("cuscuz-recheado", "Cuscuz recheado", 2,
    [i("flocao", 200), i("frango", 260), i("ovos", 100), i("tomate", 150), i("cenoura", 100)], [
      TEMPERE,
      GRELHE,
      "Desfie o frango.",
      "Cozinhe os ovos e a cenoura.",
      "Pique os ovos e a cenoura.",
      "Molhe o flocão com água e sal e misture o frango, os ovos, a cenoura e o tomate.",
      "Cozinhe na cuscuzeira até firmar.",
    ], 605, 43),
];

const SOBREMESAS: Receita[] = [
  receita("torta-maca", "Maçã assada com crosta de aveia", 2, [i("maca", 250), i("aveia-flocos", 50), i("ovos", 50), i("mel", 20)], [
    "Corte a maçã em fatias finas e polvilhe canela.",
    "Misture a aveia com o ovo e o mel.",
    "Forre uma forma pequena com papel-manteiga e ponha metade da massa.",
    "Ponha a maçã e cubra com o resto da massa.",
    "Asse a 180 °C por 30 a 35 minutos, até dourar.",
  ], 235, 7),
  receita("banana-chocolate", "Banana com chocolate", 2, [i("banana", 340), i("chocolate", 32)], [
    "Corte as bananas em rodelas e divida em dois pratos.",
    "Derreta o chocolate em banho-maria e regue por cima.",
  ], 243, 3),
  receita("pudim", "Pudim de leite", 2, [i("leite-condensado", 100), i("leite", 150), i("ovos", 100), i("acucar", 20)], [
    "Derreta o açúcar numa forminha até virar calda.",
    "Bata o leite condensado, o leite e os ovos.",
    "Despeje na forminha.",
    "Asse em banho-maria a 180 °C por 40 a 50 minutos, até firmar.",
    "Espere esfriar e leve à geladeira antes de desenformar.",
  ], 312, 13),
  receita("bolo-banana", "Bolo de banana com aveia", 2, [i("banana", 150), i("ovos", 105), i("aveia-flocos", 60), i("mel", 20)], [
    "Amasse as bananas.",
    "Misture com os ovos, a aveia, o mel e uma pitada de canela.",
    "Junte 1 colher de chá de fermento em pó e mexa só até sumir.",
    "Despeje numa forma pequena forrada com papel-manteiga.",
    "Asse a 180 °C por 25 a 30 minutos, até o palito sair limpo.",
  ], 298, 12),
];

export const RECEITAS_COMIDA: Receita[] = [...DO_DIA, ...PRATOS, ...SOBREMESAS];

// ─── Cardápio ───────────────────────────────────────────────────────────────
// Semana da Fundação (kcal; proteína): seg e qua 2.151 (157 g); ter e qui 2.176 (153 g); sex 2.062 (154 g) + a noite livre;
// (folga de 3 g no piso desde a revisão do lote 4: o frango da marmita de ter/qui e o do wrap de sexta subiram; o teste
// tests/perfil/lista.test.ts recalcula os dias pelos ingredientes, não pelos números digitados)
// sábado A 2.148 (157 g); domingo A 2.062 (160 g); sábado B 2.102 a 2.172 (151 a 156 g); domingo B 2.012 a 2.055
// (151 a 154 g). Café de fim de semana caprichado (panqueca no domingo, cuscuz recheado no sábado). O teste (tests/perfil/conteudo/comida.test.ts) refaz a conta pelo `totaisDoDia` em 16 semanas.
// Rodízio: o prato do sábado e a sobremesa andam juntos (mesmo índice), então a ordem casa o prato de mais proteína
// com a sobremesa de menos.

const r = (id: string, momento: Momento, dias: number[], receitaOuRodizio: string | string[], extra: Partial<Refeicao> = {}): Refeicao => ({
  id, momento, dias, porcoes: 1,
  ...(typeof receitaOuRodizio === "string" ? { receita: receitaOuRodizio } : { rodizio: receitaOuRodizio }),
  ...extra,
});
const A = { fimDeSemana: "A" as const };
const B = { fimDeSemana: "B" as const };
const CASAL = { porcoesCasal: 1 };

const BASE: Refeicao[] = [
  r("cafe", "cafe", UTIL, "cafe-cuscuz"),
  r("cafe-domingo", "cafe", [0], "cafe-panqueca"),
  r("cafe-sabado-a", "cafe", [6], "cafe-cuscuz-queijo", A),
  r("cafe-sabado-b", "cafe", [6], "cafe-frango", B),
  r("almoco-acem", "almoco", [1, 3, 5], "marmita-acem"),
  r("almoco-frango", "almoco", [2, 4], "marmita-frango"),
  r("almoco-casa", "almoco", [6], "almoco-casa"),
  r("almoco-domingo", "almoco", [0], "almoco-domingo"),
  r("lanche-pre", "lanche", UTIL, "cuscuz-banana"),
  r("lanche", "lanche", [0, 1, 2, 3, 4], "vitamina-whey"),
  r("lanche-sexta", "lanche", [5], "lanche-sexta"),
  r("lanche-mesa", "lanche", [6], "lanche-mesa", A),
  r("jantar-frango", "jantar", [1, 3], "jantar-frango"),
  r("jantar-sardinha", "jantar", [2, 4], "jantar-sardinha"),
  r("jantar-sabado-a", "jantar", [6], "jantar-leve", A),
  r("jantar-domingo-a", "jantar", [0], "jantar-domingo", A),
  r("cozinhar-sabado", "jantar", [6], ["pizza-frigideira", "parmegiana", "escondidinho", "tacos"], { ...B, ...CASAL }),
  r("cozinhar-domingo", "jantar", [0], ["hamburguer", "strogonoff", "bolonhesa", "cuscuz-recheado"], { ...B, ...CASAL }),
  r("sobremesa", "sobremesa", [6], ["torta-maca", "banana-chocolate", "pudim", "bolo-banana"], { ...B, ...CASAL }),
];

// Construção e Preparação: o mesmo cardápio mais duas bananas e um arroz a mais com azeite todo dia (carboidrato pra treinar pesado perto da
// manutenção). Proteína não sobe: o teto de 165 g continua.
const CONSTRUCAO: Refeicao[] = [...BASE, r("reforco", "lanche", TODO, "banana-a-mais"), r("reforco-almoco", "almoco", TODO, "arroz-a-mais")];

export const CARDAPIOS_COMIDA: Cardapio[] = [
  { fase: "fundacao", refeicoes: BASE },
  { fase: "construcao", refeicoes: CONSTRUCAO },
  { fase: "preparacao", refeicoes: CONSTRUCAO },
  // Depois da TH: melhor estimativa, o cardápio da Fundação (KCAL_DIA_DEPOIS_DA_TH); a fase avisa pra revisar ao chegar.
  { fase: "adaptacao", refeicoes: BASE },
  { fase: "forma", refeicoes: BASE },
  { fase: "manutencao", refeicoes: BASE },
];

export const COMIDA = {
  itens: ITENS_COMIDA,
  instrucoes: INSTRUCOES_COMIDA,
  produtos: PRODUTOS_COMIDA,
  receitas: RECEITAS_COMIDA,
  cardapios: CARDAPIOS_COMIDA,
  trocas: TROCAS_COMIDA, // as listas de troca (lote 5): conteudo/trocas.ts
} satisfies Fatia;
