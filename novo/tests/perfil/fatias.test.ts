import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";

// E6, Task 2: o catálogo dela em fatias por área. Gravado ANTES de dividir (HEAD 9d0f4d0): a divisão não muda
// nenhum id, nenhuma fase e nenhuma regra. As Tasks de área que trocarem conteúdo atualizam estas listas.

const FASES_DEPOIS = ["construcao", "preparacao", "adaptacao", "forma", "manutencao"];

const ANTES = {
  fases: ["fundacao", "construcao", "preparacao", "adaptacao", "forma", "manutencao"],
  atributos: [
    "cintura", "inferior", "pele", "superior", "mobilidade", "gingado", "comida", "sono", "trabalho", "pelos", "cabelo", "estilo",
    "consultas", "caes", "leitura", "desenho", "rpg", "conteudo", "financas", "peito", "danca", "voz",
  ],
  itens: [
    "cafe", "marmita", "protetor", "mobilidade-quadril", "como-sentar", "pausas", "olhos", "almoco", "rpg-preparo",
    "treino-inferior-a", "treino-superior-a", "treino-inferior-b", "treino-superior-b", "treino-inferior-c",
    "caes", "lanche", "desenho", "gravar", "mesa-rpg", "lanche-mesa", "amendoim", "cozinhar", "sobremesa",
    "pc-desligado", "pele-noite", "leitura", "gastos", "luz-apagada",
    // Task 6: água, lanche antes do treino e os jantares (sem dois jantares no mesmo dia)
    "agua-do-dia", "lanche-pre", "jantar", "jantar-fds", "creatina",
    // Tasks 7 e 8: protetor de novo à tarde, gel da noite e o cabelo
    "protetor-tarde", "cabelo-lavar", "mascara", "cabelo-noite",
    // Tasks 9 e 10: pelos (aparador no sábado, pernas no sábado A) e a peça da semana
    "aparador", "depilar-pernas", "estilo-semana",
    // Task 20: o telefonema de segunda
    "consultas-passo",
    // Task 13: o core profundo de antes de dormir
    "core-profundo",
    // Tasks 13/14, rodada 1: o vacuum de toda manhã (fatia do treino)
    "vacuum",
    // Task 18: a identidade visual de domingo e o postar de sexta
    "identidade-visual", "postar",
    // Task 21: a voz (da Construção em diante)
    "voz-aquecimento", "voz-tom", "voz-leitura",
    // Revisão da E6 (2026-12-19): a vitamina D do domingo (OBJETIVO §9, núcleo)
    "vitamina-d",
    // Correção do objetivo (2026-12-21): a pele lisa com creme (pelos) e a flexibilidade da Construção (mobilidade)
    "liso", "flexibilidade",
  ],
  exercicios: [
    "ponte-unilateral", "hip-thrust-maquina", "leg-press", "leg-press-horizontal", "abdutora", "adutora", "flexora-sentada",
    "flexora-deitada", "coice-polia", "cadeira-extensora", "hip-thrust", "ponte-barra-chao", "ponte-unilateral-banco",
    "abducao-polia", "aducao-polia", "agachamento-bulgaro", "stiff-halteres", "agachamento-goblet", "coice-caneleira",
    "extensao-caneleira", "supino-inclinado-maquina", "remada-baixa", "face-pull", "pallof-polia", "remada-maquina",
    "crucifixo-polia-baixo", "extensao-lombar-45", "crucifixo-inverso-polia", "dead-bug", "remada-unilateral-polia",
    "extensao-lombar-chao", "supino-inclinado-halteres", "remada-unilateral-halter", "crucifixo-inverso-maquina",
    "elevacao-quadril-prancha-lateral", "crucifixo-inclinado-halteres", "perdigueiro",
    // Task 4: os da Construção em diante
    "stiff-barra", "extensao-45-gluteo", "pull-through-polia", "remada-halteres-banco", "rosca-martelo", "rosca-alternada",
    "rosca-polia", "triceps-corda", "triceps-coice-halter", "triceps-testa-halteres",
  ],
  treinos: [
    "inferior-a", "superior-a", "inferior-b", "superior-b", "inferior-c",
    // Task 4: um desenho por fase, mesma semana (seg, qua, sex baixo; ter, qui cima)
    ...FASES_DEPOIS.flatMap((f) => [`inferior-${f}-a`, `superior-${f}-a`, `inferior-${f}-b`, `superior-${f}-b`, `inferior-${f}-c`]),
  ],
  medidas: ["peso", "pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"],
  // Task 6: a comida de verdade (fatia comida) vem antes dos produtos de cuidado do provisório.
  produtos: [
    "frango", "acem", "sardinha", "ovos", "arroz", "feijao", "flocao", "cenoura", "tomate", "banana", "laranja", "azeite",
    "whey", "aveia-flocos", "tortilha-trigo", "mussarela", "amendoim", "pao-frances", "mandioca", "macarrao",
    "creme-leite", "farinha-rosca", "leite-condensado", "leite", "acucar", "chocolate", "maca", "creatina", "vitamina-d", "mel",
    // Tasks 7 e 8: pele e cabelo (fatias próprias), na ordem da junção
    // (correção do objetivo, 2026-12-21: desodorante, sérum das dobras, shampoo anticaspa e creme depilatório)
    "protetor", "protetor-corpo", "sabonete-rosto", "adapaleno", "hidratante-corpo", "desodorante", "niacinamida",
    "shampoo", "mascara-cabelo", "finalizador", "touca-cetim", "shampoo-anticaspa",
    // Tasks 9 e 10: pelos e estilo
    "aparador", "creme-depilatorio",
    // estilo na ordem de compra (correção do objetivo, 2026-12-21: perfumes, argola e peça extra)
    "roupa-casa", "perfume-dia", "argola", "perfume-noite", "calca", "peca-roupa", "peca-extra", "short-casa",
  ],
  receitas: [
    "cafe-cuscuz", "cafe-frango", "cafe-cuscuz-queijo", "cafe-panqueca", "marmita-acem", "marmita-frango", "almoco-casa", "almoco-domingo", "cuscuz-banana", "vitamina-whey", "lanche-sexta",
    "jantar-frango", "jantar-sardinha", "jantar-leve", "jantar-domingo", "lanche-mesa", "banana-a-mais", "arroz-a-mais",
    "pizza-frigideira", "hamburguer", "escondidinho", "strogonoff", "tacos", "bolonhesa", "parmegiana", "cuscuz-recheado",
    "torta-maca", "banana-chocolate", "pudim", "bolo-banana",
  ],
  cardapios: ["fundacao", "construcao", "preparacao", "adaptacao", "forma", "manutencao"],
  areas: ["treino", "comida", "pele", "cabelo", "estilo", "movimento", "habitos", "planos"],
  murais: ["mural-cores", "mural-cabelo"],
  instrucoes: [
    "cafe", "marmita", "protetor", "mobilidade-quadril", "como-sentar", "pausas", "olhos", "almoco", "rpg-preparo",
    "i-treino-inferior", "i-treino-superior", "caes", "lanche", "desenho", "gravar", "lanche-mesa", "amendoim",
    "cozinhar", "sobremesa", "pc-desligado", "pele-noite", "leitura", "gastos", "luz-apagada",
    "i-ponte-unilateral", "i-hip-thrust-maquina", "i-leg-press", "i-leg-press-horizontal", "i-abdutora", "i-adutora",
    "i-flexora-sentada", "i-flexora-deitada", "i-coice-polia", "i-cadeira-extensora", "i-hip-thrust", "i-ponte-barra-chao",
    "i-ponte-unilateral-banco", "i-abducao-polia", "i-aducao-polia", "i-agachamento-bulgaro", "i-stiff-halteres",
    "i-agachamento-goblet", "i-coice-caneleira", "i-extensao-caneleira", "i-remada-maquina", "i-remada-baixa",
    "i-remada-unilateral-polia", "i-extensao-lombar-45", "i-extensao-lombar-chao", "i-remada-unilateral-halter",
    "i-supino-inclinado-maquina", "i-supino-inclinado-halteres", "i-crucifixo-polia-baixo", "i-crucifixo-inclinado-halteres",
    "i-face-pull", "i-crucifixo-inverso-polia", "i-crucifixo-inverso-maquina", "i-pallof-polia",
    "i-elevacao-quadril-prancha-lateral", "i-dead-bug", "i-perdigueiro", "i-medir-peso", "i-medir-pescoco", "i-medir-ombro",
    "i-medir-busto", "i-medir-sob-busto", "i-medir-cintura-fina", "i-medir-cintura-umbigo", "i-medir-quadril",
    "i-medir-coxa-e", "i-medir-coxa-d", "i-medir-braco-e", "i-medir-braco-d", "i-medir-fotos", "i-medir-fita",
    "i-nao-perturbe", // Task 24: o guia do Não perturbe (fatia ajustes)
    // Task 4: dia de treino por fase, itens do dia que saíram do provisório e o guia do joelho na parede
    "i-treino-inferior-construcao", "i-treino-superior-construcao", "i-treino-inferior-th", "i-treino-superior-th",
    "caminhada-inclinada", "passos-dia", "i-joelho-na-parede",
    "i-stiff-barra", "i-extensao-45-gluteo", "i-pull-through-polia", "i-remada-halteres-banco", "i-rosca-martelo",
    "i-rosca-alternada", "i-rosca-polia", "i-triceps-corda", "i-triceps-coice-halter", "i-triceps-testa-halteres",
    // Task 6: comida
    "agua-do-dia", "lanche-pre", "jantar", "jantar-fds", "creatina",
    // Tasks 7 e 8: pele e cabelo (itens, guias e instruções de produto)
    "protetor-tarde", "hidratante-corpo", "pele-gel-noite", "pele-calor", "pele-uniforme", "pele-cicatrizes",
    "p-protetor", "p-protetor-corpo", "p-sabonete-rosto", "p-adapaleno", "p-hidratante-corpo",
    "cabelo-lavar", "mascara", "cabelo-noite", "cabelo-meta", "cabelo-corte", "cabelo-cronograma",
    "p-shampoo", "p-mascara-cabelo", "p-finalizador", "p-touca-cetim",
    // Tasks 9 e 10: pelos e estilo (itens, guias e instruções de produto)
    "aparador", "depilar-pernas", "foliculite", "laser-rosto", "laser-corpo", "p-aparador",
    "estilo-semana", "teste-janela", "paleta", "estilo-termometro", "estilo-degraus", "estilo-medidas",
    "p-roupa-casa", "p-perfume-dia", "p-argola", "p-perfume-noite", "p-calca", "p-peca-roupa", "p-peca-extra", "p-short-casa",
    // Task 11: as 7 posições da vez
    "sentar-apoiada", "sentar-ativa", "sentar-tornozelos", "sentar-pernas-cruzadas", "sentar-de-lado", "sentar-pe-recolhido", "em-pe",
    // Task 12: gingado e dança (o item da caminhada usa o guia "caminhada")
    "postura-em-pe", "caminhada", "sentar-com-presenca", "danca-livre", "uma-musica", "rebolado",
    // Task 20: o telefonema de segunda e os 4 guias das consultas
    "consultas-passo", "por-que-agora", "seis-meses-antes", "laser-antes", "o-que-confirmar",
    // Lote 4 da correção do objetivo (2026-12-21): a trilha de arte e jogos e o planejamento familiar
    "trilha-arte-jogos", "planejamento-familiar",
    // Task 13: o core profundo e os 5 guias da mobilidade
    "core-profundo", "mobilidade-fio", "borboleta-teste", "ponte-60", "pelve-coluna", "resistencia-posicoes",
    // Task 14: os guias do sono (os itens PC desligado e luz apagada já existiam)
    "sono-rampa", "sono-noite",
    "vacuum",
    // Tasks 15–19: a mesa abre o guia das mesas (a instrução "mesa-rpg" saiu); os guias do RPG, do conteúdo e das finanças
    "rpg-mesas", "rpg-sistemas", "identidade-visual", "postar", "gameplay", "plano-contas", "reserva-emergencia", "morar-junto", "reserva-grande",
    // Task 21: os 3 itens da voz e os 2 guias
    "voz-aquecimento", "voz-tom", "voz-leitura", "voz-ressonancia", "voz-conversa",
    // Revisão da E6: a vitamina D
    "vitamina-d",
    // Correção do objetivo (2026-12-21): pele lisa, flexibilidade e as metas, e as instruções dos produtos novos
    "liso", "flexibilidade", "flex-metas", "p-creme-depilatorio", "p-niacinamida", "p-desodorante", "p-shampoo-anticaspa",
  ],
};

