import type { MealPlan, MealSlot, MealVariant, Ingredient } from "../lib/db";
import { deriveDefaultMeals } from "../lib/meal-plan";
import { LISTAS_DE_TROCA, trocarLinha, ingredienteDaLinha, type ItemDeTroca } from "../lib/listas-de-troca";

// 2200 kcal pra déficit moderado — 96kg, 27 anos, 1,73m (spec Chun-Li macia,
// 2026-09-23). Contra o gasto real de 2.700-2.900 (CONSUMO em objetivo.ts) dá
// ~500-700 de déficit: ela escolheu 2.200 e não 2.000 porque déficit maior
// derruba testosterona, e firmeza, libido e força são metade dos objetivos.
// Proteína: alvo dela 150-160 g; o dia-padrão de cada dia fica até 165 g, que é
// a tolerância, não o alvo (cardápio em porções, 2026-12-10)
// · ~0,45-0,6 kg/semana. Comida barata e local de Aracaju/Nordeste (feira, não
// academia). Variante 0 = segunda-feira.
/** Piso de proteína de CADA opção, por refeição. A soma dos quatro é
 *  CONSUMO.proteinaGMin — é isso que faz o piso do dia valer para qualquer
 *  combinação de opções, e não só para a combinação que o app já mostra.
 *
 *  Por que precisou existir: o cardápio tem 3 a 5 opções por refeição, e já
 *  havia rede para a CALORIA de cada uma (tests/data/variantes-proximas-do-alvo
 *  .test.ts, ±10% do alvo do slot) porque trocar de opção custava 100 kcal em
 *  silêncio. Não havia a rede equivalente para a proteína, e o único teste que
 *  a olhava conferia a variante 0 de cada slot — a combinação mais rica do
 *  cardápio, que passava sempre. Com isso, um dia inteiramente dentro do plano
 *  podia entregar 125g em vez dos 150g declarados: café 21 + almoço 44 +
 *  lanche 21 + jantar 39. Mesmas 2300 kcal, 83g de proteína a menos, e nada
 *  na tela dizia.
 *
 *  Ela está num déficit de 400-600 kcal treinando cinco vezes por semana, e a
 *  massa magra (~71 kg) é o número que sustenta o plano inteiro — o alvo antigo
 *  de 65 kg foi descartado justamente por ficar abaixo dela. Proteína é o que
 *  protege isso, e um buraco silencioso aqui sai como músculo perdido meses
 *  depois, sem nada que aponte a causa. */
export const PROTEINA_PISO_POR_REFEICAO: Record<MealSlot["mealType"], number> = {
  cafe: 30,
  almoco: 45,
  lanche: 30,
  jantar: 45,
};

/** Piso de gordura do DIA, como percentual da energia. Não é preferência de
 *  sabor: abaixo de ~20% das calorias em gordura a produção hormonal cai, e é
 *  a mesma afirmação que o plano de manutenção já fazia em comentário desde a
 *  frente 5 — sem nada que a cobrasse.
 *
 *  O buraco que isso deixava: das 135 combinações possíveis de opções do
 *  cardápio de déficit, 9 caíam abaixo de 20% e 24 abaixo de 22%. A pior dava
 *  17,7% (45 g), e vinha de escolhas que parecem as mais "certinhas" do
 *  cardápio — a vitamina de whey no café e o frango com legumes no jantar,
 *  as duas opções mais magras. Hoje a pior combinação dá 21,4%.
 *
 *  Vale para o dia inteiro, e não por refeição, porque o lanche tem teto
 *  próprio de 5 g (é pré-treino) e nunca poderia cumprir um piso. */
export const GORDURA_PISO_PCT = 20;

// Cardápio em porções (2026-12-10, spec treino-5-dias-e-listas-de-troca §4).
// O que mudou e por quê:
//
// 1. Cada refeição virou RECEITA EM PORÇÕES ("1¾ de proteína + 1½ de carbo +
//    feijão + salada + 1 de gordura"), e a linha que tem `troca` pode virar
//    qualquer item do mesmo grupo das listas de troca, cada um com a grama certa.
//    Ela monta o prato com o que tem em casa; os testes garantem que QUALQUER
//    montagem fica a ±10% do alvo e no piso de proteína da refeição
//    (tests/data/cardapio-em-porcoes.test.ts).
// 2. A linha-padrão de cada `troca` sai do item da lista (trocarLinha /
//    ingredienteDaLinha): grama, macros e ingrediente da lista de compras vêm de
//    UMA fonte só. Linha sem `troca` é fixa de propósito — o motivo está nela.
// 3. Sem soja texturizada (PTS) e sem whey, decisão dela. O piso de proteína
//    fecha com comida normal: frango, ovo, sardinha, acém. Sem iogurte continua.
// 4. Proteína recalibrada pela resposta 5 dela: 150–160 g. Acima disso não
//    acelera nada que se veja e custa mais caro. O dia-padrão de cada dia da
//    semana fica entre 150 e 165 g (165 é tolerância das montagens, não o
//    alvo); o que sobrou virou carboidrato, nas mesmas
//    2.200 kcal.
// 5. Café em 5 opções, uma por dia útil, e um café caprichado no fim de semana
//    pago com a verba de comer fora (`verbaKcal`). Almoço "Monte o seu". Lanche
//    frio, no carro. Jantar rápido, de até 10 min, em cima da marmita de domingo.
//
// As porções às vezes não são as redondas do spec (1¾ de frango no almoço, ¾ no
// almoço de acém, 1 de carbo no café). Não é capricho: com 2 porções cheias o
// dia passava de 165 g de proteína, e com 1½ de carbo no café qualquer troca
// pro pão estourava o alvo. Cada desvio está explicado na linha dele.
const ITEM = (id: string): ItemDeTroca => {
  const item = LISTAS_DE_TROCA.find((i) => i.id === id);
  if (!item) throw new Error(`Item de troca inexistente: ${id}`);
  return item;
};

