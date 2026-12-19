import { CATALOGO, validarPerfil } from "@/catalogo";
import type { Exercicio, PrescricaoExercicio, Treino } from "@/catalogo/tipos";
import { ABDUTORA_DIAS_MIN, ABDUTORA_SERIES_DIA_MIN, contrariaObjetivo, MIOLO_FORCA_MAX_MIN, PERFIL, SERIES_SEMANA_POR_FASE } from "@perfil";

// A régua do objetivo (docs/OBJETIVO.md §2, §4 e §8 item 3) aplicada ao catálogo real.
// Toda conta vale pra QUALQUER escolha: preferida ou qualquer alternativa, em cada prescrição.

const ex = (id: string): Exercicio => {
  const e = CATALOGO.exercicios.find((x) => x.id === id);
  if (!e) throw new Error(`exercício ${id} não existe`);
  return e;
};
const daFase = (fase: string) => CATALOGO.treinos.filter((t) => t.fase === fase);
const opcoes = (p: PrescricaoExercicio) => [p.exercicio, ...p.alternativas];
/** A ponte de um lado só é preparo do lado direito: não conta nas faixas. */
const contam = (t: Treino) => t.exercicios.filter((p) => !p.ladoExtra);

/** Menor e maior total semanal de séries que satisfazem `conta`, entre todas as combinações de escolha. */
function faixaPossivel(treinos: Treino[], conta: (e: Exercicio) => boolean): [number, number] {
  let min = 0;
  let max = 0;
  for (const p of treinos.flatMap(contam)) {
    const valores = opcoes(p).map((id) => (conta(ex(id)) ? p.series : 0));
    min += Math.min(...valores);
    max += Math.max(...valores);
  }
  return [min, max];
}

const FLEXORA = /flexora/;
const STIFF = /stiff|good morning|good-morning|rdl|terra/;

// Cada fase com treino tem a sua faixa por grupo em metas.ts (Fundação e Construção do OBJETIVO §8; Preparação igual à
// Construção; as três depois da TH são a melhor estimativa). A régua vale em todas.
describe.each(Object.entries(SERIES_SEMANA_POR_FASE))("o treino da fase %s dentro das faixas do objetivo", (fase, faixas) => {
  const treinos = daFase(fase);
  it("a fase tem os 5 treinos da semana", () => expect(treinos.map((t) => t.diaSemana)).toEqual([1, 2, 3, 4, 5]));

  for (const [grupo, [lo, hi]] of Object.entries(faixas)) {
    it(`${grupo}: ${lo} a ${hi} séries por semana, com a preferida ou qualquer alternativa`, () => {
      const [min, max] = faixaPossivel(treinos, (e) => e.grupo === grupo);
      expect(min, `${grupo} mínimo possível`).toBeGreaterThanOrEqual(lo);
      expect(max, `${grupo} máximo possível`).toBeLessThanOrEqual(hi);
    });
  }

  it("todo grupo treinado na fase com faixa, fora ombro de trás, core e mobilidade", () => {
    const grupos = new Set(treinos.flatMap(contam).flatMap((p) => opcoes(p).map((id) => ex(id).grupo)));
    // Peito tem faixa em toda fase: ~6 na Fundação (decisão dela, 2026-12-19), cheio a partir da Construção.
    const semFaixa = ["ombro-post", "core", "mobilidade"];
    for (const g of grupos) if (!semFaixa.includes(g)) expect(Object.keys(faixas), g).toContain(g);
  });

  it("posterior: flexora > stiff em qualquer combinação (OBJETIVO §2: principalmente flexora)", () => {
    // pior caso por prescrição: a escolha que menos favorece a flexora
    let folga = 0;
    for (const p of treinos.flatMap(contam)) {
      folga += Math.min(...opcoes(p).map((id) => (FLEXORA.test(id) ? p.series : 0) - (STIFF.test(id) ? p.series : 0)));
    }
    expect(folga).toBeGreaterThan(0);
  });

  it(`abdução (glúteo médio) em pelo menos ${ABDUTORA_DIAS_MIN} dias, com ${ABDUTORA_SERIES_DIA_MIN}+ séries no dia, com qualquer escolha (OBJETIVO §2: abdutora 3x/semana, sem volume simbólico)`, () => {
    const dias = treinos.filter((t) => {
      const series = t.exercicios
        .filter((p) => opcoes(p).every((id) => ex(id).grupo === "gluteo-medio"))
        .reduce((s, p) => s + p.series, 0);
      return series >= ABDUTORA_SERIES_DIA_MIN;
    });
    expect(dias.length).toBeGreaterThanOrEqual(ABDUTORA_DIAS_MIN);
  });
});

