import type { Atributo } from "@/catalogo/tipos";
import { HABITO, HABITO_UTIL, METAS_NIVEL as N } from "../objetivo/metas";
import { calc, decl, diasFeitos, medidaMax, niveis, num, treinosSemana } from "./ajuda";

const I = N.inferior;
const cargaHipThrust = (id: string, i: 0 | 1) =>
  calc(
    id,
    `Hip thrust: ${num(I.hipThrustMaquinaFator[i])}× o peso na máquina ou ${num(I.hipThrustFator[i])}× com barra, por ${I.hipThrustReps} repetições`,
    {
      tipo: "qualquer",
      regras: [
        { tipo: "carga-relativa", exercicio: "hip-thrust-maquina", fatorPeso: I.hipThrustMaquinaFator[i], reps: I.hipThrustReps },
        { tipo: "carga-relativa", exercicio: "hip-thrust", fatorPeso: I.hipThrustFator[i], reps: I.hipThrustReps },
      ],
    },
  );

const simples = (id: string, nome: string, cor: Atributo["cor"], criterios: Atributo["niveis"][number]["criterios"][]): Atributo => ({
  id, nome, cor, niveis: niveis(criterios),
});

export const ATRIBUTOS: Atributo[] = [
  {
    id: "cintura", nome: "Cintura", cor: "tijolo",
    niveis: niveis(
      N.cintura.map((v, i) => [medidaMax(`cintura-n${i + 2}`, "cinturaFina", v)]),
      N.cintura.map((v) => `≤ ${v}`),
    ),
  },
  {
    id: "inferior", nome: "Inferior", cor: "floresta",
    niveis: niveis([
      [treinosSemana("inferior-n2-treinos", I.treinosMinSemana, I.semanasSeguidas), cargaHipThrust("inferior-n2-carga", 0)],
      [cargaHipThrust("inferior-n3-carga", 1)],
      [calc("inferior-n4-quadril", `Quadril a partir de ${num(I.quadrilMin)} cm`, { tipo: "medida-min", medida: "quadril", valor: I.quadrilMin })],
    ]),
  },
  simples("pele", "Pele", "petroleo", [
    [diasFeitos("pele-n2", "protetor", HABITO)],
    [decl("pele-n3", "Creme da noite 3 vezes por semana")],
    [decl("pele-n4", "Consulta com a dermatologista")],
  ]),
  simples("superior", "Superior", "marinho", [
    [medidaMax("superior-n2", "ombro", N.superiorOmbroMax[0])],
    [medidaMax("superior-n3", "ombro", N.superiorOmbroMax[1])],
  ]),
  simples("mobilidade", "Mobilidade avançada", "cobre", [
    [decl("mobilidade-n2", "Contrair e soltar com controle")],
    [
      decl("mobilidade-n3-borboleta", `Borboleta até ${N.mobilidadeBorboletaMaxCm} cm`),
      decl("mobilidade-n3-ponte", `Ponte de uma perna ${N.mobilidadePonteS} s dos dois lados`),
    ],
    [decl("mobilidade-n4", "Resistência nas sessões longas")],
  ]),
  simples("gingado", "Gingado", "marinho", [
    [decl("gingado-n2", "Postura em pé no dia a dia")],
    [decl("gingado-n3", "Andar natural na rua")],
  ]),
  simples("comida", "Comida", "floresta", [
    [diasFeitos("comida-n2", "marmita", HABITO_UTIL)],
    [decl("comida-n3", "Lanche planejado no lugar de beliscar")],
    [decl("comida-n4", "Semana inteira dentro, sexta livre")],
  ]),
  simples("sono", "Sono", "berinjela", N.sono.map((h, i) => [decl(`sono-n${i + 2}`, `Dormir às ${h} por 4 semanas`)])),
  simples("trabalho", "Trabalho", "petroleo", [
    [decl("trabalho-n2", "Levantar várias vezes no expediente")],
    [diasFeitos("trabalho-n3", "pausas", HABITO_UTIL)],
  ]),
  simples("pelos", "Pelos", "oliva", [
    [decl("pelos-n2", "Aparador no lugar da lâmina")],
    [decl("pelos-n3", "Laser no rosto começou")],
    [decl("pelos-n4", "Laser no corpo começou")],
  ]),
  simples("cabelo", "Cabelo", "cobre", [
    [decl("cabelo-n2", "Rotina de cacho toda semana")],
    [decl("cabelo-n3", "Comprimento de rabinho")],
    [decl("cabelo-n4", "Rabo alto cheio")],
  ]),
  simples("estilo", "Estilo", "tijolo", [
    [decl("estilo-n2", "Paleta confirmada nos 3 testes")],
    [decl("estilo-n3", "Um visual completo por estilo")],
  ]),
  simples("consultas", "Consultas", "oliva", [
    [decl("consultas-n2", "Na fila do atendimento")],
    [decl("consultas-n3", "Acompanhamento em dia")],
    [decl("consultas-n4", "Exames e reserva feitos")],
    [decl("consultas-n5", "Tratamento começou")],
  ]),
  simples("caes", "Cães", "cobre", [[diasFeitos("caes-n2", "caes", HABITO)]]),
  simples("leitura", "Leitura", "berinjela", [
    [diasFeitos("leitura-n2", "leitura", HABITO_UTIL)],
    [decl("leitura-n3", "30 min antes de dormir virou rotina")],
  ]),
  simples("desenho", "Desenho", "cobre", [[diasFeitos("desenho-n2", "desenho", N.desenho)]]),
  simples("rpg", "RPG", "floresta", [[decl("rpg-n2", "Sistema próprio em jogo")]]),
  simples("conteudo", "Conteúdo", "tijolo", [
    [decl("conteudo-n2", "Identidade visual pronta")],
    [decl("conteudo-n3", "Postagem toda sexta")],
    [decl("conteudo-n4", "Gameplay no ar")],
  ]),
  simples("financas", "Finanças", "oliva", [
    [diasFeitos("financas-n2", "gastos", HABITO)],
    [decl("financas-n3", "Plano das contas")],
    [decl("financas-n4", "Reserva pros itens grandes")],
  ]),
  simples("peito", "Peito", "berinjela", [
    [decl("peito-n2", "Peito de cima no treino por 8 semanas")],
    [decl("peito-n3", "Próximo passo decidido")],
  ]),
  simples("danca", "Dança", "berinjela", [
    [decl("danca-n2", "Uma música inteira")],
    [decl("danca-n3", "Dançar numa festa")],
  ]),
  simples("voz", "Voz", "marinho", [[decl("voz-n2", "Treino 3 vezes por semana por 4 semanas")]]),
];
