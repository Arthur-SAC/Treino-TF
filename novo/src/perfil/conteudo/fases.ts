import type { Fase } from "@/catalogo/tipos";
import { METAS_FASE as M } from "../objetivo/metas";
import { medidaMax, decl, treinosSemana, calc, num } from "./ajuda";
import { ATRIBUTOS } from "./atributos";
import { ITENS_CABELO } from "./cabelo";
import { ITENS_COMIDA } from "./comida";
import { ITENS_CONSULTAS } from "./consultas";
import { ITENS_ESTILO } from "./estilo";
import { ITENS_MOBILIDADE } from "./mobilidade";
import { ITENS_VOZ, VOZ_DA_CONSTRUCAO } from "./voz";
import { ITENS_SONO } from "./sono";
import { ITENS_LEITURA } from "./leitura";
import { ITENS_DESENHO } from "./desenho";
import { ITENS_RPG } from "./rpg";
import { ITENS_CONTEUDO } from "./conteudo-area";
import { ITENS_FINANCAS } from "./financas";
import { ITENS_PELE } from "./pele";
import { ITENS_PELOS } from "./pelos";
import { ITENS_TRABALHO } from "./trabalho";
import { DA_CONSTRUCAO_EM_DIANTE, ITENS_GINGADO } from "./gingado";
import { ITENS_MOVIMENTO, ITENS_TREINO_POR_FASE } from "./treino";

// A montagem das 6 fases (E6, Task 2; pre-flight G2): não é fatia de área. Importa as listas de itens das fatias
// (as fatias nunca importam este arquivo) e diz, por fase, quais itens e atributos entram. Toda Task de área que
// cria item o põe nas fases aqui. Os itens seguem a ordem da junção (conteudo/index.ts).
// Cada fase leva só os itens treino-* dos treinos dela (Task 4; fim do B4) e os itens do dia de todas as fases.
const todos = ATRIBUTOS.map((a) => a.id);
// Os itens do dia (comida, pele, cabelo, pelos, estilo, hábitos, conteúdo, finanças, consultas e voz) na ordem em que ela vive o dia dentro de cada período (o Início segue
// Fase.itens). Item fora desta lista vai pro fim, na ordem da junção.
const ORDEM_DO_DIA = [
  "cafe", "creatina", "marmita", "protetor",
  "como-sentar", "pausas", "olhos", "consultas-passo", "agua-do-dia", "almoco", "vitamina-d", "rpg-preparo", "lanche-pre", "protetor-tarde", "desenho", "identidade-visual", "gravar",
  "gingado-caminhada", "lanche", "cabelo-lavar", "mascara", "jantar", "mesa-rpg", "lanche-mesa", "amendoim", "jantar-fds", "cozinhar", "sobremesa",
  "danca-livre", "rebolado", "voz-aquecimento", "voz-tom", "voz-leitura", "estilo-semana", "postar",
  "pc-desligado", "aparador", "depilar-pernas", "pele-noite", "cabelo-noite", "leitura", "gastos", "core-profundo", "luz-apagada",
];
const posicao = (id: string) => {
  const n = ORDEM_DO_DIA.indexOf(id);
  return n === -1 ? ORDEM_DO_DIA.length : n;
};
const DO_DIA = [...ITENS_COMIDA, ...ITENS_PELE, ...ITENS_CABELO, ...ITENS_PELOS, ...ITENS_ESTILO, ...ITENS_TRABALHO, ...ITENS_GINGADO, ...ITENS_MOBILIDADE, ...ITENS_SONO, ...ITENS_LEITURA, ...ITENS_DESENHO, ...ITENS_RPG, ...ITENS_CONTEUDO, ...ITENS_FINANCAS, ...ITENS_CONSULTAS, ...ITENS_VOZ].map((i) => i.id).sort((a, b) => posicao(a) - posicao(b));
// Dança (Task 12): o item opcional em todas as fases; o rebolado da Construção em diante.
// Consultas (Task 20): o telefonema de segunda da Fundação até o primeiro ano (Adaptação), quando o acompanhamento e
// os exames de controle são mais frequentes; em Forma e Manutenção as consultas viram rotina e o item sai do dia.
const ATE_A_ADAPTACAO = new Set(ITENS_CONSULTAS.map((i) => i.id));
// Voz (Task 21): os 3 itens da Construção em diante ([F2]), como o rebolado.
const SO_DEPOIS_DA_FUNDACAO = [...DA_CONSTRUCAO_EM_DIANTE, ...VOZ_DA_CONSTRUCAO];
const daFase = (fase: string) =>
  DO_DIA.filter((id) => fase !== "fundacao" || !SO_DEPOIS_DA_FUNDACAO.includes(id))
    .filter((id) => !ATE_A_ADAPTACAO.has(id) || !["forma", "manutencao"].includes(fase));