type Linha = MealVariant["foods"][number];
type Parte = { food: Linha; ingredientes: Ingredient[] };

/** Linha com troca: o item da lista nas porções pedidas. `preparation` só
 *  troca o texto pro contexto do prato; grama e macros não se mexem. */
function porcao(id: string, porcoes: number, preparation?: string): Parte {
  const item = ITEM(id);
  const base: Linha = { name: item.nome, qtyG: 0, kcal: 0, troca: { grupo: item.grupo, porcoes } };
  const food = trocarLinha(base, item);
  return { food: preparation ? { ...food, preparation } : food, ingredientes: [ingredienteDaLinha(item, porcoes)] };
}

/** Linha FIXA a partir de um item: mesma conta da lista, sem `troca`. Usada
 *  quando a troca quebraria uma régua (o motivo fica comentado na chamada). */
function fixa(id: string, porcoes: number, extra: { name?: string; preparation?: string; ondeVai?: "panela" } = {}): Parte {
  const { food, ingredientes } = porcao(id, porcoes);
  const { troca: _semTroca, ...semTroca } = food;
  return { food: { ...semTroca, ...extra }, ingredientes };
}

/** Tempero do preparo na lista de compras, preso à linha que o usa. Não vira
 *  linha própria: alho e cebola não mudam a conta, mas faltam na quinta. */
const comTempero = (parte: Parte, temperos: Ingredient[]): Parte => ({ ...parte, ingredientes: [...parte.ingredientes, ...temperos] });

/** Linha fixa que não está nas listas (feijão, salada, legumes, coalho). */
const livre = (food: Linha, ingredientes: Ingredient[]): Parte => ({ food, ingredientes });

/** Junta as partes numa opção. Ingrediente repetido (frango em duas linhas)
 *  vira um só, somado — é como a lista de compras vai mostrar. */
function opcao(meta: Omit<MealVariant, "foods" | "ingredients">, partes: Parte[]): MealVariant {
  const ingredientes: Ingredient[] = [];
  for (const ing of partes.flatMap((p) => p.ingredientes)) {
    const igual = ingredientes.find((i) => i.item === ing.item && i.unit === ing.unit);
    if (igual) igual.qty = ing.unit === "un" ? Math.round((igual.qty + ing.qty) * 10) / 10 : igual.qty + ing.qty;
    else ingredientes.push({ ...ing });
  }
  return { ...meta, foods: partes.map((p) => p.food), ingredients: ingredientes };
}

// ── Linhas fixas que se repetem ────────────────────────────────────────────
const CAFE_PRETO = livre(
  { name: "Café preto sem açúcar (200ml)", qtyG: 200, kcal: 2, proteinG: 0, carbG: 0, fatG: 0, preparation: "Coa normal, sem açúcar." },
  [{ item: "Café", qty: 10, unit: "g", category: "mercearia" }],
);

// Feijão fixo: 1 concha todo almoço. É a fonte de ferro dos dias sem carne
// vermelha, e não tem equivalente na lista de carbo (tem proteína e fibra que
// arroz e macaxeira não têm).
const FEIJAO = livre(
  {
    name: "Feijão de corda / macassar (1 concha, 100g cozido)",
    qtyG: 100, kcal: 95, proteinG: 7, carbG: 16, fatG: 1,
    preparation: "Do lote de domingo, esquenta junto com o resto.",
  },
  [{ item: "Feijão de corda (macassar)", qty: 50, unit: "g", category: "carboidrato" }],
);

const SALADA = livre(
  {
    name: "Salada de folhas, tomate e cebola",
    qtyG: 150, kcal: 27, proteinG: 2, carbG: 6, fatG: 0,
    preparation:
      "Folhas lavadas (molho de vinagre 10 min), tomate e cebola. Limão espremido na hora: a vitamina C do limão e do tomate ajuda a absorver o ferro do feijão.",
  },
  [
    { item: "Alface", qty: 50, unit: "g", category: "hortifruti" },
    { item: "Tomate", qty: 80, unit: "g", category: "hortifruti" },
    { item: "Cebola", qty: 20, unit: "g", category: "hortifruti" },
    { item: "Limão", qty: 1, unit: "un", category: "hortifruti" },
  ],
);

