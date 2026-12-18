import type { Fase } from "@/catalogo/tipos";
import { METAS_FASE as M } from "../objetivo/metas";
import { medidaMax, decl, treinosSemana, calc, num } from "./ajuda";
import { ATRIBUTOS } from "./atributos";
import { ITENS } from "./itens";

const todos = ATRIBUTOS.map((a) => a.id);
const itens = ITENS.map((i) => i.id);
const f1 = todos.filter((id) => !["peito", "danca", "voz"].includes(id));

export const FASES: Fase[] = [
  {
    id: "fundacao", nome: "Fundação",
    descricao: "Cintura, peso e treino de pé: a base de todo o resto.",
    atributos: f1, itens,
    criteriosSaida: [
      medidaMax("saida-f1-cintura", "cinturaFina", M.fundacao.cinturaFinaMax),
      medidaMax("saida-f1-peso", "peso", M.fundacao.pesoMax),
      treinosSemana("saida-f1-treinos", M.fundacao.treinosMinSemana, M.fundacao.semanasSeguidas),
    ],
  },
  {
    id: "construcao", nome: "Construção",
    descricao: "Quadril e glúteo crescendo com a cintura fina.",
    atributos: todos, itens,
    criteriosSaida: [
      medidaMax("saida-f2-cintura", "cinturaFina", M.construcao.cinturaFinaMax),
      calc("saida-f2-quadril", `Quadril a partir de ${num(M.construcao.quadrilMin)} cm`, { tipo: "medida-min", medida: "quadril", valor: M.construcao.quadrilMin }),
      calc("saida-f2-razao", `Cintura ÷ quadril até ${num(M.construcao.razaoCinturaQuadrilMax)}`, { tipo: "razao-max", num: "cinturaFina", den: "quadril", valor: M.construcao.razaoCinturaQuadrilMax }),
    ],
  },
  {
    id: "preparacao", nome: "Preparação",
    descricao: "Exames feitos e data marcada antes do próximo passo.",
    atributos: todos, itens,
    criteriosSaida: [decl("saida-f3-exames", "Exames e reserva feitos"), decl("saida-f3-data", "Data de início marcada")],
  },
  {
    id: "adaptacao", nome: "Adaptação",
    descricao: "O primeiro ano: acompanhar, ajustar e ter paciência.",
    atributos: todos, itens,
    criteriosSaida: [decl("saida-f4-ano", "Primeiro ano completo")],
  },
  {
    id: "forma", nome: "Forma",
    descricao: "O corpo assentando na forma que você desenhou.",
    atributos: todos, itens,
    criteriosSaida: [decl("saida-f5-forma", "Forma estabilizada")],
  },
  {
    id: "manutencao", nome: "Manutenção",
    descricao: "Manter o que você construiu, no seu ritmo.",
    atributos: todos, itens,
    criteriosSaida: [],
  },
];
