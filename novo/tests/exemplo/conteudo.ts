import type {
  Area, Atributo, Cardapio, Catalogo, Criterio, Exercicio, Fase, Id, Instrucao, ItemRotina, Medida, Mural, Nivel, Periodo, PrescricaoExercicio,
  Produto, Receita, RegraCalculada, Treino,
} from "@/catalogo/tipos";

// Conteúdo do perfil de exemplo. Ids e nomes inventados; a forma (período, dias, variante, alvo, tipo de
// regra, séries, repetições, descanso) copia a estrutura de um perfil de verdade, sem nenhum dado dele.
// Os números de meta daqui são do exemplo e só servem aos testes do motor.

/** Instrução de uma linha só, com os 8 campos preenchidos. */
export function instrucaoDeExemplo(nome: string): Instrucao {
  return {
    praQueServe: `Praticar: ${nome}.`,
    quanto: "Até as últimas repetições saírem difíceis.",
    ajusteAparelho: "Ajuste o aparelho ao seu corpo.",
    passos: [`Faça: ${nome}.`],
    praRenderMais: "Devagar e com controle.",
    comoSaberSeEstaCerto: "Sente o músculo certo trabalhar.",
    errosComuns: ["Ir rápido demais."],
    adaptar: { maisFacil: "Menos carga.", maisDificil: "Mais carga." },
  };
}

const num = (x: number) => String(x).replace(".", ",");
const decl = (id: Id, descricao: string): Criterio => ({ id, descricao, tipo: "declarado" });
const calc = (id: Id, descricao: string, regra: RegraCalculada): Criterio => ({ id, descricao, tipo: "calculado", regra });
const diasFeitos = (id: Id, item: Id, dias: number, janelaDias: number) =>
  calc(id, `Feito em ${dias} dos últimos ${janelaDias} dias`, { tipo: "dias-feitos", item, dias, janelaDias });
const treinosSemana = (id: Id, minimo: number, semanasSeguidas: number) =>
  calc(id, `${minimo} treinos por semana, ${semanasSeguidas} semanas em sequência`, { tipo: "treinos-semana", minimo, semanasSeguidas });
const cintura = (id: Id, valor: number) =>
  calc(id, `Volta da cintura até ${num(valor)} cm`, { tipo: "medida-max", medida: "volta-cintura", valor });
const carga = (id: Id, fatorMaquina: number, fatorBarra: number) =>
  calc(id, `Elevação de quadril: ${num(fatorMaquina)}× a massa na máquina ou ${num(fatorBarra)}× com barra, por 10 repetições`, {
    tipo: "qualquer",
    regras: [
      { tipo: "carga-relativa", exercicio: "elevacao-maquina", fatorPeso: fatorMaquina, reps: 10 },
      { tipo: "carga-relativa", exercicio: "elevacao-barra", fatorPeso: fatorBarra, reps: 10 },
    ],
  });

/** Nível 1 sem critério; o resto vem de `criterios` (nível 2, 3…). */
const niveis = (criterios: Criterio[][]): Nivel[] => [
  { numero: 1, nome: "Começo", criterios: [] },
  ...criterios.map((c, i) => ({ numero: i + 2, nome: `Degrau ${i + 2}`, criterios: c })),
];

// ─── atributos ──────────────────────────────────────────────────────────────

const ATRIBUTOS: Atributo[] = [
  { id: "medida", nome: "Medida", cor: "vinho", niveis: niveis([[cintura("medida-n2", 89)], [cintura("medida-n3", 85)]]) },
  {
    id: "pernas", nome: "Pernas", cor: "musgo",
    niveis: niveis([[treinosSemana("pernas-n2-treinos", 2, 3), carga("pernas-n2-carga", 0.6, 0.6)], [carga("pernas-n3-carga", 1.1, 1.1)]]),
  },
  { id: "ritmo", nome: "Ritmo", cor: "ardosia", niveis: niveis([[decl("ritmo-n2", "Ritmo na semana toda")], [decl("ritmo-n3", "Ritmo sem lembrete")]]) },
  { id: "jogo", nome: "Jogo", cor: "musgo", niveis: niveis([[decl("jogo-n2", "Uma partida inteira")]]) },
  { id: "rabisco", nome: "Rabisco", cor: "vinho", niveis: niveis([[diasFeitos("rabisco-n2", "rabisco", 3, 28)]]) },
  { id: "prato", nome: "Prato", cor: "musgo", niveis: niveis([[diasFeitos("prato-n2", "almoco-pronto", 15, 28)]]) },
];