// Azeite do preparo, fixo, em cima da porção de gordura que pode ser trocada. É
// o azeite da frigideira e do refogado — não dá pra trocar por amendoim. Existe
// pela régua da gordura do dia: com frango magro (ou atum, na troca) no almoço
// e no jantar, sem estes 10 ml a montagem mais magra do dia caía pra ~15% de
// gordura, e abaixo de 20% a produção hormonal cai.
const OLEO_DO_PREPARO = fixa("oleo", 2, {
  name: "Azeite pra panela (2 colheres de chá, 10 ml)",
  preparation:
    "Vai na frigideira ou no refogado desta refeição, não no prato. Com carne magra, é este azeite que segura o piso de gordura do dia.",
  ondeVai: "panela",
});

const TOMATE_DO_LANCHE = livre(
  { name: "Tomate em rodelas (40g)", qtyG: 40, kcal: 6, proteinG: 0, carbG: 1, fatG: 0, preparation: "Em rodelas, junto com o frango." },
  [{ item: "Tomate", qty: 40, unit: "g", category: "hortifruti" }],
);

// Ovos FIXOS no café (e nos jantares de ovo). Os ovos são o prato, e trocar
// por sardinha ou acém (o resto do grupo) tira 5 g de gordura da refeição — é
// essa troca que derrubava a gordura do pior dia possível pra baixo de 20%.
// A troca do café fica na linha do frango, no carbo e na gordura.
const ovos = (porcoes: number, name: string, preparation: string): Parte => fixa("ovos", porcoes, { name, preparation });

// Lanche no carro: frio, em pote com gelo reutilizável. O carro parado no sol de
// Aracaju passa de 50 °C, e frango morno da manhã até as 16h é intoxicação.
const NO_POTE_COM_GELO =
  "Monta de manhã e leva no pote com gelo reutilizável, na bolsa térmica ou na sombra do banco: o carro no sol passa de 50 °C. Come frio, no carro, às 16h.";

// No fim de semana não há carro parado no sol: o mesmo lanche é comido em casa.
const EM_CASA_NO_FDS = "Fim de semana: monta e come em casa, às 16h; o frango do lote fica na geladeira até a hora.";

