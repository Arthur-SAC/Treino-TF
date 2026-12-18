import type { Catalogo, Instrucao } from "@/catalogo/tipos";

/** Catálogo mínimo válido (regras da E1/E2), compartilhado pelos testes de validação. */
export function base(): Catalogo {
  return {
    fases: [{ id: "etapa-um", nome: "Etapa um", descricao: "Base.", atributos: ["medida"], itens: ["manha"], criteriosSaida: [] }],
    atributos: [{
      id: "medida", nome: "Base", cor: "vinho",
      niveis: [
        { numero: 1, nome: "Partida", criterios: [] },
        { numero: 2, nome: "Começo", criterios: [{ id: "c1", descricao: "Fazer.", tipo: "declarado" }] },
      ],
    }],
    itens: [{ id: "manha", nome: "Chá", resumo: "Tomar chá.", periodo: "cedo", dias: [0, 1, 2, 3, 4, 5, 6], instrucao: "i-manha", atributo: "medida" }],
    exercicios: [],
    treinos: [],
    medidas: [],
    produtos: [], receitas: [], cardapios: [], areas: [], murais: [],
    instrucoes: {
      "i-manha": {
        praQueServe: "Acordar.", quanto: "1 xícara", passos: ["Prepare o chá."], praRenderMais: "Devagar.",
        comoSaberSeEstaCerto: "Está quente.", errosComuns: ["Queimar."], adaptar: { maisFacil: "Menos.", maisDificil: "Mais." },
        video: { url: "https://youtu.be/x", mostra: "Chá", conferidoEm: "2026-12-16", conferidoPor: "ela" },
      },
    },
  };
}

export function instrucaoCompleta(): Instrucao {
  return {
    praQueServe: "Fortalecer.", quanto: "Até sentir o glúteo trabalhar", ajusteAparelho: "Banco na altura do quadril.", passos: ["Suba o quadril."], praRenderMais: "Devagar.",
    comoSaberSeEstaCerto: "Sente o glúteo.", errosComuns: ["Arquear a lombar."], adaptar: { maisFacil: "Menos carga.", maisDificil: "Mais carga." },
  };
}

/** `base()` mais 2 exercícios de quadril (hip, hip2) e 1 treino (inf-a, etapa um, dia 1). */
export function baseComTreino(): Catalogo {
  const c = base();
  c.instrucoes["i-hip"] = instrucaoCompleta();
  c.instrucoes["i-hip2"] = instrucaoCompleta();
  c.exercicios = [
    { id: "hip", nome: "Elevação de quadril", instrucao: "i-hip", grupo: "quadril-tras" },
    { id: "hip2", nome: "Elevação de quadril na máquina", instrucao: "i-hip2", grupo: "quadril-tras" },
  ];
  c.treinos = [{
    id: "inf-a", nome: "Pernas A", diaSemana: 1, fase: "etapa-um",
    exercicios: [{ exercicio: "hip", alternativas: ["hip2"], series: 3, repsMin: 8, repsMax: 12, descansoS: 90 }],
  }];
  return c;
}

/**
 * `base()` mais a Lista mínima do perfil de exemplo: atributos `prato` (o de comida do exemplo) e `ritmo` na fase,
 * 1 produto a peso e 1 em pacote de comida, 1 de cuidado, 1 receita, o cardápio da etapa um, 1 área (com os dois
 * atributos, pra todo produto ter camada) e 1 mural.
 */
export function baseLista(): Catalogo {
  const c = base();
  const n1 = [{ numero: 1, nome: "Partida", criterios: [] }];
  c.atributos.push({ id: "prato", nome: "Prato", cor: "musgo", niveis: n1 }, { id: "ritmo", nome: "Ritmo", cor: "ardosia", niveis: n1 });
  c.fases[0].atributos.push("prato", "ritmo");
  c.produtos = [
    { id: "lentilha", nome: "Lentilha", lugar: "mercado", precoRef: 9, unidade: "kg", atributo: "prato" },
    { id: "aveia", nome: "Aveia", lugar: "mercado", precoRef: 5, unidade: "pacote", embalagemG: 250, atributo: "prato" },
    { id: "locao", nome: "Loção", lugar: "farmacia", precoRef: 20, unidade: "frasco", atributo: "ritmo", duraDias: 30 },
  ];
  c.receitas = [{
    id: "sopa", nome: "Sopa", porcoes: 2, kcalPorcao: 300, proteinaPorcao: 20, passos: ["Cozinhe tudo."],
    ingredientes: [{ produto: "lentilha", gramas: 200 }, { produto: "aveia", gramas: 40 }],
  }];
  c.cardapios = [{
    fase: "etapa-um",
    refeicoes: [
      { id: "prato-do-dia", momento: "almoco", dias: [1, 2, 3, 4, 5], porcoes: 1, receita: "sopa" },
      { id: "janta", momento: "jantar", dias: [0, 1, 2, 3, 4], porcoes: 1, receita: "sopa" },
      { id: "janta-junto", momento: "jantar", dias: [6], porcoes: 1, rodizio: ["sopa"], fimDeSemana: "B" },
    ],
  }];
  c.areas = [{ id: "cozinha", nome: "Cozinha", resumo: "pratos · preparo", cor: "musgo", atributos: ["prato", "ritmo"], secoes: ["cardapio", "receitas", "produtos", "mural"], murais: ["ideias"] }];
  c.murais = [{ id: "ideias", nome: "Ideias", pinos: [{ id: "ideia-um", titulo: "Uma ideia", cores: ["#3D4B5C"], link: "https://exemplo.com" }] }];
  return c;
}
