import type { Area, Cardapio, Mural, Produto, Receita } from "@/catalogo/tipos";

// PROVISÓRIO até a E6. Preços estimados, conferir no mercado.
// A E6 troca este arquivo pelo cardápio de verdade (fatias em perfil/conteudo/). Até lá:
// - gramas da receita = panela inteira, crua; kcal e proteína por porção saem dessas gramas pela tabela TACO
//   (aproximada; as contas estão no relatório da E5 Task 1 e conferidas em novo/tests/perfil/lista.test.ts);
// - café e almoço todo dia e lanche de segunda a sexta (o pré-treino da rotina), com gramas pra todo dia ficar entre
//   2.000 e 2.400 kcal e proteína ≥ 150 g; a sexta, sem jantar, fica abaixo de 2.000 de propósito: a noite é livre e
//   a refeição de fora não entra na lista (correção 1 da E5 Task 1; teste de piso em novo/tests/perfil/lista.test.ts);
// - sem whey, sem iogurte e sem proteína de soja; sexta à noite sem jantar.

const TODO = [0, 1, 2, 3, 4, 5, 6];
const VESPERA = [0, 1, 2, 3, 4]; // véspera de dia útil: sexta à noite é livre

const comida = (id: string, nome: string, precoRef: number, unidade: string, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "mercado", precoRef, unidade, atributo: "comida", ...extra,
});

export const PRODUTOS: Produto[] = [
  comida("frango", "Peito de frango", 22, "kg"),
  comida("arroz", "Arroz", 6, "kg"),
  comida("feijao", "Feijão carioca", 8, "kg"),
  comida("flocao", "Flocão de milho", 3.5, "pacote 500 g", { embalagemG: 500 }),
  comida("ovos", "Ovos", 12, "dúzia", { embalagemG: 600 }),
  comida("tomate", "Tomate", 7, "kg"),
  comida("mussarela", "Mussarela", 40, "kg"),
  // 460 g na garrafa e ~55 g por semana: acaba em ~8 semanas (pre-flight F20)
  comida("azeite", "Azeite", 30, "garrafa 500 ml", { embalagemG: 460, duraDias: 56 }),
  // Cuidado: preços do objetivo §6
  { id: "protetor", nome: "Protetor FPS 50 toque seco", lugar: "farmacia", precoRef: 35, unidade: "frasco", atributo: "pele", duraDias: 60 },
  { id: "sabonete-facial", nome: "Sabonete facial gel", lugar: "farmacia", precoRef: 25, unidade: "frasco", atributo: "pele", duraDias: 60 },
  // O objetivo põe este no N2 de Pele; hoje entra pela área na 1ª semana. A E6 amarra ao nível (pre-flight F35).
  { id: "adapaleno", nome: "Gel facial noturno 0,1%", lugar: "farmacia", precoRef: 45, unidade: "tubo", atributo: "pele", duraDias: 75 },
  { id: "gelatina-cacho", nome: "Gelatina de cacho 550 g", lugar: "mercado", precoRef: 26, unidade: "pote", atributo: "cabelo", duraDias: 60 },
  { id: "touca-cetim", nome: "Touca de cetim", lugar: "online", precoRef: 25, unidade: "unidade", atributo: "cabelo" },
];

// kcal e proteína por porção (TACO, por 100 g cru): frango 119 / 21,5; arroz 358 / 7,2; feijão 329 / 20;
// azeite 884 / 0; flocão 351 / 7,2; ovos 143 / 13; tomate 15 / 1,1; mussarela 330 / 22,6.
export const RECEITAS: Receita[] = [
  {
    // 261,8 + 250,6 + 197,4 + 44,2 = 754 kcal; 47,3 + 5,04 + 12 = 64 g
    id: "marmita-frango", nome: "Marmita de frango", porcoes: 1,
    ingredientes: [{ produto: "frango", gramas: 220 }, { produto: "arroz", gramas: 70 }, { produto: "feijao", gramas: 60 }, { produto: "azeite", gramas: 5 }],
    passos: [
      "Cozinhe o arroz e o feijão.",
      "Tempere o frango e grelhe com o azeite.",
      "Pese cada parte na balança e monte a marmita.",
    ],
    kcalPorcao: 754, proteinaPorcao: 64,
  },
  {
    // panela: 421,2 + 143 + 18 + 264 + 119 = 965 kcal; 8,64 + 13 + 1,32 + 18,08 + 21,5 = 62,5 g → por porção 483 kcal e 31 g
    id: "pizza-frigideira", nome: "Pizza de frigideira", porcoes: 2,
    ingredientes: [
      { produto: "flocao", gramas: 120 }, { produto: "ovos", gramas: 100 }, { produto: "tomate", gramas: 120 },
      { produto: "mussarela", gramas: 80 }, { produto: "frango", gramas: 100 },
    ],
    passos: [
      "Cozinhe e desfie o frango.",
      "Bata o flocão com os ovos e um pouco de água até virar uma massa mole.",
      "Espalhe na frigideira quente, tampe e doure dos dois lados.",
      "Cubra com o tomate em rodelas, a mussarela e o frango, e tampe até derreter.",
    ],
    kcalPorcao: 483, proteinaPorcao: 31,
  },
  {
    // 280,8 + 286 = 567 kcal; 5,76 + 26 = 32 g (4 ovos)
    id: "cuscuz-ovos", nome: "Cuscuz com ovos", porcoes: 1,
    ingredientes: [{ produto: "flocao", gramas: 80 }, { produto: "ovos", gramas: 200 }],
    passos: [
      "Molhe o flocão com água e uma pitada de sal e deixe hidratar.",
      "Cozinhe na cuscuzeira até ficar soltinho.",
      "Mexa os ovos numa frigideira e sirva junto.",
    ],
    kcalPorcao: 567, proteinaPorcao: 32,
  },
  {
    // 143 + 95,2 + 7,5 = 246 kcal; 13 + 17,2 + 0,55 = 31 g
    id: "omelete-frango", nome: "Omelete de frango", porcoes: 1,
    ingredientes: [{ produto: "ovos", gramas: 100 }, { produto: "frango", gramas: 80 }, { produto: "tomate", gramas: 50 }],
    passos: [
      "Cozinhe e desfie o frango.",
      "Bata os ovos e junte o frango e o tomate picado.",
      "Cozinhe em frigideira tampada, no fogo baixo, até firmar.",
    ],
    kcalPorcao: 246, proteinaPorcao: 31,
  },
];