const SLOTS: MealSlot[] = [
  // ─── CAFÉ DA MANHÃ (~450 kcal) ────────────────────────────────────────────
  // 1 porção fixa de ovos (3 un) + ½ de proteína magra + 1 de carbo + 1 de
  // gordura ou 1 de fruta. O spec pedia 1½ de carbo e 1 de gordura; com os 3
  // ovos já carregando 15 g de gordura, 1½ de carbo fazia a troca pro pão
  // passar de 495 kcal (+10%). Uma opção por dia útil.
  {
    mealType: "cafe",
    targetKcal: 450,
    variants: [
      opcao(
        { id: "cafe-1", recomendada: true, dias: [1], label: "Opção 1 · Cuscuz com 3 ovos mexidos e frango desfiado", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Bate os 3 ovos com uma pitada de sal. Frigideira antiaderente em fogo médio-baixo, mexe 2-3 min até ficar cremoso."),
          porcao("frango", 0.5, "Do pote do lote de domingo. Esquenta junto com o ovo no fim, ou vai frio por cima do cuscuz."),
          porcao("cuscuz", 1),
          porcao("manteiga", 1, "Por cima do cuscuz quente, pra derreter."),
          CAFE_PRETO,
        ],
      ),
      opcao(
        { id: "cafe-2", dias: [2], label: "Opção 2 · Tapioca recheada com ovos mexidos e frango", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Mexidos em frigideira antiaderente, sem óleo extra. Vão de recheio da tapioca junto com o frango."),
          porcao("frango", 0.5, "Do pote do lote de domingo, dentro da tapioca."),
          porcao("tapioca", 1),
          // Selênio: as 2 castanhas do dia moram aqui, e só aqui. É o teto seguro.
          porcao("castanha-para", 1, "Ao natural, ao lado. No máximo 2 por dia: é o teto seguro de selênio."),
          CAFE_PRETO,
        ],
      ),
      opcao(
        { id: "cafe-3", dias: [3], label: "Opção 3 · Pão francês com 3 ovos cozidos, frango e fruta", effort: "5-min" },
        [
          ovos(1, "Ovos cozidos (3 un, 150g)", "Água fervendo, 10 min pra gema dura, esfria em água fria. Com casca duram 5 dias na geladeira: dá pra cozinhar os da semana de uma vez."),
          porcao("frango", 0.5, "Do pote do lote de domingo, dentro do pão."),
          porcao("pao-frances", 1),
          porcao("banana", 1),
          CAFE_PRETO,
        ],
      ),
      opcao(
        { id: "cafe-4", dias: [4], label: "Opção 4 · Macaxeira com ovos mexidos e frango", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Mexidos em frigideira antiaderente, 2-3 min. A macaxeira esquenta na mesma frigideira, antes."),
          porcao("frango", 0.5),
          porcao("macaxeira", 1, "Do lote de domingo. Esquenta 1 min na frigideira ou no micro-ondas."),
          porcao("manteiga", 1, "Na macaxeira quente, pra derreter."),
          CAFE_PRETO,
        ],
      ),
      opcao(
        { id: "cafe-5", dias: [5], label: "Opção 5 · Mingau de aveia na água, 3 ovos cozidos, frango e banana", effort: "5-min" },
        [
          // O mingau com 3 ovos e banana do spec dava ~25 g de proteína. A ½
          // porção de frango ao lado é o que fecha os 30 g do piso, sem leite.
          ovos(1, "Ovos cozidos (3 un, 150g)", "Cozidos na véspera ou no domingo, 10 min na água fervendo. De manhã é só descascar."),
          porcao("frango", 0.5, "Do pote do lote de domingo, ao lado. Frio mesmo."),
          porcao("aveia", 1, "Na panela com 200 ml de água e uma pitada de sal, 3 min mexendo. Canela se quiser. A banana vai por cima."),
          porcao("banana", 1),
          CAFE_PRETO,
        ],
      ),
      // Fim de semana: o café caprichado do spec, pago com a verba de comer
      // fora do dia. A fruta é FIXA: com coalho e ovos, a troca pra manga (0 g
      // de proteína) deixava a montagem em 29 g, abaixo do piso de 30.
      opcao(
        { id: "cafe-fds-domingo", dias: [0], verbaKcal: 150, label: "Domingo · Cuscuz caprichado com 3 ovos, queijo coalho, manteiga e mamão (usa ~150 kcal da verba do dia)", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Mexidos em frigideira antiaderente, 2-3 min."),
          porcao("cuscuz", 1),
          livre(
            { name: "Queijo coalho na chapa (30g)", qtyG: 30, kcal: 99, proteinG: 7, carbG: 1, fatG: 8, preparation: "Frigideira quente sem óleo, 1 min de cada lado até dourar." },
            [{ item: "Queijo coalho", qty: 30, unit: "g", category: "laticinio" }],
          ),
          porcao("manteiga", 1, "No cuscuz quente."),
          fixa("mamao", 1),
          livre(
            { name: "Café com leite (100ml de leite)", qtyG: 300, kcal: 63, proteinG: 3, carbG: 5, fatG: 3, preparation: "Café coado com 100 ml de leite integral quente, sem açúcar." },
            [
              { item: "Café", qty: 10, unit: "g", category: "mercearia" },
              { item: "Leite", qty: 100, unit: "ml", category: "laticinio" },
            ],
          ),
        ],
      ),
      opcao(
        { id: "cafe-fds-sabado", dias: [6], verbaKcal: 120, label: "Sábado · Tapioca com queijo coalho e ovos, e mamão (usa ~120 kcal da verba do dia)", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Mexidos em frigideira antiaderente. Vão dentro da tapioca com o coalho."),
          porcao("tapioca", 1),
          livre(
            { name: "Queijo coalho (30g)", qtyG: 30, kcal: 99, proteinG: 7, carbG: 1, fatG: 8, preparation: "Em cubos ou ralado, dentro da tapioca quente pra derreter." },
            [{ item: "Queijo coalho", qty: 30, unit: "g", category: "laticinio" }],
          ),
          fixa("mamao", 1),
          livre(
            { name: "Café com leite (100ml de leite)", qtyG: 300, kcal: 63, proteinG: 3, carbG: 5, fatG: 3, preparation: "Café coado com 100 ml de leite integral quente, sem açúcar." },
            [
              { item: "Café", qty: 10, unit: "g", category: "mercearia" },
              { item: "Leite", qty: 100, unit: "ml", category: "laticinio" },
            ],
          ),
        ],
      ),
    ],
  },

  // ─── ALMOÇO (~630 kcal): Monte o seu ──────────────────────────────────────
  // Proteína + carbo + feijão + salada/legume + gordura, cada linha com a lista
  // dela. Frango nos dias de braço/costas e no fim de semana, acém nos dias de
  // perna (o ferro da carne vermelha junto da beterraba).
  {
    mealType: "almoco",
    targetKcal: 630,
    variants: [
      opcao(
        { id: "almoco-1", recomendada: true, dias: [0, 2, 4, 6], label: "Monte o seu · Frango, arroz, feijão e salada", effort: "lote-domingo" },
        [
          // 1¾ porção, não 2: com 2 o almoço dava 55 g e o dia passava de 165 g.
          comTempero(
            porcao(
              "frango",
              1.75,
              "A grama é depois de grelhar. Do lote de domingo: tempera com sal, alho e limão, frigideira em fogo alto 4-5 min de cada lado. Números de PEITO: coxa tem bem mais gordura na mesma porção.",
            ),
            [{ item: "Alho", qty: 5, unit: "g", category: "hortifruti" }],
          ),
          porcao("arroz", 1.5),
          FEIJAO,
          SALADA,
          porcao("oleo", 1, "Em fio por cima da salada e do arroz, com limão."),
          OLEO_DO_PREPARO,
        ],
      ),
      opcao(
        { id: "almoco-2", dias: [1, 3, 5], label: "Monte o seu · Carne moída de acém com frango, macaxeira, feijão e beterraba", effort: "lote-domingo" },
        [
          // 1 porção de acém + ¾ de frango no lugar das 2 de proteína: 2 de acém
          // (gorda) passavam de 690 kcal. O frango desfiado faz o papel que a
          // soja fazia — rende a carne sem pesar na gordura.
          comTempero(porcao("acem", 1, "Do lote de domingo, já refogada com cebola, alho e molho de tomate. Pede pro açougue moer o acém na hora."), [
            { item: "Cebola", qty: 30, unit: "g", category: "hortifruti" },
            { item: "Alho", qty: 5, unit: "g", category: "hortifruti" },
            { item: "Molho de tomate", qty: 15, unit: "g", category: "mercearia" },
          ]),
          porcao("frango", 0.75, "Desfiado do lote, misturado na carne moída na hora de esquentar: no prato vira uma coisa só."),
          // 1¼ de carbo, não 1½: com o acém, 1½ fazia a troca pros ovos passar
          // de 690 kcal.
          porcao("macaxeira", 1.25, "Do lote de domingo. Esquenta 2 min."),
          FEIJAO,
          livre(
            {
              name: "Beterraba cozida (100g) com folhas (50g)",
              qtyG: 150, kcal: 52, proteinG: 2, carbG: 12, fatG: 0,
              preparation: "Beterraba do lote de domingo, em cubos, em pote SEPARADO (tinge tudo de rosa). Vem nos dias de perna de propósito.",
            },
            [
              { item: "Beterraba", qty: 100, unit: "g", category: "hortifruti" },
              { item: "Alface", qty: 50, unit: "g", category: "hortifruti" },
            ],
          ),
          // Sem azeite pra panela: o acém já traz a gordura do refogado.
          porcao("oleo", 1, "Em fio por cima das folhas, com limão."),
        ],
      ),
    ],
  },

  // ─── LANCHE NO CARRO (~500 kcal) ──────────────────────────────────────────
  // Ela tem vergonha de comer no trabalho, então o lanche é às 16h, no carro
  // parado, antes de dirigir pra academia e treinar às 17h. Duas regras saem
  // daí, e nenhuma é preferência:
  //
  // 1. ≤5 g de gordura em QUALQUER montagem: gordura atrasa o esvaziamento
  //    gástrico e pesa exatamente na hora do treino. Por isso o pão, o cuscuz e
  //    a tapioca são FIXOS (a troca pra aveia, com 3 g por porção, estourava o
  //    teto), e a troca fica no frango e na fruta.
  // 2. ≥30 g de proteína (PROTEINA_PISO_POR_REFEICAO): lanche fraco em proteína
  //    descontrola o jantar, o ponto de falha real dela.
  //
  // É a maior refeição de carboidrato do dia: é ela que sustenta o treino.
  {
    mealType: "lanche",
    targetKcal: 500,
    variants: [
      opcao(
        { id: "lanche-1", recomendada: true, dias: [1, 2, 3, 4, 5], label: "Opção 1 · Sanduíche de frango com tomate, e banana", effort: "5-min" },
        [
          // Pão fixo e pelos 100 g da TACO (3,1 g de gordura), não 2× o pão
          // arredondado da lista (2 g cada): o arredondamento por unidade somava
          // 1 g que não existe, e era esse grama que estourava o teto de 5 g.
          livre(
            { name: "Pão francês (2 un, 100g)", qtyG: 100, kcal: 300, proteinG: 8, carbG: 59, fatG: 3, preparation: "Da padaria, ou congelado e 2 min na chapa de manhã. Abre e recheia com o frango e o tomate." },
            [{ item: "Pão francês", qty: 2, unit: "un", category: "carboidrato" }],
          ),
          porcao("frango", 1, `Desfiado do lote, dividido entre os dois pães. ${NO_POTE_COM_GELO}`),
          TOMATE_DO_LANCHE,
          porcao("banana", 1, "Ao natural. Fruta não precisa do gelo."),
        ],
      ),
      opcao(
        { id: "lanche-2", dias: [0, 6], label: "Opção 2 · Cuscuz úmido com frango desfiado e tomate, e banana", effort: "5-min" },
        [
          // Úmido, nunca seco: cuscuz seco frio no pote vira farofa e não desce.
          fixa("cuscuz", 2, {
            name: "Cuscuz de milho úmido (180g cozido)",
            preparation:
              "Hidrata 62 g de flocão com um pouco mais de água que o normal (fica úmido) e sal, 5 min; cuscuzeira 10 min ou micro-ondas 4 min. Mistura o frango e o tomate ainda quente, pra pegar o caldo.",
          }),
          porcao("frango", 1, `Desfiado do lote, misturado no cuscuz. ${EM_CASA_NO_FDS}`),
          TOMATE_DO_LANCHE,
          porcao("banana", 1.5, "Ao natural."),
        ],
      ),
      opcao(
        { id: "lanche-3", label: "Opção 3 · Tapioca dupla com frango, e fruta", effort: "5-min" },
        [
          fixa("tapioca", 2, {
            name: "Tapioca dupla (120g de goma hidratada)",
            preparation: "Duas tapiocas na frigideira quente sem óleo, 1 min de cada lado. Recheia com o frango e dobra.",
          }),
          porcao("frango", 1.5, `Desfiado do lote, de recheio. ${NO_POTE_COM_GELO}`),
          // Melancia de padrão: barata em Aracaju, hidrata no calor, e é a mesma
          // direção da beterraba (nitrato), com efeito pequeno.
          porcao("melancia", 1, "Em cubos num pote fechado, junto do gelo. Cortada dura uns 4 dias na geladeira."),
        ],
      ),
    ],
  },

  // ─── JANTAR RÁPIDO (~620 kcal) ────────────────────────────────────────────
  // Depois do treino. Até 10 min, em cima da marmita de domingo. Sexta e
  // sábado ela costuma jantar fora; o cardápio ainda conta esses dias (sobra vai
  // pro congelador da semana seguinte — faltar comida na quinta custa mais caro
  // que sobrar).
  {
    mealType: "jantar",
    targetKcal: 620,
    variants: [
      opcao(
        // "lote-domingo", não "5-min": é o pote pronto do domingo, e é por essa
        // etiqueta que a tela da marmita sabe que o jantar também vira pote.
        { id: "jantar-1", recomendada: true, dias: [1, 3, 5, 6], label: "Opção 1 · Arroz e frango da marmita com legumes", effort: "lote-domingo" },
        [
          porcao("frango", 2, "Do pote do lote de domingo. 2 min no micro-ondas com uma colher de água por cima, pra não ressecar."),
          porcao("arroz", 1.5),
          livre(
            {
              name: "Legumes do lote — beterraba e quiabo (150g)",
              qtyG: 150, kcal: 55, proteinG: 2, carbG: 12, fatG: 0,
              preparation:
                "A beterraba já sai cozida do lote; o quiabo em rodelas, refogado com alho. Serve legume congelado (cenoura, vagem, brócolis) se for o que tem.",
            },
            [
              { item: "Beterraba", qty: 100, unit: "g", category: "hortifruti" },
              { item: "Quiabo", qty: 50, unit: "g", category: "hortifruti" },
            ],
          ),
          porcao("oleo", 1, "Em fio por cima dos legumes e do arroz, já no prato."),
          OLEO_DO_PREPARO,
        ],
      ),
      opcao(
        // Terça e quinta, decisão dela: sempre a sardinha de lata. Ômega-3
        // barato e o cálcio da espinha. A ¾ de frango completa a proteína.
        { id: "jantar-2", dias: [2, 4], label: "Opção 2 · Macarrão com sardinha, frango e tomate", effort: "5-min" },
        [
          porcao("sardinha-lata", 1),
          porcao("frango", 0.75, "Desfiado do lote, junto na frigideira com a sardinha."),
          // Macarrão FIXO: é o prato. A troca pra tapioca (0 g de proteína)
          // tirava 9 g e deixava o jantar abaixo do piso de 45.
          fixa("macarrao", 1.75, {
            name: "Macarrão cozido (236g)",
            preparation: "Do lote de domingo, já cozido al dente. Esquenta 1 min na frigideira com a sardinha e o molho.",
          }),
          livre(
            { name: "Tomate e cebola acebolados (150g)", qtyG: 150, kcal: 40, proteinG: 1, carbG: 8, fatG: 0, preparation: "Na frigideira junto com a sardinha, 3 min. Limão e coentro no fim." },
            [
              { item: "Tomate", qty: 80, unit: "g", category: "hortifruti" },
              { item: "Cebola", qty: 70, unit: "g", category: "hortifruti" },
              { item: "Limão", qty: 1, unit: "un", category: "hortifruti" },
              { item: "Coentro", qty: 5, unit: "g", category: "hortifruti" },
            ],
          ),
          porcao("oleo", 1, "Em fio por cima, no fim, fora do fogo."),
        ],
      ),
      opcao(
        { id: "jantar-3", dias: [0], label: "Opção 3 · Caldo de domingo com frango e macaxeira", effort: "5-min" },
        [
          porcao("frango", 2, "Desfiado do lote, que acabou de sair da panela."),
          porcao("macaxeira", 1.5, "Do lote: amassa metade com o garfo dentro do caldo, que engrossa sozinho."),
          livre(
            { name: "Cenoura e chuchu cozidos (150g)", qtyG: 150, kcal: 37, proteinG: 1, carbG: 8, fatG: 0, preparation: "Em cubos pequenos, cozinham 5 min no próprio caldo." },
            [
              { item: "Cenoura", qty: 75, unit: "g", category: "hortifruti" },
              { item: "Chuchu", qty: 75, unit: "g", category: "hortifruti" },
              { item: "Cebola", qty: 30, unit: "g", category: "hortifruti" },
              { item: "Alho", qty: 5, unit: "g", category: "hortifruti" },
            ],
          ),
          porcao("oleo", 1, "Em fio por cima do prato, com cheiro-verde."),
          fixa("oleo", 2, {
            name: "Azeite pra panela (2 colheres de chá, 10 ml)",
            preparation: "Vai na panela, não no prato: refoga a cebola e o alho antes da água. Segura o piso de gordura do dia.",
            ondeVai: "panela",
          }),
        ],
      ),
      opcao(
        { id: "jantar-4", label: "Opção 4 · Cuscuz com ovos e frango", effort: "5-min" },
        [
          ovos(1, "Ovos mexidos (3 un, 150g)", "Mexidos em frigideira antiaderente, 2-3 min, enquanto o cuscuz esquenta."),
          porcao("frango", 1.25, "Do pote do lote de domingo, junto no ovo no fim."),
          porcao("cuscuz", 1.5),
          SALADA,
          porcao("manteiga", 1, "No cuscuz quente."),
        ],
      ),
      opcao(
        { id: "jantar-5", label: "Opção 5 · Tapioca dupla com frango e ovo", effort: "5-min" },
        [
          fixa("tapioca", 2, {
            name: "Tapioca dupla (120g de goma hidratada)",
            preparation: "Duas tapiocas na frigideira quente sem óleo, 1 min de cada lado.",
          }),
          porcao("frango", 1.5, "Do pote do lote de domingo, de recheio."),
          ovos(2 / 3, "Ovos mexidos (2 un, 100g)", "Mexidos na mesma frigideira, antes das tapiocas. Vão de recheio com o frango."),
          porcao("manteiga", 1, "Na tapioca quente."),
        ],
      ),
    ],
  },
];