describe("a régua do que evitar", () => {

  it("nenhum exercício do catálogo (preferido ou alternativa) contraria o objetivo na fase de cada treino que o usa", () => {
    const fasesDe = new Map<string, Set<string>>();
    for (const t of CATALOGO.treinos) for (const p of t.exercicios) for (const id of opcoes(p)) fasesDe.set(id, (fasesDe.get(id) ?? new Set()).add(t.fase));
    for (const e of CATALOGO.exercicios) {
      // o que nenhum treino usa é conferido em todas as fases, como no validador
      for (const fase of fasesDe.get(e.id) ?? CATALOGO.fases.map((f) => f.id)) expect(contrariaObjetivo(e, fase), `${e.id} na ${fase}`).toEqual([]);
    }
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
    for (const p of proibidos) expect(contrariaObjetivo(p, "fundacao").length, p.nome).toBeGreaterThan(0);
    for (const ok of [
      "Remada baixa na polia", "Supino inclinado na máquina", "Supino inclinado com halteres", "Chest press inclinado",
      "Elevação de quadril na prancha lateral", "Extensão lombar no banco 45°", "Leg curl", "Leg curl sentado",
      "Mesa flexora", "Flexora sentada", "Crucifixo inclinado com halteres",
    ]) {
      expect(contrariaObjetivo({ id: "ok", nome: ok }, "fundacao"), ok).toEqual([]);
    }
    for (const id of ["leg-curl", "supino-inclinado-maquina", "flexora-deitada"]) expect(contrariaObjetivo({ id, nome: "ok" }, "fundacao"), id).toEqual([]);
  });

  it("braço (roscas, tríceps, pegada, carregamentos) contraria o objetivo na Fundação e não na Construção (OBJETIVO §2)", () => {
    const braco = [
      { id: "x1", nome: "Rosca direta" },
      { id: "x2", nome: "Tríceps na polia" },
      { id: "x3", nome: "Mergulho nas paralelas" },
      { id: "x4", nome: "Pegada na barra" },
      { id: "pegada-anilha", nome: "Antebraço" },
      { id: "x5", nome: "Hand grip" },
      { id: "x6", nome: "Suspensão na barra" },
      { id: "x7", nome: "Farmer walk" },
      { id: "x8", nome: "Caminhada do fazendeiro" },
      { id: "x9", nome: "Carregamento frontal" },
      { id: "x10", nome: "Suitcase carry" },
    ];
    for (const e of braco) {
      expect(contrariaObjetivo(e, "fundacao").length, `${e.nome} na Fundação`).toBeGreaterThan(0);
      expect(contrariaObjetivo(e, "construcao"), `${e.nome} na Construção`).toEqual([]);
    }
    // "pegada" que só descreve a pegada de outro exercício não é exercício de pegada
    for (const nome of ["Remada baixa pegada neutra", "Remada na máquina com pegada aberta", "Remada curvada pegada supinada"]) {
      expect(contrariaObjetivo({ id: "ok", nome }, "fundacao"), nome).toEqual([]);
    }
    expect(contrariaObjetivo({ id: "remada-pegada-neutra", nome: "ok" }, "fundacao")).toEqual([]);
  });

  it("as outras linhas do objetivo valem em todas as fases", () => {
    for (const fase of CATALOGO.fases.map((f) => f.id)) {
      for (const nome of ["Puxada na frente", "Supino reto", "Desenvolvimento com halteres", "Elevação lateral", "Encolhimento", "Remada alta", "Russian twist"]) {
        expect(contrariaObjetivo({ id: "x", nome }, fase).length, `${nome} na ${fase}`).toBeGreaterThan(0);
      }
    }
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
  it.each(CATALOGO.treinos.map((t) => t.id))(
    `%s cabe em ${MIOLO_FORCA_MAX_MIN} min mesmo trocando tudo pela alternativa mais demorada`,
    (id) => {
      const t = CATALOGO.treinos.find((x) => x.id === id) as Treino;
      expect(mioloPiorCasoMin(t)).toBeLessThanOrEqual(MIOLO_FORCA_MAX_MIN);
    },
  );
});
