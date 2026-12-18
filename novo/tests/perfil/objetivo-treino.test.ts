import { CATALOGO, validarPerfil } from "@/catalogo";
import type { Exercicio, PrescricaoExercicio, Treino } from "@/catalogo/tipos";
import { ABDUTORA_DIAS_MIN, ABDUTORA_SERIES_DIA_MIN, contrariaObjetivo, MIOLO_FORCA_MAX_MIN, PERFIL, SERIES_SEMANA_FUNDACAO } from "@perfil";

// A régua do objetivo (docs/OBJETIVO.md §2, §4 e §8 item 3) aplicada ao catálogo real.
// Toda conta vale pra QUALQUER escolha: preferida ou qualquer alternativa, em cada prescrição.

const ex = (id: string): Exercicio => {
  const e = CATALOGO.exercicios.find((x) => x.id === id);
  if (!e) throw new Error(`exercício ${id} não existe`);
  return e;
};
const fundacao = CATALOGO.treinos.filter((t) => t.fase === "fundacao");
const opcoes = (p: PrescricaoExercicio) => [p.exercicio, ...p.alternativas];
/** A ponte de um lado só é preparo do lado direito: não conta nas faixas. */
const contam = (t: Treino) => t.exercicios.filter((p) => !p.ladoExtra);

/** Menor e maior total semanal de séries que satisfazem `conta`, entre todas as combinações de escolha. */
function faixaPossivel(conta: (e: Exercicio) => boolean): [number, number] {
  let min = 0;
  let max = 0;
  for (const p of fundacao.flatMap(contam)) {
    const valores = opcoes(p).map((id) => (conta(ex(id)) ? p.series : 0));
    min += Math.min(...valores);
    max += Math.max(...valores);
  }
  return [min, max];
}

const FLEXORA = /flexora/;
const STIFF = /stiff|good morning|good-morning|rdl|terra/;