/** Soma da variante 0 de cada refeição: é o que o plano declara em macros. */
function somaDaVariante0(slots: MealSlot[]) {
  const foods = slots.flatMap((s) => s.variants[0]?.foods ?? []);
  return {
    proteinG: foods.reduce((s, f) => s + (f.proteinG ?? 0), 0),
    carbG: foods.reduce((s, f) => s + (f.carbG ?? 0), 0),
    fatG: foods.reduce((s, f) => s + (f.fatG ?? 0), 0),
  };
}

export const INITIAL_PLAN: Omit<MealPlan, "id"> = {
  name: "Plano padrão · emagrecimento (2200 kcal)",
  goal: "deficit",
  kcalDaily: 2200,
  // Macros = soma real da variante 0 (segunda-feira), calculada aqui pra nunca
  // divergir da comida. Histórico: 2026-12-10 cardápio em porções (proteína
  // recalibrada pro alvo dela de 150-160 g, com 165 de tolerância; sem PTS); 2026-11-11 econômico (sem whey,
  // iogurte e patinho); 2026-11-10 carboidrato pro lanche pré-treino.
  ...somaDaVariante0(SLOTS),
  slots: SLOTS,
  defaultMeals: deriveDefaultMeals(SLOTS),
};

// ═══════════════════════════════════════════════════════════════════════════
// PLANOS POR FASE — mesma base de receitas + acréscimos práticos (porções
// inteiras, sem quantidade quebrada). O app escolhe o plano pelo ciclo ativo:
// adaptação/variação → déficit · refinamento/manutenção → manutenção ·
// hipertrofia → superávit leve (fase de crescer o glúteo).
// ═══════════════════════════════════════════════════════════════════════════