// ─── itens ──────────────────────────────────────────────────────────────────

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];
const VESPERA = [0, 1, 2, 3, 4];

const item = (id: Id, nome: string, periodo: Periodo, dias: number[], atributo: Id, variante?: "A" | "B"): ItemRotina => ({
  id, nome, resumo: `${nome}, do jeito combinado`, periodo, dias, instrucao: id, atributo, ...(variante ? { variante } : {}),
});
const itemDeTreino = (treino: Id, nome: string, dia: number, parte: "pernas" | "tronco"): ItemRotina => ({
  id: `treino-${treino}`, nome: `Treino · ${nome}`, resumo: "o treino do dia", periodo: "tarde", dias: [dia],
  instrucao: `i-treino-${parte}`, atributo: "pernas", alvo: { tipo: "treino", treino },
});

const ITENS: ItemRotina[] = [
  item("manha", "Chá da manhã", "cedo", TODO, "prato"),
  item("alongar-cedo", "Alongar cedo", "cedo", TODO, "ritmo"),
  item("respirar", "Respirar fundo", "cedo", TODO, "ritmo"),
  item("almoco-pronto", "Almoço pronto", "cedo", UTIL, "prato"),
  item("pausa", "Pausa de pé", "meio", UTIL, "ritmo"),
  item("rabisco", "Rabisco", "meio", [6], "rabisco"),
  itemDeTreino("pernas-seg", "Pernas A", 1, "pernas"),
  itemDeTreino("tronco-ter", "Tronco A", 2, "tronco"),
  itemDeTreino("pernas-qua", "Pernas B", 3, "pernas"),
  itemDeTreino("tronco-qui", "Tronco B", 4, "tronco"),
  itemDeTreino("pernas-sex", "Pernas C", 5, "pernas"),
  item("jogo-mesa", "Mesa de jogo", "tarde", [6], "jogo", "A"),
  item("petisco-mesa", "Petisco da mesa", "tarde", [6], "prato", "A"),
  item("castanha", "Castanha porcionada", "tarde", [6], "prato", "A"),
  item("cozinhar-junto", "Preparar o jantar", "tarde", [6], "prato", "B"),
  item("doce", "Doce", "tarde", [6], "prato", "B"),
  item("tela-desligada", "Tela desligada", "noite", VESPERA, "ritmo"),
  item("apagar-luz", "Apagar a luz", "noite", VESPERA, "ritmo"),
  item("creme-noite", "Loção antes de deitar", "noite", TODO, "ritmo"),
];

// ─── fases ──────────────────────────────────────────────────────────────────

const todos = ATRIBUTOS.map((a) => a.id);
const itens = ITENS.map((i) => i.id);
const fase = (id: Id, nome: string, criteriosSaida: Criterio[], atributos = todos): Fase => ({
  id, nome, descricao: `${nome} do exemplo.`, atributos, itens, criteriosSaida,
});