describe("o treino da Fundação dentro das faixas do objetivo", () => {
  for (const [grupo, [lo, hi]] of Object.entries(SERIES_SEMANA_FUNDACAO)) {
    it(`${grupo}: ${lo} a ${hi} séries por semana, com a preferida ou qualquer alternativa`, () => {
      const [min, max] = faixaPossivel((e) => e.grupo === grupo);
      expect(min, `${grupo} mínimo possível`).toBeGreaterThanOrEqual(lo);
      expect(max, `${grupo} máximo possível`).toBeLessThanOrEqual(hi);
    });
  }

  it("posterior: flexora > stiff em qualquer combinação (OBJETIVO §2: principalmente flexora)", () => {
    // pior caso por prescrição: a escolha que menos favorece a flexora
    let folga = 0;
    for (const p of fundacao.flatMap(contam)) {
      folga += Math.min(...opcoes(p).map((id) => (FLEXORA.test(id) ? p.series : 0) - (STIFF.test(id) ? p.series : 0)));
    }
    expect(folga).toBeGreaterThan(0);
  });

  it(`abdução (glúteo médio) em pelo menos ${ABDUTORA_DIAS_MIN} dias, com ${ABDUTORA_SERIES_DIA_MIN}+ séries no dia, com qualquer escolha (OBJETIVO §2: abdutora 3x/semana, sem volume simbólico)`, () => {
    const dias = fundacao.filter((t) => {
      const series = t.exercicios
        .filter((p) => opcoes(p).every((id) => ex(id).grupo === "gluteo-medio"))
        .reduce((s, p) => s + p.series, 0);
      return series >= ABDUTORA_SERIES_DIA_MIN;
    });
    expect(dias.length).toBeGreaterThanOrEqual(ABDUTORA_DIAS_MIN);
  });

  it("nenhum exercício do catálogo (preferido ou alternativa) contraria o que o objetivo manda evitar", () => {
    for (const e of CATALOGO.exercicios) expect(contrariaObjetivo(e), e.id).toEqual([]);
  });

  it("o validador do perfil recusa exercício que o objetivo manda evitar, mesmo só como alternativa", () => {
    // Veio de tests/catalogo/validar-treino.test.ts, que agora roda com o perfil de exemplo.
    const [t0, ...outros] = CATALOGO.treinos;
    const [p0, ...resto] = t0.exercicios;
    const preferida = ex(p0.exercicio);
    const puxada: Exercicio = { id: "puxada-frente", nome: "Costas no cabo", instrucao: preferida.instrucao, grupo: preferida.grupo };
    const catalogo = {
      ...CATALOGO,
      exercicios: [...CATALOGO.exercicios, puxada],
      treinos: [{ ...t0, exercicios: [{ ...p0, alternativas: [...p0.alternativas, puxada.id] }, ...resto] }, ...outros],
    };
    expect(validarPerfil({ ...PERFIL, catalogo }).some((e) => e.startsWith('Exercício "puxada-frente": contraria o objetivo ('))).toBe(true);
  });

  it("a régua de evitar pega cada coisa proibida, por nome ou por id", () => {
    const proibidos = [
      // puxada vertical, qualquer nome
      { id: "x10", nome: "Puxadas" },
      { id: "pulley-frente", nome: "Costas" },
      { id: "x11", nome: "Pulley alto" },
      { id: "x12", nome: "Barra fixa" },
      { id: "x13", nome: "Barra fixa assistida" },
      { id: "x14", nome: "Graviton" },
      { id: "pull-up", nome: "Costas" },
      { id: "x15", nome: "Chin-up" },
      { id: "x16", nome: "Lat pulldown" },
      // supino plano ou declinado, chest press
      { id: "x17", nome: "Supino na máquina" },
      { id: "x18", nome: "Supino com halteres" },
      { id: "supino-maquina", nome: "Peito" },
      { id: "x19", nome: "Chest press" },
      { id: "x20", nome: "Supino declinado" },
      // ombro e braço por outros nomes
      { id: "x21", nome: "Elevação frontal" },
      { id: "x22", nome: "Arnold press" },
      { id: "x23", nome: "Lateral raise" },
      { id: "x24", nome: "Mergulho nas paralelas" },
      { id: "x25", nome: "Francês com halter" },
      { id: "x26", nome: "Russian twist" },
      { id: "x27", nome: "Flexão lateral com halter" },
      { id: "puxada-frente", nome: "Puxada na frente" },
      { id: "x1", nome: "Puxada com triângulo" },
      { id: "lat-pulldown", nome: "Costas no cabo" },
      { id: "x2", nome: "Desenvolvimento com halteres" },
      { id: "elevacao-lateral", nome: "Ombro" },
      { id: "x3", nome: "Encolhimento com barra" },
      { id: "x4", nome: "Remada alta na polia" },
      { id: "x5", nome: "Supino reto" },
      { id: "supino-declinado", nome: "Peito embaixo" },
      { id: "x6", nome: "Rosca direta" },
      { id: "x7", nome: "Tríceps na polia" },
      { id: "x8", nome: "Oblíquo com anilha" },
      { id: "x9", nome: "Carga acima da cabeça" },
    ];
    for (const p of proibidos) expect(contrariaObjetivo(p).length, p.nome).toBeGreaterThan(0);
    for (const ok of [
      "Remada baixa na polia", "Supino inclinado na máquina", "Supino inclinado com halteres", "Chest press inclinado",
      "Elevação de quadril na prancha lateral", "Extensão lombar no banco 45°", "Leg curl", "Leg curl sentado",
      "Mesa flexora", "Flexora sentada", "Crucifixo inclinado com halteres",
    ]) {
      expect(contrariaObjetivo({ id: "ok", nome: ok }), ok).toEqual([]);
    }
    for (const id of ["leg-curl", "supino-inclinado-maquina", "flexora-deitada"]) expect(contrariaObjetivo({ id, nome: "ok" }), id).toEqual([]);
  });
});

// Estimativa do miolo de força (OBJETIVO §4: ≤ 60 min). Cada série = descanso + execução; exercício de um lado
// por vez (a instrução manda "terminar um lado e trocar") leva o dobro de execução. Cada exercício soma a troca
// (andar, ajustar o aparelho, pôr o peso). As 2 séries de preparação ficam fora: são o bloco de preparação.
const EXECUCAO_S = 40;
const TROCA_S = 120;
const deUmLado = (id: string) => CATALOGO.instrucoes[ex(id).instrucao].passos.some((p) => /Termine um lado/.test(p));
const segundosDaSerie = (p: PrescricaoExercicio, id: string) => p.descansoS + (deUmLado(id) && !p.ladoExtra ? 2 : 1) * EXECUCAO_S;

/** Minutos do miolo no pior caso: em cada prescrição, a opção que mais demora. */
function mioloPiorCasoMin(t: Treino): number {
  const s = t.exercicios.reduce((soma, p) => soma + TROCA_S + p.series * Math.max(...opcoes(p).map((id) => segundosDaSerie(p, id))), 0);
  return s / 60;
}

describe("teto do miolo de força", () => {
  it.each(["inferior-a", "superior-a", "inferior-b", "superior-b", "inferior-c"])(
    `%s cabe em ${MIOLO_FORCA_MAX_MIN} min mesmo trocando tudo pela alternativa mais demorada`,
    (id) => {
      const t = CATALOGO.treinos.find((x) => x.id === id) as Treino;
      expect(mioloPiorCasoMin(t)).toBeLessThanOrEqual(MIOLO_FORCA_MAX_MIN);
    },
  );
});