type Boost = { foods: MealVariant["foods"]; ingredients: Ingredient[] };

/** Acrescenta foods + ingredients a TODAS as variantes dos slots indicados e
 *  ajusta o targetKcal. Assim, qualquer opção escolhida já vem com o acréscimo. */
function boostSlots(slots: MealSlot[], boostByMeal: Partial<Record<MealSlot["mealType"], Boost>>): MealSlot[] {
  return slots.map((slot) => {
    const boost = boostByMeal[slot.mealType];
    if (!boost) return slot;
    const addKcal = boost.foods.reduce((s, f) => s + f.kcal, 0);
    return {
      ...slot,
      targetKcal: slot.targetKcal + addKcal,
      variants: slot.variants.map((v) => ({
        ...v,
        foods: [...v.foods, ...boost.foods],
        ingredients: [...v.ingredients, ...boost.ingredients],
      })),
    };
  });
}

// Manutenção: +550 kcal sobre a base de 2200, fechando 2750. Recalibrado em
// 2026-09-23 (spec Chun-Li macia): o gasto real dela é 2.600-2.800 — a
// caminhada de 5 km não era diária desde maio, como o app supunha, e o 3000
// anterior (contra 2.900-3.100) seria superávit disfarçado. 2750 fica dentro
// de 5% do gasto médio, que é o que a palavra "manutenção" significa
// (tests/data/meal-plan-coerencia.test.ts). Ela troca pra este plano quando a
// cintura chegar a 88 — a fase de construir glúteo e coxa.
//
// A soma dos quatro acréscimos tem que dar 550 EXATOS — boostSlots soma o mesmo
// valor ao targetKcal do slot e a cada variante dele, e a invariante testada é
// que a soma dos alvos seja o kcalDaily declarado.
const MAINTENANCE_BOOST: Partial<Record<MealSlot["mealType"], Boost>> = {
  cafe: {
    foods: [{ name: "Castanha de caju da fase (27g, um punhado cheio)", qtyG: 27, kcal: 150, proteinG: 5, carbG: 8, fatG: 12, preparation: "Ao natural, junto do café — sem preparo." }],
    ingredients: [{ item: "Castanha de caju", qty: 27, unit: "g", category: "mercearia" }],
  },
  almoco: {
    foods: [{ name: "Arroz & feijão de corda extra da fase (+65g arroz, +65g feijão)", qtyG: 130, kcal: 150, proteinG: 6, carbG: 28, fatG: 1, preparation: "Porção maior dos dois — os dois já saem prontos do lote de domingo." }],
    ingredients: [
      { item: "Arroz", qty: 35, unit: "g", category: "carboidrato" },
      { item: "Feijão de corda (macassar)", qty: 33, unit: "g", category: "carboidrato" },
    ],
  },
  lanche: {
    foods: [{ name: "Macaxeira cozida do lote (80g)", qtyG: 80, kcal: 100, proteinG: 1, carbG: 24, fatG: 0, preparation: "Cozida no domingo, comida fria mesmo — ou 40s no micro-ondas do trabalho." }],
    ingredients: [{ item: "Macaxeira (aipim)", qty: 80, unit: "g", category: "carboidrato" }],
  },
  jantar: {
    foods: [{ name: "Arroz extra da fase (+38g cozido) & azeite (1 cs)", qtyG: 50, kcal: 150, proteinG: 1, carbG: 11, fatG: 11, preparation: "Um pouco mais de arroz e um fio generoso de azeite por cima do prato." }],
    ingredients: [
      { item: "Arroz", qty: 20, unit: "g", category: "carboidrato" },
      { item: "Azeite", qty: 12, unit: "ml", category: "gordura" },
    ],
  },
};

