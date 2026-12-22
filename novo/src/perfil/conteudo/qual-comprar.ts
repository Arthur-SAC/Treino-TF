import type { Id } from "@/catalogo/tipos";

// O que comprar de cada produto (`Produto.compra`), visível na linha da Compras e na tela do produto (2026-12-22).
// Antes, a marca morava só no texto da instrução, que a Compras não abria: ela foi comprar e a lista dizia só
// "Protetor de rosto · ~R$ 38", sem dizer qual. Aqui fica a referência de cada um; as alternativas, o que conferir no
// rótulo e o porquê continuam na instrução do produto (a tela que a linha da Compras abre).
//
// - Neutro como o nome (o validador confere com `expoe`): nada que diga pra que serve a peça.
// - Tudo o que não é de mercado tem a sua, e tudo o que tem instrução também (teste em tests/perfil/qual-comprar.test.ts).
// - Preços conferidos em vitrine em 2026-12-22 (Drogasil, Drogaria Raia, Pague Menos, Buscapé): whey 100% de 900 g
//   R$ 150–160 (Max Titanium e Dark Lab, os dois com 21 g de proteína em 30 g); creatina Max Titanium 300 g R$ 45–70;
//   D3 10.000 UI Biolab caixa com 8 R$ 26 (a de 30 cápsulas sai R$ 80–128).
export const QUAL_COMPRAR: Record<Id, string> = {
  // Suplementos
  whey: "Max Titanium 100% Whey ou Dark Lab Whey 100%, 900 g: o mais barato no dia",
  creatina: "Max Titanium Creatine, 300 g (creatina pura)",
  "vitamina-d": "D3 10.000 UI Biolab, caixa com 8 cápsulas",
  // Pele
  protetor: "Anasol FPS 50 toque seco, 60 g",
  "protetor-corpo": "Anasol corporal FPS 50 oil free, 200 ml",
  "sabonete-rosto": "Principia GL-01, 350 g",
  "hidratante-corpo": "Wever loção 10% ureia, 500 g",
  desodorante: "Roll-on sem álcool, Nivea ou Dove",
  niacinamida: "Principia NC-10, 30 ml",
  adapaleno: "Adapaleno 0,1% gel genérico, 30 g (com receita)",
  // Pelos
  aparador: "Philips OneBlade QP1924 (ou QP2824 com pente de corpo)",
  "creme-depilatorio": "Depi Roll creme corporal, 100 g",
  // Cabelo
  "shampoo-anticaspa": "Cetoconazol 2% shampoo genérico, 100 ml",
  shampoo: "Novex, Seda ou Elseve pra cacheados, o frasco maior",
  "mascara-cabelo": "Novex Meus Cachos creme de tratamento, 1 kg",
  finalizador: "Salon Line #todecacho Mix Verde, 550 g",
  "touca-cetim": "Touca de cetim dupla face, elástico largo, vermelha, vinho ou preta",
  // Estilo
  "roupa-casa": "Kit 5 de algodão, cintura alta, pela medida do quadril",
  "perfume-dia": "Natura Tododia Algodão body splash, 200 ml",
  argola: "Argola de aço inox dourada, 2 a 3 cm",
  "perfume-noite": "Lattafa Khamrah, 100 ml",
  calca: "Calça reta de cintura alta, viscose ou linho, pela medida do quadril",
  "peca-roupa": "Camiseta de algodão, corte reto, numa cor da paleta",
  "peca-extra": "A descrita na tela do produto, forro de algodão",
  "short-casa": "Short de viscose, elástico largo, no meio da coxa",
};
