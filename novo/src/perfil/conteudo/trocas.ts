import type { AlimentoDeTroca, GrupoDeTroca, Id } from "@/catalogo/tipos";

// Listas de troca (correção do objetivo, lote 5; OBJETIVO §9: "pra não enjoar"). Em cada refeição, um alimento do
// cardápio troca por outro do mesmo grupo, com a grama já feita na tela: nunca "multiplique". É só consulta: o cardápio
// salvo e a lista de compras não mudam (a troca entra na compra da semana se ela comprar o alimento por conta).
//
// Como as porções foram feitas (do zero, pela TACO 4ª ed., NEPA/UNICAMP, por 100 g cru, sem herdar do app antigo):
// - cada alimento, na sua `gramas` crua, entrega UMA porção do grupo: as kcal e o macro principal do grupo (a proteína
//   nas carnes e no feijão; o carboidrato no arroz, nas frutas e nos legumes) ficam dentro da tolerância do grupo;
// - kcal, proteína e carboidrato da porção saem da tabela aqui embaixo × gramas (não são digitados): o teste
//   (tests/perfil/conteudo/trocas.test.ts) confere a tabela e refaz o dia com cada troca;
// - a troca só aparece na refeição se o dia continuar com proteína ≥ 150 g e kcal ≤ o teto da fase (metas.trocas do
//   perfil, de PROTEINA_G e KCAL_DIA_POR_FASE). Na carne, a proteína é a mesma e as kcal variam mais (±15%): o acém tem
//   mais gordura que o frango, então nos dias que já estão perto de 2.200 a troca pelo acém não aparece;
// - peso pronto: o de produto vem do `Produto.pronto` (comida.ts); o dos outros, pela mesma razão das kcal da TACO (cru ÷
//   cozido), menos músculo (0,65, rendimento da carne cozida longa), batata-doce e inhame (cozidos em água, o peso quase não muda: fator 1) e feijão preto e de corda
//   (escorridos, a mesma referência do carioca, 2,5);
// - fica de fora: ovos e sardinha (nada barato tem as mesmas kcal e a mesma proteína), azeite (é o único óleo da casa) e
//   tomate (volume e molho, não porção).

/** kcal, proteína e carboidrato por 100 g cru (TACO 4ª ed.). */
const TACO = {
  arroz: [358, 7.2, 78.8], // arroz tipo 1, cru
  flocao: [351, 7.2, 79.1], // farinha de milho amarela (flocão)
  mandioca: [151, 1.1, 36.2], // mandioca crua
  macarrao: [371, 10, 77.9], // macarrão de trigo, cru
  batataDoce: [118, 1.3, 28.2], // batata-doce crua
  inhame: [97, 2.1, 23.2], // inhame cru
  frango: [119, 21.5, 0], // peito sem pele, cru
  acem: [137, 19.4, 0], // acém moído, cru
  coxa: [120, 17.8, 0], // coxa de frango sem pele, crua
  musculo: [142, 21.6, 0], // músculo bovino sem gordura, cru
  feijao: [329, 20, 61.2], // feijão carioca, cru
  feijaoPreto: [324, 21.3, 58.8], // feijão preto, cru
  feijaoCorda: [339, 20.2, 61.2], // feijão fradinho (de corda), cru
  banana: [98, 1.3, 26], // banana-prata
  laranja: [37, 1, 8.9], // laranja-pera
  maca: [56, 0.3, 15.2], // maçã fuji com casca
  mamao: [45, 0.8, 11.6], // mamão formosa
  manga: [72, 0.4, 19.4], // manga palmer
  abacaxi: [48, 0.9, 12.3], // abacaxi
  melancia: [33, 0.9, 8.1], // melancia
  cenoura: [34, 1.3, 7.7], // cenoura crua
  jerimum: [39, 1.7, 8.4], // abóbora cabotiá crua
  chuchu: [17, 0.7, 4.1], // chuchu cru
} as const satisfies Record<string, readonly [number, number, number]>;
export const TABELA_TROCAS = TACO;

const umaCasa = (n: number) => Math.round(n * 10) / 10;
const valores = (taco: keyof typeof TACO, gramas: number) => {
  const [kcal, proteina, carboidrato] = TACO[taco];
  return { gramas, kcal: umaCasa((kcal * gramas) / 100), proteina: umaCasa((proteina * gramas) / 100), carboidrato: umaCasa((carboidrato * gramas) / 100) };
};
/** Alimento que é produto do cardápio (o nome e o peso pronto vêm do produto). */
const doCardapio = (produto: Id, taco: keyof typeof TACO, gramas: number): AlimentoDeTroca => ({ produto, ...valores(taco, gramas) });
/** Alimento só da troca: o nome e, se muda no preparo, o peso pronto ÷ cru. */
const deFora = (nome: string, taco: keyof typeof TACO, gramas: number, pronto?: [fator: number, estado: string]): AlimentoDeTroca => ({
  nome, ...valores(taco, gramas), ...(pronto ? { pronto: { fator: pronto[0], estado: pronto[1] } } : {}),
});