const itensDa = (fase: string) => [...(ITENS_TREINO_POR_FASE[fase] ?? []).map((i) => i.id), ...ITENS_MOVIMENTO.map((i) => i.id), ...daFase(fase)];
// Fundação sem peito, voz e dança ([F2] do objetivo). Da dança, na Fundação, fica só o item opcional: uma música, dia
// livre, sem cobrança (item `danca-livre` da Task 12, com `opcional`: fora da conta do período). O atributo de Dança,
// com os níveis, entra a partir da Construção (OBJETIVO §5, decisão dela de 2026-12-18).
const f1 = todos.filter((id) => !["peito", "voz", "danca"].includes(id));

export const FASES: Fase[] = [
  {
    id: "fundacao", nome: "Fundação",
    descricao: "Tirar a barriga e criar o hábito: déficit moderado sem cortar prato, máquina primeiro e técnica antes da carga.",
    atributos: f1, itens: itensDa("fundacao"),
    criteriosSaida: [
      medidaMax("saida-f1-cintura", "cinturaFina", M.fundacao.cinturaFinaMax),
      medidaMax("saida-f1-peso", "peso", M.fundacao.pesoMax),
      treinosSemana("saida-f1-treinos", M.fundacao.treinosMinSemana, M.fundacao.semanasSeguidas),
    ],
  },
  {
    id: "construcao", nome: "Construção",
    descricao: "O máximo de glúteo e coxa: o músculo feito agora é o que fica. Peso livre vira o preferido e a comida sobe pra perto da manutenção.",
    atributos: todos, itens: itensDa("construcao"),
    criteriosSaida: [
      medidaMax("saida-f2-cintura", "cinturaFina", M.construcao.cinturaFinaMax),
      calc("saida-f2-quadril", `Quadril a partir de ${num(M.construcao.quadrilMin)} cm`, { tipo: "medida-min", medida: "quadril", valor: M.construcao.quadrilMin }),
      calc("saida-f2-razao", `Cintura ÷ quadril até ${num(M.construcao.razaoCinturaQuadrilMax)}`, { tipo: "razao-max", num: "cinturaFina", den: "quadril", valor: M.construcao.razaoCinturaQuadrilMax }),
    ],
  },
  {
    id: "preparacao", nome: "Preparação",
    descricao: "Os meses finais da Construção: exames, reserva e data marcada. O treino continua o da Construção, pra manter o ganho.",
    atributos: todos, itens: itensDa("preparacao"),
    criteriosSaida: [decl("saida-f3-exames", "Exames e reserva feitos"), decl("saida-f3-data", "Data de início marcada")],
  },
  {
    id: "adaptacao", nome: "Adaptação",
    descricao: "O primeiro ano: segurar o músculo com treino pesado e menos volume; as metas de força viram manter. Escrita com antecedência, como a melhor estimativa.",
    atributos: todos, itens: itensDa("adaptacao"), revisarAoChegar: true,
    criteriosSaida: [decl("saida-f4-ano", "Primeiro ano completo")],
  },
  {
    id: "forma", nome: "Forma",
    descricao: "Do primeiro ao terceiro ano: moldar glúteo, cintura e postura, com o glúteo em manutenção alta. Escrita com antecedência, como a melhor estimativa.",
    atributos: todos, itens: itensDa("forma"), revisarAoChegar: true,
    criteriosSaida: [decl("saida-f5-forma", "Forma estabilizada")],
  },
  {
    id: "manutencao", nome: "Manutenção",
    descricao: "Manter o que você construiu; o resto, se e quando você decidir. Escrita com antecedência, como a melhor estimativa.",
    atributos: todos, itens: itensDa("manutencao"), revisarAoChegar: true,
    criteriosSaida: [],
  },
];