const FASES: Fase[] = [
  fase("etapa-um", "Etapa um", [
    cintura("saida-um-cintura", 85),
    calc("saida-um-massa", "Massa até 75 kg", { tipo: "medida-max", medida: "massa", valor: 75 }),
    treinosSemana("saida-um-treinos", 3, 5),
  ], todos.filter((a) => a !== "jogo")),
  fase("etapa-dois", "Etapa dois", [
    cintura("saida-dois-cintura", 81),
    calc("saida-dois-quadril", "Volta do quadril a partir de 104 cm", { tipo: "medida-min", medida: "volta-quadril", valor: 104 }),
    calc("saida-dois-razao", "Cintura ÷ quadril até 0,79", { tipo: "razao-max", num: "volta-cintura", den: "volta-quadril", valor: 0.79 }),
  ]),
  fase("etapa-tres", "Etapa três", [decl("saida-tres-a", "Papelada pronta"), decl("saida-tres-b", "Data escolhida")]),
  fase("etapa-quatro", "Etapa quatro", [decl("saida-quatro", "Um ano completo")]),
  fase("etapa-cinco", "Etapa cinco", []),
];

// ─── exercícios e treinos ───────────────────────────────────────────────────

const ex = (id: Id, nome: string, grupo: Exercicio["grupo"], semParciais?: true): Exercicio => ({
  id, nome, instrucao: `i-${id}`, grupo, ...(semParciais ? { semParciais } : {}),
});

const EXERCICIOS: Exercicio[] = [
  ex("ponte-um-lado", "Ponte de um lado", "quadril-tras"),
  ex("ponte-um-lado-banco", "Ponte de um lado no banco", "quadril-tras"),
  ex("elevacao-maquina", "Elevação de quadril na máquina", "quadril-tras"),
  ex("elevacao-barra", "Elevação de quadril com barra", "quadril-tras"),
  ex("elevacao-chao", "Elevação de quadril no chão", "quadril-tras"),
  ex("prensa", "Prensa 45°", "coxa-frente"),
  ex("prensa-sentada", "Prensa sentada", "coxa-frente"),
  ex("afundo-banco", "Afundo com o pé no banco", "coxa-frente", true),
  ex("agachamento-halter", "Agachamento com halter", "coxa-frente", true),
  ex("abertura", "Cadeira de abrir", "quadril-lado"),
  ex("abertura-polia", "Abertura na polia", "quadril-lado"),
  ex("fechamento", "Cadeira de fechar", "coxa-dentro"),
  ex("fechamento-polia", "Fechamento na polia", "coxa-dentro"),
  ex("dobra-sentada", "Dobra de joelho sentada", "coxa-tras"),
  ex("dobra-deitada", "Dobra de joelho deitada", "coxa-tras"),
  ex("levantamento-halter", "Levantamento com halter", "coxa-tras", true),
  ex("remada-polia", "Remada na polia", "tronco-tras"),
  ex("remada-apoiada", "Remada apoiada", "tronco-tras"),
  ex("empurrar-inclinado", "Empurrar inclinado", "tronco-frente"),
  ex("empurrar-polia", "Empurrar na polia", "tronco-frente"),
  ex("abrir-polia", "Abrir os braços na polia", "ombro-tras"),
  ex("abrir-elastico", "Abrir os braços com elástico", "ombro-tras"),
];

type Molde = Omit<PrescricaoExercicio, "exercicio" | "alternativas">;
const p = (exercicio: Id, alternativas: Id[], molde: Molde): PrescricaoExercicio => ({ exercicio, alternativas, ...molde });
const elevacao = (molde: Molde) => p("elevacao-maquina", ["elevacao-barra", "elevacao-chao"], molde);