// Pratos montados: o alimento é a massa ou o recheio, e trocar mudaria o prato (cuscuz recheado, pizza de flocão,
// escondidinho, hambúrguer, tacos, bolonhesa, parmegiana empanada, panqueca, sobremesas). Nenhum grupo troca neles.
const MONTADOS: Id[] = [
  "cafe-frango", "cafe-panqueca", "pizza-frigideira", "cuscuz-recheado", "escondidinho", "hamburguer", "tacos", "bolonhesa", "parmegiana",
  "torta-maca", "banana-chocolate", "pudim", "bolo-banana",
];

export const TROCAS_COMIDA: GrupoDeTroca[] = [
  {
    // Porção = 50 g de arroz cru (~180 kcal, ~40 g de carboidrato). A proteína cai até ~2 g por porção na macaxeira e
    // na batata-doce: a conta do dia decide se cabe.
    id: "carboidrato", nome: "Trocas de carboidrato", macro: "carboidrato",
    porcao: { kcal: 180, macro: 40 }, tolerancia: { kcal: 0.1, macro: 0.1 },
    alimentos: [
      doCardapio("arroz", "arroz", 50),
      doCardapio("flocao", "flocao", 51),
      doCardapio("mandioca", "mandioca", 119),
      deFora("Batata-doce", "batataDoce", 153, [1, "cozida"]),
      deFora("Inhame", "inhame", 186, [1, "cozido"]),
      doCardapio("macarrao", "macarrao", 48),
    ],
    foraDe: MONTADOS,
  },
  {
    // Porção = 21,5 g de proteína (100 g de peito de frango cru). As kcal vão de 119 (frango) a 152 (acém).
    id: "carne", nome: "Trocas de carne", macro: "proteina",
    porcao: { kcal: 135, macro: 21.5 }, tolerancia: { kcal: 0.15, macro: 0.05 },
    alimentos: [
      doCardapio("frango", "frango", 100),
      doCardapio("acem", "acem", 111),
      deFora("Coxa de frango sem pele", "coxa", 121, [0.72, "cozida"]),
      // Músculo vai na pressão e perde mais água que o frango grelhado: 0,65 é o rendimento de carne cozida longa (a razão das
      // kcal da TACO, 142/194, daria 0,73). A primeira vez ela confere com a balança, como os outros.
      deFora("Músculo bovino", "musculo", 100, [0.65, "cozido"]),
    ],
    foraDe: MONTADOS,
  },
  {
    // Porção = 50 g de feijão carioca cru (~165 kcal, 10 g de proteína). O de corda é o do Nordeste, e o mais barato.
    id: "feijao", nome: "Trocas de feijão", macro: "proteina",
    porcao: { kcal: 165, macro: 10 }, tolerancia: { kcal: 0.1, macro: 0.1 },
    alimentos: [
      doCardapio("feijao", "feijao", 50),
      deFora("Feijão preto", "feijaoPreto", 51, [2.5, "cozido, escorrido"]),
      deFora("Feijão-de-corda", "feijaoCorda", 49, [2.5, "cozido, escorrido"]),
    ],
    foraDe: MONTADOS,
  },
  {
    // Porção = 100 g de banana-prata sem casca (~100 kcal, ~25 g de carboidrato). A grama é da parte que se come.
    id: "fruta", nome: "Trocas de fruta", macro: "carboidrato",
    porcao: { kcal: 100, macro: 25 }, tolerancia: { kcal: 0.1, macro: 0.1 }, nota: "Peso só da polpa, sem casca e sem caroço.",
    alimentos: [
      doCardapio("banana", "banana", 100),
      doCardapio("laranja", "laranja", 270),
      doCardapio("maca", "maca", 175),
      deFora("Mamão", "mamao", 220),
      deFora("Manga", "manga", 138),
      deFora("Abacaxi", "abacaxi", 206),
      deFora("Melancia", "melancia", 300),
    ],
    foraDe: MONTADOS,
  },
  {
    // Porção = 100 g de cenoura crua (~34 kcal, ~8 g de carboidrato): o volume do prato, sem mexer na conta.
    id: "legume", nome: "Trocas de legume", macro: "carboidrato",
    porcao: { kcal: 34, macro: 8 }, tolerancia: { kcal: 0.1, macro: 0.1 },
    alimentos: [
      doCardapio("cenoura", "cenoura", 100),
      deFora("Jerimum (abóbora)", "jerimum", 90, [0.8, "cozido"]),
      deFora("Chuchu", "chuchu", 200, [0.9, "cozido"]),
    ],
    foraDe: MONTADOS,
  },
];