/**
 * Os 5 itens `treino-*` moram na fatia do treino, que vem antes do provisório: na junção eles passam pra frente.
 * É a única ordem que muda, e não aparece na tela: o Início e a camada de rotina agrupam por período, e no período
 * deles (`depois-trabalho`) eles já eram os primeiros.
 */
const TREINO = ANTES.treinos.map((t) => `treino-${t}`);
const treinoDa = (fase: string) => CATALOGO.treinos.filter((t) => t.fase === fase).map((t) => `treino-${t.id}`);
// Task 4: mobilidade de quadril e cães saíram do provisório pra fatia do treino, que ganhou caminhada e passos.
const MOVIMENTO = ["mobilidade-quadril", "vacuum", "caminhada-inclinada", "caes", "passos-dia"];
// Task 6: os itens de comida saíram do provisório pra fatia comida, que vem antes dele na junção.
const COMIDA = [
  "cafe", "creatina", "marmita", "agua-do-dia", "almoco", "vitamina-d", "lanche-pre", "lanche", "jantar", "lanche-mesa", "amendoim", "jantar-fds", "cozinhar", "sobremesa",
];
// Tasks 7 e 8: pele e cabelo têm fatia própria, entre a comida e o provisório na junção.
const PELE = ["protetor", "protetor-tarde", "hidratante-corpo", "pele-noite"];
const CABELO = ["cabelo-lavar", "mascara", "cabelo-noite"];
// Tasks 9 e 10: pelos e estilo, depois do cabelo e antes do provisório.
const PELOS = ["aparador", "liso", "depilar-pernas"];
const ESTILO = ["estilo-semana"];
// Task 11: postura no trabalho, depois do estilo e antes do provisório.
const TRABALHO = ["como-sentar", "pausas", "olhos"];
// Task 12: gingado e dança, depois do trabalho e antes do provisório.
const GINGADO = ["gingado-caminhada", "danca-livre", "rebolado"];
// Task 20: consultas, depois do gingado e antes do provisório (só da Fundação à Adaptação).
const CONSULTAS = ["consultas-passo"];
const SEM_CONSULTAS = ["forma", "manutencao"];
// Task 13: a mobilidade avançada, depois do gingado e antes das consultas.
const MOBILIDADE = ["core-profundo", "flexibilidade"];
// Task 14: PC desligado e luz apagada saíram do provisório pra fatia do sono, depois da mobilidade.
const SONO = ["pc-desligado", "luz-apagada"];
// Tasks 15–19: leitura, desenho, RPG, conteúdo e finanças, depois do sono e antes das consultas; o provisório esvaziou.
const HABITOS_E_SONHOS = ["leitura", "desenho", "rpg-preparo", "mesa-rpg", "identidade-visual", "gravar", "postar", "gastos"];
// Task 21: a voz, depois das consultas e antes do provisório; só da Construção em diante.
const VOZ = ["voz-aquecimento", "voz-tom", "voz-leitura"];
const DE_AREA = [...MOVIMENTO, ...COMIDA, ...PELE, ...CABELO, ...PELOS, ...ESTILO, ...TRABALHO, ...GINGADO, ...MOBILIDADE, ...SONO, ...HABITOS_E_SONHOS, ...CONSULTAS, ...VOZ];
// Itens sem fatia de área: precisa ficar vazio (a fatia provisória saiu na Task 25).
const PROVISORIO = ANTES.itens.filter((id) => !id.startsWith("treino-") && !DE_AREA.includes(id));
const ITENS_DEPOIS = [...TREINO, ...DE_AREA, ...PROVISORIO];
// Em cada fase, os itens do dia (comida e provisório) seguem a ordem do dia dela dentro do período (fases.ts).
const DO_DIA = [
  "cafe", "creatina", "marmita", "protetor",
  "como-sentar", "pausas", "olhos", "consultas-passo", "agua-do-dia", "almoco", "vitamina-d", "rpg-preparo", "lanche-pre", "protetor-tarde", "desenho", "identidade-visual", "gravar",
  "gingado-caminhada", "lanche", "cabelo-lavar", "depilar-pernas", "hidratante-corpo", "mascara", "jantar", "mesa-rpg", "lanche-mesa", "amendoim", "jantar-fds", "cozinhar", "sobremesa",
  "danca-livre", "rebolado", "estilo-semana", "postar",
  "pc-desligado", "aparador", "liso", "pele-noite", "cabelo-noite", "leitura", "gastos", "core-profundo", "luz-apagada",
];