const TREINOS: Treino[] = [
  {
    id: "pernas-seg", nome: "Pernas A (seg)", diaSemana: 1, fase: "etapa-um",
    exercicios: [
      p("ponte-um-lado", ["ponte-um-lado-banco"], { series: 2, repsMin: 10, repsMax: 12, descansoS: 45, ladoExtra: "esquerdo" }),
      elevacao({ series: 4, repsMin: 8, repsMax: 12, descansoS: 120, parciaisNaUltima: true }),
      p("prensa", ["prensa-sentada"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 120, parciaisNaUltima: true }),
      p("abertura", ["abertura-polia"], { series: 3, repsMin: 15, repsMax: 20, descansoS: 60 }),
      p("fechamento", ["fechamento-polia"], { series: 3, repsMin: 12, repsMax: 15, descansoS: 60 }),
      p("dobra-sentada", ["dobra-deitada"], { series: 4, repsMin: 10, repsMax: 12, descansoS: 90 }),
    ],
  },
  {
    id: "tronco-ter", nome: "Tronco A (ter)", diaSemana: 2, fase: "etapa-um",
    exercicios: [
      p("remada-polia", ["remada-apoiada"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90 }),
      p("empurrar-inclinado", ["empurrar-polia"], { series: 3, repsMin: 8, repsMax: 12, descansoS: 90 }),
      p("abrir-polia", ["abrir-elastico"], { series: 2, repsMin: 15, repsMax: 20, descansoS: 60 }),
    ],
  },
  {
    id: "pernas-qua", nome: "Pernas B (qua)", diaSemana: 3, fase: "etapa-um",
    exercicios: [
      p("dobra-deitada", ["levantamento-halter"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true }),
      p("prensa-sentada", ["afundo-banco"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true }),
      p("abertura", ["abertura-polia"], { series: 3, repsMin: 15, repsMax: 20, descansoS: 60 }),
    ],
  },
  {
    id: "tronco-qui", nome: "Tronco B (qui)", diaSemana: 4, fase: "etapa-um",
    exercicios: [
      p("remada-apoiada", ["remada-polia"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90 }),
      p("empurrar-polia", ["empurrar-inclinado"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90 }),
    ],
  },
  {
    id: "pernas-sex", nome: "Pernas C (sex)", diaSemana: 5, fase: "etapa-um",
    exercicios: [
      p("prensa", ["agachamento-halter"], { series: 3, repsMin: 10, repsMax: 12, descansoS: 90, parciaisNaUltima: true }),
      elevacao({ series: 4, repsMin: 8, repsMax: 12, descansoS: 120, parciaisNaUltima: true }),
    ],
  },
];

// ─── medidas ────────────────────────────────────────────────────────────────

/** Desenho de mentira: só uma linha marcada. */
export const FIGURA =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200"><line data-marca="" x1="20" x2="80" y1="90" y2="90" stroke="currentColor"/></svg>';

const MEDIDAS_CATALOGO: Medida[] = [
  { id: "massa", nome: "Massa", unidade: "kg", instrucao: "i-registrar-massa", figura: FIGURA },
  { id: "volta-cintura", nome: "Volta da cintura", unidade: "cm", instrucao: "i-registrar-volta-cintura", figura: FIGURA },
  { id: "volta-quadril", nome: "Volta do quadril", unidade: "cm", instrucao: "i-registrar-volta-quadril", figura: FIGURA },
  { id: "volta-ombro", nome: "Volta do ombro", unidade: "cm", instrucao: "i-registrar-volta-ombro", figura: FIGURA },
];

// ─── instruções ─────────────────────────────────────────────────────────────

// Uma instrução com passos que esperam: o item aberto do motor testa o cronômetro de ponta a ponta.
const ALONGAR_CEDO: Instrucao = {
  ...instrucaoDeExemplo("Alongar cedo"),
  passos: ["Estique os braços acima da cabeça e segure.", "Incline o tronco pro lado e segure.", "Solte devagar."],
  esperas: [{ passo: 0, segundos: 45 }, { passo: 1, segundos: 45 }],
};

const INSTRUCOES: Record<Id, Instrucao> = Object.fromEntries([
  ...ITENS.filter((i) => !i.alvo).map((i) => [i.instrucao, instrucaoDeExemplo(i.nome)]),
  ["i-treino-pernas", instrucaoDeExemplo("Treino de pernas")],
  ["i-treino-tronco", instrucaoDeExemplo("Treino de tronco")],
  ...EXERCICIOS.map((e) => [e.instrucao, instrucaoDeExemplo(e.nome)]),
  ["alongar-cedo", ALONGAR_CEDO],
  ...MEDIDAS_CATALOGO.map((m) => [m.instrucao, instrucaoDeExemplo(m.nome)]),
  ["i-registrar-fotos", instrucaoDeExemplo("Fotos")],
  ["i-registrar-fita", instrucaoDeExemplo("Fita")],
]);