export const CARDAPIOS: Cardapio[] = [
  {
    fase: "fundacao",
    refeicoes: [
      { id: "cafe", momento: "cafe", dias: TODO, porcoes: 1, receita: "cuscuz-ovos" },
      { id: "almoco", momento: "almoco", dias: TODO, porcoes: 1, receita: "marmita-frango" },
      { id: "lanche", momento: "lanche", dias: [1, 2, 3, 4], porcoes: 1, receita: "omelete-frango" },
      // Sexta sem jantar: o lanche em dobro fecha a proteína do dia.
      { id: "lanche-sexta", momento: "lanche", dias: [5], porcoes: 2, receita: "omelete-frango" },
      { id: "jantar", momento: "jantar", dias: VESPERA, porcoes: 1, receita: "marmita-frango" },
      // Sábado A: RPG no playground, marmita quente. Sábado B: cozinhar juntas, rodízio (a E6 completa os 8 pratos).
      { id: "jantar-rpg", momento: "jantar", dias: [6], porcoes: 1, receita: "marmita-frango", fimDeSemana: "A" },
      { id: "cozinhar-b", momento: "jantar", dias: [6], porcoes: 2, rodizio: ["pizza-frigideira"], fimDeSemana: "B" },
    ],
  },
];

export const AREAS: Area[] = [
  { id: "treino", nome: "Treino", resumo: "fases · rotina · exercícios", cor: "floresta", atributos: ["inferior", "cintura"], secoes: ["treino"] },
  { id: "comida", nome: "Comida", resumo: "cardápio · receitas", cor: "tijolo", atributos: ["comida"], secoes: ["cardapio", "receitas", "produtos"] },
  { id: "pele", nome: "Pele", resumo: "rotina · produtos", cor: "petroleo", atributos: ["pele"], secoes: ["rotina", "produtos"] },
  {
    id: "cabelo", nome: "Cabelo", resumo: "rotina · mural", cor: "berinjela", atributos: ["cabelo"],
    secoes: ["rotina", "produtos", "mural"], murais: ["mural-cabelo"],
  },
  { id: "estilo", nome: "Estilo", resumo: "cores · mural", cor: "cobre", atributos: ["estilo"], secoes: ["produtos", "mural"], murais: ["mural-cores"] },
  // Movimento e Hábitos ficam sem atributos até a E6 trazê-los.
  { id: "movimento", nome: "Movimento", resumo: "gingado · dança", cor: "oliva", atributos: [], secoes: ["rotina"] },
  { id: "habitos", nome: "Hábitos", resumo: "sono · leitura · RPG", cor: "marinho", atributos: [], secoes: ["rotina"] },
];

// As cores que funcionam em qualquer resultado dos 3 testes (objetivo §6). Rosa nunca.
const cor = (id: string, titulo: string, hex: string, nota: string) => ({ id: `cor-${id}`, titulo, cores: [hex], nota });

export const MURAIS: Mural[] = [
  {
    id: "mural-cores", nome: "Cores",
    pinos: [
      cor("preto-cafe", "Preto-café", "#2B1D16", "No lugar do preto puro, como base."),
      cor("vinho", "Vinho", "#6D1A2B", "Escuro e quente, vai bem perto do rosto."),
      cor("vermelho", "Vermelho verdadeiro", "#B3122A", "Peça de destaque, uma por visual."),
      cor("floresta", "Verde-floresta", "#1F4D3A", "Neutro escuro que combina com as outras."),
      cor("petroleo", "Azul-petróleo", "#0F4C5C", "Entre o azul e o verde; combina com vinho."),
      cor("marinho", "Marinho", "#14213D", "Substitui o preto em calça e casaco."),
      cor("berinjela", "Berinjela", "#3F1D4E", "O roxo da paleta, escuro e sem lavanda."),
    ],
  },
  {
    id: "mural-cabelo", nome: "Cabelo",
    pinos: [
      { id: "cabelo-abacaxi", titulo: "Abacaxi pra dormir", nota: "Preso frouxo no alto da cabeça, ou com a touca de cetim." },
      { id: "cabelo-contorno", titulo: "Contorno a cada 3–4 meses", nota: "Só o contorno: cortar não acelera o crescimento." },
    ],
  },
];
