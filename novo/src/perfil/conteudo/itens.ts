import type { ItemRotina, Periodo } from "@/catalogo/tipos";

const TODO = [0, 1, 2, 3, 4, 5, 6];
const UTIL = [1, 2, 3, 4, 5];
const VESPERA = [0, 1, 2, 3, 4]; // véspera de dia útil: sexta à noite é livre

const item = (
  id: string, nome: string, resumo: string, periodo: Periodo, dias: number[], atributo: string,
  variante?: "A" | "B",
): ItemRotina => ({ id, nome, resumo, periodo, dias, instrucao: id, atributo, ...(variante ? { variante } : {}) });

// O item do treino abre a sessão (alvo) e usa a instrução do dia de baixo ou de cima, por isso não passa por item().
const treino = (treinoId: string, nome: string, resumo: string, dia: number, parte: "inferior" | "superior"): ItemRotina => ({
  id: `treino-${treinoId}`, nome: `Treino · ${nome}`, resumo, periodo: "depois-trabalho", dias: [dia],
  instrucao: `i-treino-${parte}`, atributo: parte, alvo: { tipo: "treino", treino: treinoId },
});

export const ITENS: ItemRotina[] = [
  item("cafe", "Café da manhã", "até 7:20", "antes-trabalho", TODO, "comida"),
  item("marmita", "Marmita pesada", "cada parte na balança", "antes-trabalho", UTIL, "comida"),
  item("protetor", "Protetor solar", "FPS 50+, rosto e pescoço", "antes-trabalho", TODO, "pele"),
  item("mobilidade-quadril", "Mobilidade de quadril", "5 a 8 min · borboleta + 90/90", "antes-trabalho", TODO, "mobilidade"),
  item("como-sentar", "Posição da vez", "troque a cada pausa", "no-trabalho", UTIL, "trabalho"),
  item("pausas", "Pausas", "levantar a cada ~45 min", "no-trabalho", UTIL, "trabalho"),
  item("olhos", "20-20-20", "olhar longe a cada 20 min", "no-trabalho", UTIL, "trabalho"),
  item("almoco", "Almoço", "12h, marmita", "no-trabalho", UTIL, "comida"),
  item("rpg-preparo", "Preparar a mesa", "no tempo parado", "no-trabalho", UTIL, "rpg"),
  treino("inferior-a", "Inferior A", "glúteo pesado: hip thrust e leg press", 1, "inferior"),
  treino("superior-a", "Superior A", "costas e peito de cima", 2, "superior"),
  treino("inferior-b", "Inferior B", "glúteo e parte de trás da coxa", 3, "inferior"),
  treino("superior-b", "Superior B", "costas, peito de cima e ombro de trás", 4, "superior"),
  treino("inferior-c", "Inferior C", "glúteo pesado e frente da coxa", 5, "inferior"),
  item("caes", "Passeio com os cães", "conta como passos", "depois-trabalho", TODO, "caes"),
  item("lanche", "Lanche planejado", "no lugar de beliscar", "depois-trabalho", UTIL, "comida"),
  item("desenho", "Desenho", "1 lição da semana", "no-trabalho", [6], "desenho"),
  item("gravar", "Gravar conteúdo", "notícias e memes", "no-trabalho", [0], "conteudo"),
  item("mesa-rpg", "Mesa de RPG", "a partir das 15h", "depois-trabalho", [6], "rpg", "A"),
  item("lanche-mesa", "Lanche da mesa", "marmita quente ou wrap frio", "depois-trabalho", [6], "comida", "A"),
  item("amendoim", "Amendoim porcionado", "~30 g", "depois-trabalho", [6], "comida", "A"),
  item("cozinhar", "Cozinhar a dois", "prato do rodízio", "depois-trabalho", [6], "comida", "B"),
  item("sobremesa", "Sobremesa", "porção controlada", "depois-trabalho", [6], "comida", "B"),
  item("pc-desligado", "PC desligado", "antes da luz apagada", "antes-dormir", VESPERA, "sono"),
  item("pele-noite", "Pele à noite", "sabonete suave + creme", "antes-dormir", TODO, "pele"),
  item("leitura", "Leitura", "30 min antes de dormir", "antes-dormir", VESPERA, "leitura"),
  item("gastos", "Anotar gastos", "2 min", "antes-dormir", TODO, "financas"),
  item("luz-apagada", "Luz apagada", "no horário da sua etapa", "antes-dormir", VESPERA, "sono"),
];