// ─── lista (E5) ─────────────────────────────────────────────────────────────

// O mínimo pra testar a Lista: comida a peso e em pacote (atributo "prato", o de comida do exemplo), cuidado com
// reposição na fase ("ritmo") e fora dela ("jogo"), duas receitas, o cardápio da etapa um com A/B no sábado,
// três áreas e um mural. Números inventados.
const PRODUTOS: Produto[] = [
  { id: "lentilha", nome: "Lentilha", lugar: "mercado", precoRef: 9, unidade: "kg", atributo: "prato" },
  { id: "aveia", nome: "Aveia em flocos", lugar: "mercado", precoRef: 5, unidade: "pacote 250 g", embalagemG: 250, atributo: "prato" },
  { id: "locao", nome: "Loção", lugar: "farmacia", precoRef: 20, unidade: "frasco", atributo: "ritmo", duraDias: 30 },
  { id: "dado", nome: "Dado de mesa", lugar: "online", precoRef: 12, unidade: "unidade", atributo: "jogo" },
];

const RECEITAS: Receita[] = [
  {
    id: "sopa-lentilha", nome: "Sopa de lentilha", porcoes: 2,
    ingredientes: [{ produto: "lentilha", gramas: 160 }, { produto: "aveia", gramas: 40 }],
    passos: ["Cozinhe a lentilha.", "Engrosse com a aveia."], kcalPorcao: 330, proteinaPorcao: 21,
  },
  {
    id: "panqueca-aveia", nome: "Panqueca de aveia", porcoes: 1,
    ingredientes: [{ produto: "aveia", gramas: 60 }],
    passos: ["Misture a aveia com água.", "Doure dos dois lados."], kcalPorcao: 230, proteinaPorcao: 8,
  },
];

const CARDAPIOS: Cardapio[] = [
  {
    fase: "etapa-um",
    refeicoes: [
      { id: "prato-do-dia", momento: "almoco", dias: UTIL, porcoes: 1, receita: "sopa-lentilha" },
      { id: "janta", momento: "jantar", dias: VESPERA, porcoes: 1, receita: "sopa-lentilha" },
      { id: "janta-mesa", momento: "jantar", dias: [6], porcoes: 1, receita: "sopa-lentilha", fimDeSemana: "A" },
      { id: "janta-junto", momento: "jantar", dias: [6], porcoes: 2, rodizio: ["panqueca-aveia", "sopa-lentilha"], fimDeSemana: "B" },
    ],
  },
];

const AREAS: Area[] = [
  { id: "corpo", nome: "Corpo", resumo: "treinos da etapa", cor: "vinho", atributos: ["pernas", "medida"], secoes: ["treino"] },
  { id: "cozinha", nome: "Cozinha", resumo: "pratos · preparo", cor: "musgo", atributos: ["prato"], secoes: ["cardapio", "receitas", "produtos"] },
  {
    id: "cuidados", nome: "Cuidados", resumo: "rotina · mural", cor: "ardosia", atributos: ["ritmo", "jogo"],
    secoes: ["rotina", "produtos", "mural"], murais: ["mural-ideias"],
  },
];

const MURAIS: Mural[] = [
  {
    id: "mural-ideias", nome: "Ideias",
    pinos: [
      { id: "ideia-cor", titulo: "Uma cor", cores: ["#5A6B2A"], nota: "Uma nota curta." },
      { id: "ideia-texto", titulo: "Uma lembrança", link: "https://exemplo.com" },
    ],
  },
];

export const CONTEUDO: Catalogo = {
  fases: FASES, atributos: ATRIBUTOS, itens: ITENS, exercicios: EXERCICIOS, treinos: TREINOS, medidas: MEDIDAS_CATALOGO, instrucoes: INSTRUCOES,
  produtos: PRODUTOS, receitas: RECEITAS, cardapios: CARDAPIOS, areas: AREAS, murais: MURAIS,
};