// Superávit leve: +750 kcal sobre a base de 2200, fechando 2950 — acima do teto
// do gasto estimado (2800), que é o que faz a palavra "superávit" ser verdade,
// e só ~150-350 acima dele: superávit grande a 96 kg vira barriga, não glúteo.
//
// O whey do café não é enfeite nem pode ser trocado por outra fonte: o nome
// precisa casar com /whey extra da fase/i em TODA variante do café — é o que
// tests/lib/phase-nutrition.test.ts cobra. Soma dos acréscimos: 750 exatos.
const SURPLUS_BOOST: Partial<Record<MealSlot["mealType"], Boost>> = {
  cafe: {
    foods: [
      { name: "Whey extra da fase (30 g de pó)", qtyG: 30, kcal: 120, proteinG: 24, carbG: 3, fatG: 1, preparation: "Bate junto na vitamina ou dissolve no leite/água." },
      { name: "Castanha de caju da fase (20g)", qtyG: 20, kcal: 110, proteinG: 4, carbG: 6, fatG: 9, preparation: "Ao natural, junto do café." },
    ],
    ingredients: [
      { item: "Whey protein", qty: 30, unit: "g", category: "laticinio" },
      { item: "Castanha de caju", qty: 20, unit: "g", category: "mercearia" },
    ],
  },
  almoco: {
    foods: [{ name: "Arroz & feijão de corda extra da fase (+90g arroz, +100g feijão)", qtyG: 190, kcal: 200, proteinG: 9, carbG: 39, fatG: 1, preparation: "Porção maior dos dois pra sustentar o ganho de glúteo e coxa." }],
    ingredients: [
      { item: "Arroz", qty: 48, unit: "g", category: "carboidrato" },
      { item: "Feijão de corda (macassar)", qty: 50, unit: "g", category: "carboidrato" },
    ],
  },
  lanche: {
    foods: [{ name: "Macaxeira cozida do lote (120g)", qtyG: 120, kcal: 150, proteinG: 1, carbG: 36, fatG: 0, preparation: "Cozida no domingo, comida fria — ou 40s no micro-ondas do trabalho." }],
    ingredients: [{ item: "Macaxeira (aipim)", qty: 120, unit: "g", category: "carboidrato" }],
  },
  jantar: {
    foods: [{ name: "Batata doce extra da fase (80g) & azeite (1 cs)", qtyG: 92, kcal: 170, proteinG: 1, carbG: 16, fatG: 11, preparation: "Cozida ou no vapor, junto com o jantar, com um fio generoso de azeite." }],
    ingredients: [
      { item: "Batata doce", qty: 80, unit: "g", category: "carboidrato" },
      { item: "Azeite", qty: 12, unit: "ml", category: "gordura" },
    ],
  },
};

