import type { Atributo } from "@/catalogo/tipos";
import { HABITO, HABITO_UTIL, METAS_NIVEL as N, SONO_RAMPA } from "../objetivo/metas";
import { calc, decl, diasFeitos, medidaMax, niveis, num, treinosSemanaDe } from "./ajuda";
import { ORDEM_POSICOES } from "./trabalho";
import { POSICOES_DE_PRESENCA } from "./gingado";
import { TREINOS } from "./treinos";

const I = N.inferior;
// Objetivo §4: "3 treinos DE BAIXO por semana". Os treinos de baixo são os de id `inferior-*`, em todas as fases
// (treinos.ts e treinos-fases.ts; o teste do perfil fixa a lista).
const TREINOS_DE_BAIXO = TREINOS.filter((t) => t.id.startsWith("inferior-")).map((t) => t.id);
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
    guias: ["i-joelho-na-parede"], // o teste do tornozelo (Task 4): decide a altura do calcanhar no agachamento
    niveis: niveis([
      [treinosSemanaDe("inferior-n2-treinos", I.treinosMinSemana, I.semanasSeguidas, TREINOS_DE_BAIXO, "de baixo"), cargaHipThrust("inferior-n2-carga", 0)],
      [cargaHipThrust("inferior-n3-carga", 1)],
      [calc("inferior-n4-quadril", `Quadril a partir de ${num(I.quadrilMin)} cm`, { tipo: "medida-min", medida: "quadril", valor: I.quadrilMin })],
    ]),
  },
  {
    ...simples("pele", "Pele", "petroleo", [
      // O N2 libera o gel da noite na compra (Produto.nivelMin). `nivelAtual` não tem memória: com `dias-feitos` uma semana
      // ruim derrubava o nível e tirava o produto da lista no meio do tubo. Declarado não cai (decisão da Task 3, carry 6b).
      [decl("pele-n2", `Protetor ${HABITO.dias} de ${HABITO.janelaDias} manhãs`)],
      [decl("pele-n3", "Gel da noite toda noite, sem irritar")],
      [decl("pele-n4", "Consulta com a dermatologista pras cicatrizes")],
    ]),
    guias: ["pele-gel-noite", "pele-calor", "pele-cicatrizes"], // Task 7: o gel da noite (N2); costas e axila no calor; cicatrizes (N4)
  },
  simples("superior", "Superior", "marinho", [
    [medidaMax("superior-n2", "ombro", N.superiorOmbroMax[0])],
    [medidaMax("superior-n3", "ombro", N.superiorOmbroMax[1])],
  ]),
  {
    ...simples("mobilidade", "Mobilidade avançada", "cobre", [
      // N2 (Task 13, G35): passou de declarado a dias-feitos do core profundo (item de todo dia); o id fica.
      [diasFeitos("mobilidade-n2", "core-profundo", HABITO)],
      [
        decl("mobilidade-n3-borboleta", `Borboleta até ${N.mobilidadeBorboletaMaxCm} cm`),
        decl("mobilidade-n3-ponte", `Ponte de uma perna ${N.mobilidadePonteS} s dos dois lados`),
      ],
      [decl("mobilidade-n4", "Resistência nas sessões longas")],
    ]),
    // Task 13: o fio entre as peças, os dois testes do N3, pelve e coluna, e a resistência do N4
    guias: ["mobilidade-fio", "borboleta-teste", "ponte-60", "pelve-coluna", "resistencia-posicoes"],
  },
  {
    ...simples("gingado", "Gingado", "marinho", [
      [decl("gingado-n2", "Postura em pé e sentar com presença no dia a dia")],
      [decl("gingado-n3", "Andar natural na rua, sem passarela")],
    ]),
    // Task 12: os três guias do gingado e, por referência, as 3 posições da cadeira que ensinam o sentar com presença
    guias: ["postura-em-pe", "caminhada", "sentar-com-presenca", ...POSICOES_DE_PRESENCA],
  },
  simples("comida", "Comida", "floresta", [
    [diasFeitos("comida-n2", "marmita", HABITO_UTIL)],
    [decl("comida-n3", "Lanches planejados no lugar de beliscar")],
    [decl("comida-n4", "Semana inteira dentro, sexta à noite livre")],
  ]),
  {
    // N2..N4 (Task 14, G35): passaram de declarados a dias-feitos da luz apagada (só vésperas de dia útil); os ids ficam.
    // A hora de cada noite é a da rampa (SONO_RAMPA), que o bloco mostra; o nível conta a constância.
    ...simples("sono", "Sono", "berinjela", N.sonoNoites.map((h, i) => [
      calc(`sono-n${i + 2}`, `Luz apagada ${h.dias} noites em ${h.janelaDias / 7} semanas`, {
        tipo: "dias-feitos", item: "luz-apagada", dias: h.dias, janelaDias: h.janelaDias,
      }),
    ])),
    guias: ["sono-rampa", "sono-noite"], // Task 14
  },
  {
    ...simples("trabalho", "Trabalho", "petroleo", [
      [decl("trabalho-n2", "Levantar várias vezes no expediente")],
      [diasFeitos("trabalho-n3", "pausas", HABITO_UTIL)],
    ]),
    guias: ["como-sentar", ...ORDEM_POSICOES], // Task 11: o guia de sentar e as 7 posições da vez
  },
  {
    ...simples("pelos", "Pelos", "oliva", [
      [decl("pelos-n2", "Aparador no lugar da lâmina")],
      [decl("pelos-n3", "Laser no rosto começou")],
      [decl("pelos-n4", "Laser no corpo começou")],
    ]),
    guias: ["foliculite", "laser-rosto", "laser-corpo"], // Task 9
  },
  {
    ...simples("cabelo", "Cabelo", "cobre", [
      [decl("cabelo-n2", "Rotina de cacho toda semana")],
      [decl("cabelo-n3", "Comprimento de rabinho")],
      [decl("cabelo-n4", "Rabo alto cheio")],
    ]),
    guias: ["cabelo-meta", "cabelo-corte", "cabelo-cronograma"], // Task 8
  },
  {
    ...simples("estilo", "Estilo", "tijolo", [
      [decl("estilo-n2", "Paleta confirmada nos 3 testes")],
      [decl("estilo-n3", "Um visual completo por estilo")],
    ]),
    // Task 10: os 3 testes primeiro (são o degrau 1), depois a paleta, os degraus e o tamanho
    guias: ["teste-branco-creme", "teste-tijolo-vinho", "teste-aluminio-cobre", "paleta", "estilo-degraus", "estilo-medidas"],
  },
  {
    ...simples("consultas", "Consultas", "oliva", [
      [decl("consultas-n2", "Na fila do atendimento")],
      [decl("consultas-n3", "Acompanhamento em dia")],
      [decl("consultas-n4", "Exames e reserva feitos")],
      [decl("consultas-n5", "Tratamento começou")],
    ]),
    guias: ["por-que-agora", "seis-meses-antes", "laser-antes", "o-que-confirmar"], // Task 20
  },
  simples("caes", "Cães", "cobre", [[diasFeitos("caes-n2", "caes", HABITO)]]),
  simples("leitura", "Leitura", "berinjela", [
    [diasFeitos("leitura-n2", "leitura", HABITO_UTIL)],
    [decl("leitura-n3", `${SONO_RAMPA.leituraMin} min antes de dormir virou rotina`)],
  ]),
  simples("desenho", "Desenho", "cobre", [[diasFeitos("desenho-n2", "desenho", N.desenho)]]),
  { ...simples("rpg", "RPG", "floresta", [[decl("rpg-n2", "Sistema próprio em jogo")]]), guias: ["rpg-mesas", "rpg-sistemas"] }, // Task 17
  {
    ...simples("conteudo", "Conteúdo", "tijolo", [
      [decl("conteudo-n2", "Identidade visual pronta")],
      [decl("conteudo-n3", "Postagem toda sexta")],
      [decl("conteudo-n4", "Gameplay no ar")],
    ]),
    guias: ["gameplay"], // Task 18: o guia do N4
  },
  {
    ...simples("financas", "Finanças", "oliva", [
      [diasFeitos("financas-n2", "gastos", HABITO)],
      [decl("financas-n3", "Plano das contas")],
      [decl("financas-n4", "Reserva pros itens grandes")],
    ]),
    guias: ["plano-contas", "reserva-grande"], // Task 19: o N3 e o N4 (método, nunca os números dela)
  },
  simples("peito", "Peito", "berinjela", [
    [decl("peito-n2", `Peito de cima no treino por ${N.peito.semanas} semanas`)],
    [decl("peito-n3", "Próximo passo decidido")],
  ]),
  {
    ...simples("danca", "Dança", "berinjela", [
      [decl("danca-n2", "Uma música inteira")],
      [decl("danca-n3", "Dançar numa festa")],
    ]),
    guias: ["uma-musica"], // Task 12
  },
  // N2 (Task 21, rodada 1): conta o Cantarolar, vezesSemana × semanas na janela das semanas.
  // N3 (Task 3): o resultado é falar na voz treinada, não só treinar; frequência sozinha não mostra isso.
  {
    ...simples("voz", "Voz", "marinho", [
      [diasFeitos("voz-n2", "voz-tom", { dias: N.voz.vezesSemana * N.voz.semanas, janelaDias: N.voz.semanas * 7 })],
      [decl("voz-n3", "Uma conversa inteira na voz treinada")],
    ]),
    guias: ["voz-ressonancia", "voz-conversa"], // Task 21
  },
];