const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const porPeriodo = (lista: string[]) => {
  const periodo = new Map(CATALOGO.itens.map((i) => [i.id, i.periodo]));
  return Object.fromEntries(PERFIL.periodos.ids.map((p) => [p, lista.filter((id) => periodo.get(id) === p)]));
};

describe("catálogo dela em fatias (E6, Task 2)", () => {
  it("FATIAS nasce com todas as chaves de área, na ordem do plano", () => {
    expect(Object.keys(FATIAS)).toEqual([
      "atributos", "treino", "comida", "pele", "cabelo", "pelos", "estilo", "trabalho", "gingado", "mobilidade", "sono",
      "leitura", "desenho", "rpg", "conteudo", "financas", "consultas", "voz", "medidas", "lista", "ajustes",
    ]);
  });

  it("CATALOGO igual ao de antes da divisão", () => {
    expect(ids(CATALOGO.fases)).toEqual(ANTES.fases);
    expect(ids(CATALOGO.atributos)).toEqual(ANTES.atributos);
    expect(ids(CATALOGO.exercicios)).toEqual(ANTES.exercicios);
    expect(ids(CATALOGO.treinos)).toEqual(ANTES.treinos);
    expect(ids(CATALOGO.medidas)).toEqual(ANTES.medidas);
    expect(ids(CATALOGO.produtos)).toEqual(ANTES.produtos);
    expect(ids(CATALOGO.receitas)).toEqual(ANTES.receitas);
    expect(CATALOGO.cardapios.map((k) => k.fase)).toEqual(ANTES.cardapios);
    expect(ids(CATALOGO.areas)).toEqual(ANTES.areas);
    expect(ids(CATALOGO.murais)).toEqual(ANTES.murais);
    // Itens: os mesmos; só os treino-* vêm primeiro, e cada período fica na mesma ordem.
    expect(ids(CATALOGO.itens)).toEqual(ITENS_DEPOIS);
    // Instruções: um Record; as mesmas chaves (a ordem das chaves não decide nada).
    expect(Object.keys(CATALOGO.instrucoes).sort()).toEqual([...ANTES.instrucoes].sort());
    // E as mesmas regras de antes da divisão (a Task 1 deixou o perfil sem erros).
    expect(validarPerfil(PERFIL)).toEqual([]);
  });

  it("cada fase tem só os itens treino-* dos treinos dela, mais os do dia na ordem do dia dela (fases.ts)", () => {
    expect([...DO_DIA, ...VOZ, "flexibilidade"].sort()).toEqual([...COMIDA, ...PELE, ...CABELO, ...PELOS, ...ESTILO, ...TRABALHO, ...GINGADO, ...MOBILIDADE, ...SONO, ...HABITOS_E_SONHOS, ...CONSULTAS, ...VOZ, ...PROVISORIO].sort());
    expect(PROVISORIO).toEqual([]);
    for (const f of CATALOGO.fases) {
      // Task 12: a dança opcional em todas as fases; o rebolado da Construção em diante.
      // Task 20: o telefonema de segunda da Fundação à Adaptação.
      // Voz em todas as fases, já na Fundação (decisão dela, 2026-12-21); a flexibilidade da Construção em diante.
      const doDia = DO_DIA.filter((id) => f.id !== "fundacao" || id !== "rebolado").filter((id) => !SEM_CONSULTAS.includes(f.id) || !CONSULTAS.includes(id));
      // Em volta do treino (revisão do lote 1): a voz (carro parado) antes do treino; a flexibilidade (corpo quente) logo
      // depois do treino e da caminhada inclinada, só da Construção em diante.
      const flex = f.id === "fundacao" ? [] : ["flexibilidade"];
      const ate = MOVIMENTO.indexOf("caminhada-inclinada") + 1;
      // O lanche antes do treino é no carro, logo antes da voz (decisão dela, 2026-12-21): os dois abrem o "depois do trabalho".
      const semLanche = doDia.filter((id) => id !== "lanche-pre");
      expect(f.itens, f.id).toEqual(["lanche-pre", ...VOZ, ...treinoDa(f.id), ...MOVIMENTO.slice(0, ate), ...flex, ...MOVIMENTO.slice(ate), ...semLanche]);
      // no expediente: a água antes do almoço; o lanche antes do treino saiu do expediente (é no carro)
      expect(porPeriodo(f.itens)["no-trabalho"], f.id).toEqual([
        "como-sentar", "pausas", "olhos", ...(SEM_CONSULTAS.includes(f.id) ? [] : CONSULTAS), "agua-do-dia", "almoco", "vitamina-d", "rpg-preparo", "protetor-tarde", "desenho", "identidade-visual", "gravar",
      ]);
      expect(porPeriodo(f.itens)["depois-trabalho"].slice(0, 2), f.id).toEqual(["lanche-pre", VOZ[0]]);
    }
    expect(treinoDa("fundacao")).toEqual(TREINO.slice(0, 5));
  });

  it("cada coleção vem de uma fatia só (nenhum id repetido entre fatias)", () => {
    const listas = ["fases", "atributos", "itens", "exercicios", "treinos", "medidas", "produtos", "receitas", "areas", "murais"] as const;
    for (const k of listas) {
      const todos = Object.values(FATIAS).flatMap((f) => ((f as Record<string, { id: string }[] | undefined>)[k] ?? []).map((x) => x.id));
      expect(new Set(todos).size, k).toBe(todos.length);
    }
  });

  it("a fatia do treino tem os itens, treinos, exercícios e instruções do treino", () => {
    const t = FATIAS.treino;
    expect(ids(t.itens)).toEqual([...TREINO, ...MOVIMENTO]);
    expect(ids(t.treinos)).toEqual(ANTES.treinos);
    expect(ids(t.exercicios)).toEqual(ANTES.exercicios);
    expect(Object.keys(t.instrucoes)).toEqual(expect.arrayContaining(["i-treino-inferior", "i-treino-superior", "i-hip-thrust"]));
  });

  it("medidas e lista são fatias próprias", () => {
    expect(ids(FATIAS.medidas.medidas)).toEqual(ANTES.medidas);
    expect(Object.keys(FATIAS.medidas.instrucoes)).toEqual(expect.arrayContaining(["i-medir-fotos", "i-medir-fita"]));
    expect(ids(FATIAS.lista.areas)).toEqual(ANTES.areas);
    expect(ids(FATIAS.lista.murais)).toEqual(ANTES.murais);
    expect(ids(FATIAS.atributos.fases)).toEqual(ANTES.fases);
    expect(ids(FATIAS.atributos.atributos)).toEqual(ANTES.atributos);
  });

  it("nenhuma fatia ficou vazia (Task 25: a provisória saiu; toda área tem conteúdo)", () => {
    const vazias = Object.entries(FATIAS)
      .filter(([, f]) => Object.values(f as Record<string, unknown>).every((v) => (Array.isArray(v) ? v.length === 0 : Object.keys(v as object).length === 0)))
      .map(([k]) => k);
    expect(vazias).toEqual([]);
  });
});