const MAINTENANCE_SLOTS = boostSlots(SLOTS, MAINTENANCE_BOOST);
const SURPLUS_SLOTS = boostSlots(SLOTS, SURPLUS_BOOST);

export const MAINTENANCE_PLAN: Omit<MealPlan, "id"> = {
  name: "Plano · manutenção (2750 kcal)",
  goal: "manutencao",
  kcalDaily: 2750,
  // Macros = soma real da variante 0 com o boost, calculada (era literal e
  // ficaria velha a cada mudança da base). A gordura não é sobra de conta:
  // abaixo de ~20% das kcal ela derruba testosterona, e é a testosterona que
  // sustenta metade dos objetivos desta fase (ver a frente 2).
  ...somaDaVariante0(MAINTENANCE_SLOTS),
  slots: MAINTENANCE_SLOTS,
  defaultMeals: deriveDefaultMeals(MAINTENANCE_SLOTS),
};

export const SURPLUS_PLAN: Omit<MealPlan, "id"> = {
  name: "Plano · superávit leve (2950 kcal)",
  goal: "superavit",
  kcalDaily: 2950,
  // Macros = soma real da variante 0 com o boost, calculada.
  ...somaDaVariante0(SURPLUS_SLOTS),
  slots: SURPLUS_SLOTS,
  defaultMeals: deriveDefaultMeals(SURPLUS_SLOTS),
};

export const ALL_MEAL_PLANS: Omit<MealPlan, "id">[] = [INITIAL_PLAN, MAINTENANCE_PLAN, SURPLUS_PLAN];
