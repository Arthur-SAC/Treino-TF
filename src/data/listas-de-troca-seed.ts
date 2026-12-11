// Itens das listas de troca (valores de 1 porção). Os números do alimento que o
// cardápio já usa (src/data/meal-plan-seed.ts) foram escalados da linha dele;
// onde o cardápio não tem o alimento, vem da TACO (Tabela Brasileira de
// Composição de Alimentos) — marcado "TACO" em cada comentário. A gramagem é
// que se ajusta à referência do grupo, nunca o contrário.
// Sem soja texturizada, whey ou iogurte (decisão dela); sardinha sempre de lata.
import type { ItemDeTroca } from "../lib/listas-de-troca";

export const LISTAS_DE_TROCA: readonly ItemDeTroca[] = [
  // ---- Proteína magra (ref. 120 kcal / 21 g) ----
  {
    // Plano: frango grelhado 130 g = 215 kcal / 41 g (peito) -> 70 g.
    // Gordura pela TACO, não pela linha do plano: peito sem pele grelhado (2,5 g
    // por 100 g) ou cozido (3,2 g) dá 1,8-2,2 g em 70 g. Os 3 g escalados do
    // plano antigo eram arredondamento pra cima, e esse grama a mais era o que
    // fazia o sanduíche do lanche (2 pães + frango) estourar o teto de 5 g.
    id: "frango", grupo: "proteina-magra", nome: "Frango grelhado ou desfiado", gramas: 70,
    medida: "1 filé pequeno, ou 3 colheres de sopa cheias de desfiado",
    kcal: 116, proteinG: 22, carbG: 0, fatG: 2,
    preparation: "A grama é depois de pronto. Do lote de domingo: esquenta 1 min, ou come frio por cima da comida.",
    ingrediente: { item: "Peito de frango", qty: 95, unit: "g", category: "proteina" },
  },
  {
    // TACO: atum em conserva ao natural (~118 kcal/26 g por 100 g). 90 g, não 80,
    // porque 80 g ficam abaixo de -15% das kcal da referência.
    id: "atum-agua", grupo: "proteina-magra", nome: "Atum em água (lata)", gramas: 90,
    medida: "1 lata pequena escorrida (cerca de 3 colheres de sopa cheias)",
    kcal: 106, proteinG: 23, carbG: 0, fatG: 1,
    preparation: "Escorre bem a água. Mistura com limão, tomate e cebola, ou recheia o pão. No máximo 3 vezes na semana.",
    ingrediente: { item: "Atum em água (lata)", qty: 90, unit: "g", category: "proteina" },
    maxPorSemana: 3,
  },
  // ---- Proteína gorda (ref. 200 kcal / 20 g) ----
  {
    // Plano: ovos 3 un = 216 kcal / 19 g.
    id: "ovos", grupo: "proteina-gorda", nome: "Ovos", gramas: 150, medida: "3 unidades",
    kcal: 216, proteinG: 19, carbG: 1, fatG: 15,
    preparation: "Cozidos (10 min na água fervendo) ou mexidos em frigideira antiaderente, sem óleo extra.",
    ingrediente: { item: "Ovos", qty: 3, unit: "un", category: "proteina" },
  },
  {
    // Plano: sardinha em óleo, 1 lata escorrida ~84 g = 177 kcal / 21 g.
    id: "sardinha-lata", grupo: "proteina-gorda", nome: "Sardinha de lata escorrida", gramas: 84,
    medida: "1 lata escorrida",
    kcal: 177, proteinG: 21, carbG: 0, fatG: 10,
    preparation: "A grama é depois de escorrer. Escorre bem o óleo, esquenta 2 min com cebola e tomate, limão no fim. Sem sal: a lata já tem.",
    ingrediente: { item: "Sardinha em óleo (lata)", qty: 1, unit: "un", category: "proteina" },
  },
  {
    // Plano: acém moído 80 g refogado = 172 kcal / 21 g -> 85 g dá ~200 kcal sem passar da proteína.
    id: "acem", grupo: "proteina-gorda", nome: "Acém moído refogado", gramas: 85,
    medida: "3 colheres de sopa cheias",
    kcal: 183, proteinG: 22, carbG: 0, fatG: 11,
    preparation: "A grama é depois de refogado (cerca de {cru} g crus). Alho, cebola e molho de tomate, fogo alto até a água secar.",
    ingrediente: { item: "Carne moída de acém", qty: 112, unit: "g", category: "proteina" },
  },
  // ---- Carboidrato (ref. 140 kcal / 3 g) ----
  {
    // Plano: arroz 110 g = 120 kcal -> 120 g para chegar na faixa.
    id: "arroz", grupo: "carbo", nome: "Arroz cozido", gramas: 120, medida: "4 colheres de sopa cheias",
    kcal: 131, proteinG: 2, carbG: 27, fatG: 0,
    preparation: "Do lote de domingo. Esquenta com um fio de água, tampado.",
    ingrediente: { item: "Arroz", qty: 55, unit: "g", category: "carboidrato" },
  },
  {
    // Plano: cuscuz 100 g cozido = 154 kcal; 90 g para a referência.
    id: "cuscuz", grupo: "carbo", nome: "Cuscuz de milho cozido", gramas: 90, medida: "1 fatia média",
    kcal: 139, proteinG: 4, carbG: 29, fatG: 1,
    preparation: "Hidrata cerca de {cru} g de flocão com água morna e sal, 5 min. Cuscuzeira 10 min, ou micro-ondas 3-4 min.",
    ingrediente: { item: "Flocão de milho (cuscuz)", qty: 31, unit: "g", category: "carboidrato" },
  },
  {
    // Plano: macaxeira cozida 100 g = 125 kcal -> 110 g.
    id: "macaxeira", grupo: "carbo", nome: "Macaxeira cozida", gramas: 110, medida: "2 pedaços médios",
    kcal: 138, proteinG: 1, carbG: 33, fatG: 0,
    preparation: "Cozinha em água com sal 20-25 min, até o garfo entrar fácil. Tira o fio do meio.",
    ingrediente: { item: "Macaxeira (aipim)", qty: 110, unit: "g", category: "carboidrato" },
  },
  {
    // TACO: batata-doce cozida 77 kcal/100 g. 180 g (150 g ficam abaixo da faixa).
    id: "batata-doce", grupo: "carbo", nome: "Batata-doce cozida", gramas: 180, medida: "1 unidade média",
    kcal: 139, proteinG: 1, carbG: 33, fatG: 0,
    preparation: "Cozida com casca em água ou no vapor, 20 min. Descasca quente.",
    ingrediente: { item: "Batata doce", qty: 180, unit: "g", category: "carboidrato" },
  },
  {
    // Plano: pão francês 1 un (50 g) = 150 kcal / 5 g.
    id: "pao-frances", grupo: "carbo", nome: "Pão francês", gramas: 50, medida: "1 unidade",
    kcal: 150, proteinG: 5, carbG: 29, fatG: 2,
    preparation: "Abre e recheia. Na chapa 1 min, se quiser quente.",
    ingrediente: { item: "Pão francês", qty: 1, unit: "un", category: "carboidrato" },
  },
  {
    // TACO: goma de tapioca hidratada ~240 kcal/100 g. 60 g, não 40.
    id: "tapioca", grupo: "carbo", nome: "Goma de tapioca hidratada", gramas: 60, medida: "3 colheres de sopa",
    kcal: 144, proteinG: 0, carbG: 36, fatG: 0,
    preparation: "Espalha a goma na frigideira quente sem óleo, 1 min de cada lado. Recheia com o ovo ou o frango.",
    ingrediente: { item: "Goma de tapioca", qty: 40, unit: "g", category: "carboidrato" },
  },
  {
    // TACO: macarrão cozido ~102 kcal/100 g.
    id: "macarrao", grupo: "carbo", nome: "Macarrão cozido", gramas: 135, medida: "5 colheres de sopa",
    kcal: 138, proteinG: 5, carbG: 27, fatG: 1,
    preparation: "Cozinha em água com sal até ficar al dente, escorre. Molho de tomate caseiro por cima.",
    ingrediente: { item: "Macarrão", qty: 60, unit: "g", category: "carboidrato" },
  },
  {
    // TACO: aveia em flocos ~394 kcal/100 g (peso seco).
    id: "aveia", grupo: "carbo", nome: "Aveia em flocos (seca)", gramas: 35, medida: "3 colheres de sopa",
    kcal: 138, proteinG: 5, carbG: 23, fatG: 3,
    preparation: "Cozinha com água, 3 min mexendo, ou deixa de molho na noite anterior. Fruta por cima.",
    ingrediente: { item: "Aveia em flocos", qty: 35, unit: "g", category: "carboidrato" },
  },
  // ---- Gordura (ref. 45 kcal) ----
  {
    // Azeite ~884 kcal/100 g, densidade ~0,91: 5 ml = 40 kcal. O id continua "oleo":
    // histórico e trocas já gravadas apontam pra ele. `gramas` guarda ML aqui, como o
    // cardápio faz em qtyG (ingrediente.unit = "ml"); trocarLinha escreve "ml" no nome.
    id: "oleo", grupo: "gordura", nome: "Azeite de oliva", gramas: 5, medida: "1 colher de chá rasa (5 ml)",
    kcal: 40, proteinG: 0, carbG: 0, fatG: 5,
    preparation: "Um fio por cima da comida pronta, com limão.",
    ingrediente: { item: "Azeite", qty: 5, unit: "ml", category: "gordura" },
  },
  {
    // TACO: manteiga com sal ~726 kcal/100 g. 6 g, não 5.
    id: "manteiga", grupo: "gordura", nome: "Manteiga", gramas: 6, medida: "1 colher de chá cheia",
    kcal: 44, proteinG: 0, carbG: 0, fatG: 5,
    preparation: "Na comida quente, para derreter. Ou passa no pão.",
    ingrediente: { item: "Manteiga", qty: 6, unit: "g", category: "gordura" },
  },
  {
    // TACO: amendoim torrado ~606 kcal/100 g.
    id: "amendoim", grupo: "gordura", nome: "Amendoim torrado", gramas: 8, medida: "1 colher de sopa bem rasa",
    kcal: 48, proteinG: 2, carbG: 2, fatG: 4,
    preparation: "Ao natural, sem sal se achar. Pode amassar por cima da fruta.",
    ingrediente: { item: "Amendoim", qty: 8, unit: "g", category: "gordura" },
  },
  {
    // Plano: 2 castanhas-do-pará = 8 g, 53 kcal. 7 g (46 kcal) é o que cabe a -15% de 45;
    // TACO: ~643 kcal/100 g. Duas é o teto diário por causa do selênio.
    id: "castanha-para", grupo: "gordura", nome: "Castanha-do-pará", gramas: 7, medida: "2 unidades pequenas",
    kcal: 46, proteinG: 1, carbG: 1, fatG: 5,
    preparation: "Ao natural. No máximo 2 por dia: é o teto seguro de selênio.",
    ingrediente: { item: "Castanha-do-pará", qty: 2, unit: "un", category: "mercearia" },
  },
  // ---- Fruta (ref. 60 kcal / 1 g) ----
  {
    // Plano: banana média 120 g = 100 kcal.
    id: "banana", grupo: "fruta", nome: "Banana", gramas: 70, medida: "1 unidade pequena",
    kcal: 58, proteinG: 1, carbG: 14, fatG: 0,
    preparation: "Ao natural.",
    ingrediente: { item: "Banana", qty: 1, unit: "un", category: "hortifruti" },
  },
  {
    // TACO: goiaba vermelha ~54 kcal/100 g.
    id: "goiaba", grupo: "fruta", nome: "Goiaba", gramas: 120, medida: "1 unidade média",
    kcal: 65, proteinG: 1, carbG: 16, fatG: 0,
    preparation: "Inteira, com casca lavada. Tem vitamina C, que ajuda a absorver o ferro do feijão.",
    ingrediente: { item: "Goiaba", qty: 120, unit: "g", category: "hortifruti" },
  },
  {
    // TACO: mamão papaia ~40 kcal/100 g. 160 g, não 170 (ficaria no limite de cima).
    id: "mamao", grupo: "fruta", nome: "Mamão", gramas: 160, medida: "1 fatia média",
    kcal: 64, proteinG: 1, carbG: 17, fatG: 0,
    preparation: "Sem casca nem sementes, ao natural.",
    ingrediente: { item: "Mamão", qty: 160, unit: "g", category: "hortifruti" },
  },
  {
    // Plano: melancia 250 g = 75 kcal -> 200 g (250 g passa de +15%).
    id: "melancia", grupo: "fruta", nome: "Melancia (sem casca)", gramas: 200, medida: "1 fatia grande",
    kcal: 60, proteinG: 1, carbG: 15, fatG: 0,
    preparation: "Gelada, ao natural. Boa pra hidratar no calor.",
    ingrediente: { item: "Melancia", qty: 200, unit: "g", category: "hortifruti" },
  },
  {
    // TACO: manga palmer ~72 kcal/100 g. 80 g, não 100 (fica acima da faixa).
    id: "manga", grupo: "fruta", nome: "Manga", gramas: 80, medida: "1/2 unidade pequena",
    kcal: 58, proteinG: 0, carbG: 15, fatG: 0,
    preparation: "Sem casca e sem o caroço, ao natural.",
    ingrediente: { item: "Manga", qty: 80, unit: "g", category: "hortifruti" },
  },
  {
    // TACO: laranja-pera ~37 kcal/100 g.
    id: "laranja", grupo: "fruta", nome: "Laranja", gramas: 150, medida: "1 unidade média",
    kcal: 56, proteinG: 1, carbG: 14, fatG: 0,
    preparation: "Em gomos, ou suco na hora sem coar e sem açúcar.",
    ingrediente: { item: "Laranja", qty: 1, unit: "un", category: "hortifruti" },
  },
  {
    // TACO: acerola ~33 kcal/100 g. A porção cresce para 180 g: 100 g dão só ~33 kcal.
    id: "acerola", grupo: "fruta", nome: "Acerola", gramas: 180, medida: "1 xícara e meia",
    kcal: 59, proteinG: 2, carbG: 14, fatG: 0,
    preparation: "Lavada, ao natural, ou batida com água sem açúcar. Muita vitamina C.",
    ingrediente: { item: "Acerola", qty: 180, unit: "g", category: "hortifruti" },
  },
];
