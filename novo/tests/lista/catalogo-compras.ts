import { PERFIL } from "@perfil";
import type { Catalogo, Produto } from "@/catalogo/tipos";
import type { AncoraFimDeSemana } from "@/rotina/fim-de-semana";

// Catálogo de mentira pra testar a derivação de compras: ids e números inventados, nada do perfil dela.
// O atributo de comida é o do perfil em uso (o exemplo, no projeto "motor").
export const COMIDA = PERFIL.atributoComida;

/** A 2026-W51 é A; a W52, B; a W53, A; a 2027-W01, B (rodízio anda a cada 2 semanas). */
export const ANCORA: AncoraFimDeSemana = { referenciaA: "2026-W51", trocas: {} };

const alimento = (id: string, precoRef: number, unidade: string, extra: Partial<Produto> = {}): Produto => ({
  id, nome: `Alimento ${id}`, lugar: "mercado", precoRef, unidade, atributo: COMIDA, ...extra,
});

export function catalogoCompras(): Catalogo {
  return {
    fases: [
      // A ordem dos atributos decide a ordem dos grupos depois do de comida; "colecao" fica fora da fase.
      { id: "fase-x", nome: "Fase X", descricao: "Com cardápio.", atributos: ["aroma", COMIDA, "brilho"], itens: [], criteriosSaida: [] },
      { id: "fase-y", nome: "Fase Y", descricao: "Sem cardápio.", atributos: [COMIDA], itens: [], criteriosSaida: [] },
    ],
    atributos: [],
    itens: [],
    exercicios: [],
    treinos: [],
    medidas: [],
    instrucoes: {},
    produtos: [
      alimento("cevada", 30, "kg"),
      alimento("quinoa", 40, "kg"),
      alimento("milho-lata", 4.5, "lata 200 g", { embalagemG: 200 }),
      alimento("fuba", 5, "kg"),
      alimento("tortilha", 11, "pacote 320 g", { embalagemG: 320 }),
      alimento("oleo-girassol", 9, "garrafa 900 ml", { embalagemG: 900, duraDias: 60 }),
      alimento("chia", 50, "kg"), // comida fora de receita servida na semana: nunca entra só por ser do atributo
      // Cuidado: entra pelo atributo ativo na fase, com reposição por duraDias; sem duraDias é compra única.
      { id: "filtro-uv", nome: "Filtro", lugar: "farmacia", precoRef: 40, unidade: "frasco", atributo: "brilho", duraDias: 45 },
      { id: "gel-limpeza", nome: "Gel", lugar: "farmacia", precoRef: 18, unidade: "frasco", atributo: "brilho", duraDias: 90 },
      { id: "serum-noite", nome: "Sérum", lugar: "farmacia", precoRef: 52, unidade: "tubo", atributo: "brilho", duraDias: 120 },
      { id: "oleo-capilar", nome: "Óleo", lugar: "mercado", precoRef: 23, unidade: "pote", atributo: "aroma", duraDias: 60 },
      { id: "lenco-seda", nome: "Lenço", lugar: "online", precoRef: 31, unidade: "unidade", atributo: "aroma" },
      { id: "vela-rara", nome: "Vela", lugar: "online", precoRef: 70, unidade: "unidade", atributo: "colecao" },
    ],
    receitas: [
      {
        id: "bowl-cevada", nome: "Bowl de cevada", porcoes: 1,
        ingredientes: [{ produto: "cevada", gramas: 110 }, { produto: "quinoa", gramas: 50 }, { produto: "oleo-girassol", gramas: 8 }],
        passos: ["Cozinhe."], kcalPorcao: 600, proteinaPorcao: 30,
      },
      { id: "creme-milho", nome: "Creme de milho", porcoes: 1, ingredientes: [{ produto: "milho-lata", gramas: 70 }], passos: ["Bata."], kcalPorcao: 90, proteinaPorcao: 2 },
      {
        id: "torta-milho", nome: "Torta de milho", porcoes: 2,
        ingredientes: [{ produto: "fuba", gramas: 180 }, { produto: "milho-lata", gramas: 100 }],
        passos: ["Asse."], kcalPorcao: 400, proteinaPorcao: 12,
      },
      { id: "wrap-milho", nome: "Wrap", porcoes: 2, ingredientes: [{ produto: "tortilha", gramas: 160 }], passos: ["Enrole."], kcalPorcao: 300, proteinaPorcao: 10 },
      { id: "pudim-chia", nome: "Pudim", porcoes: 3, ingredientes: [{ produto: "chia", gramas: 100 }], passos: ["Gele."], kcalPorcao: 150, proteinaPorcao: 5 },
    ],
    cardapios: [
      {
        fase: "fase-x",
        refeicoes: [
          { id: "almoco-x", momento: "almoco", dias: [1, 2, 3, 4, 5], porcoes: 1, receita: "bowl-cevada" },
          { id: "lanche-x", momento: "lanche", dias: [2, 4, 6], porcoes: 1, receita: "creme-milho" },
          { id: "jantar-x", momento: "jantar", dias: [0, 1, 2, 3, 4], porcoes: 1, receita: "bowl-cevada" },
          { id: "jantar-sab-a", momento: "jantar", dias: [6], porcoes: 1, receita: "bowl-cevada", fimDeSemana: "A" },
          { id: "jantar-sab-b", momento: "jantar", dias: [6], porcoes: 2, rodizio: ["torta-milho", "wrap-milho"], fimDeSemana: "B" },
          { id: "ceia-x", momento: "sobremesa", dias: [], porcoes: 1, receita: "pudim-chia" },
        ],
      },
    ],
    areas: [],
    murais: [],
  };
}
