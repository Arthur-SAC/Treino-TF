import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import type { Exercicio, PrescricaoExercicio, Treino } from "@/catalogo/tipos";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { BRACO_REPS, BRACO_SERIES_MAX_TREINO, CAMINHADA_INCLINADA_MIN, PASSOS_DIA, SERIES_GLUTEO_SEMANA, SERIES_SEMANA_POR_FASE } from "@/perfil/objetivo/metas";

// E6, Task 4: o treino de todas as fases. O que já é coberto em outro lugar não se repete aqui (G30): faixas por grupo,
// flexora > stiff, abdução 3x e teto do miolo (objetivo-treino.test.ts); alternativas do mesmo grupo e ≥ 2 opções por
// academia (validador e treino-opcoes.test.ts); parciais e ajuste da Fundação (treino-conteudo.test.ts); esperas e
// número-alvo literal (catalogo-real.test.ts).

const fatia = FATIAS.treino;
const ex = (id: string): Exercicio => CATALOGO.exercicios.find((e) => e.id === id)!;
const opcoes = (p: PrescricaoExercicio) => [p.exercicio, ...p.alternativas];
const daFase = (fase: string): Treino[] => CATALOGO.treinos.filter((t) => t.fase === fase);
const FASES = CATALOGO.fases.map((f) => f.id);
const FUNDACAO_IDS = ["inferior-a", "superior-a", "inferior-b", "superior-b", "inferior-c"];

/** Barra ou halter. Caneleira, polia, máquina e o próprio corpo ficam fora. */
const PESO_LIVRE = new Set([
  "hip-thrust", "ponte-barra-chao", "agachamento-bulgaro", "stiff-halteres", "stiff-barra", "agachamento-goblet",
  "supino-inclinado-halteres", "remada-unilateral-halter", "remada-halteres-banco", "crucifixo-inclinado-halteres",
  "rosca-martelo", "rosca-alternada", "triceps-coice-halter", "triceps-testa-halteres",
]);
/** Feito em máquina ou polia: pelo nome (o "ajuste do aparelho" diz pino, banco, trava ou polia). */
const DE_MAQUINA_OU_POLIA = (e: Exercicio) =>
  /polia|m[áa]quina|cadeira|leg press|mesa flexora|flexora sentada|banco 45|voador|face pull|abdutora|adutora|pull-through/i.test(e.nome);
const PARCIAIS = "meias repetições na parte esticada";
const BRACO = ["biceps", "triceps"];

describe("treino de todas as fases (Task 4)", () => {
  it("sem erro da área no perfil inteiro", () => {
    const ids = [
      ...fatia.itens.map((i) => i.id),
      ...fatia.exercicios.map((e) => e.id),
      ...fatia.treinos.map((t) => t.id),
      ...Object.keys(fatia.instrucoes),
    ];
    expect(validarPerfil(PERFIL).filter((e) => ids.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("toda fase tem treino, e só os itens treino-* dos treinos dela; os 5 ids da Fundação não mudaram", () => {
    expect(daFase("fundacao").map((t) => t.id)).toEqual(FUNDACAO_IDS);
    for (const f of CATALOGO.fases) {
      const treinos = daFase(f.id);
      expect(treinos.length, f.id).toBeGreaterThanOrEqual(1);
      const doTreino = f.itens.filter((id) => id.startsWith("treino-"));
      expect(doTreino, f.id).toEqual(treinos.map((t) => `treino-${t.id}`));
      for (const id of doTreino) {
        const alvo = CATALOGO.itens.find((i) => i.id === id)?.alvo;
        expect(alvo?.tipo === "treino" && daFase(f.id).some((t) => t.id === alvo.treino), id).toBe(true);
      }
    }
  });

  it("toda fase tem faixa semanal por grupo em metas.ts", () => expect(Object.keys(SERIES_SEMANA_POR_FASE).sort()).toEqual([...FASES].sort()));

  it("Preparação continua o treino da Construção: as mesmas prescrições, dia a dia (OBJETIVO §5)", () => {
    const semId = (t: Treino) => ({ nome: t.nome, diaSemana: t.diaSemana, exercicios: t.exercicios });
    expect(daFase("preparacao").map(semId)).toEqual(daFase("construcao").map(semId));
  });

  it("na Construção, hip thrust, stiff, supino inclinado e remada têm preferida de peso livre com máquina ou polia na troca; búlgaro e goblet são preferidos", () => {
    const familias = [/hip-thrust|ponte-barra/, /stiff/, /supino-inclinado/, /remada-(unilateral|halteres)/];
    const prescricoes = daFase("construcao").flatMap((t) => t.exercicios);
    for (const re of familias) {
      const daFamilia = prescricoes.filter((p) => re.test(p.exercicio));
      expect(daFamilia.length, String(re)).toBeGreaterThan(0);
      for (const p of daFamilia) {
        expect(PESO_LIVRE.has(p.exercicio), p.exercicio).toBe(true);
        expect(p.alternativas.some((a) => DE_MAQUINA_OU_POLIA(ex(a))), `${p.exercicio}: máquina ou polia na troca`).toBe(true);
      }
    }
    const preferidas = new Set(prescricoes.map((p) => p.exercicio));
    for (const id of ["agachamento-bulgaro", "agachamento-goblet"]) expect(preferidas.has(id), id).toBe(true);
  });

  it("nenhum exercício de braço em treino da Fundação; da Construção em diante, braço leve: repetições de força, sem parciais, poucas séries", () => {
    for (const t of daFase("fundacao")) for (const p of t.exercicios) for (const id of opcoes(p)) expect(BRACO, `${t.id} ${id}`).not.toContain(ex(id).grupo);
    const doBraco = CATALOGO.treinos.filter((t) => t.fase !== "fundacao").flatMap((t) => t.exercicios).filter((p) => BRACO.includes(ex(p.exercicio).grupo));
    expect(doBraco.length).toBeGreaterThan(0);
    for (const p of doBraco) {
      expect(p.repsMin, p.exercicio).toBeGreaterThanOrEqual(BRACO_REPS[0]);
      expect(p.repsMax, p.exercicio).toBeLessThanOrEqual(BRACO_REPS[1]);
      expect(p.series, p.exercicio).toBeLessThanOrEqual(BRACO_SERIES_MAX_TREINO);
      expect(p.parciaisNaUltima, p.exercicio).toBeFalsy();
      for (const id of opcoes(p)) expect(CATALOGO.instrucoes[ex(id).instrucao].praRenderMais, id).toMatch(/duas repetições sobrando/);
    }
    // braço não entra em nenhum treino de baixo
    for (const t of CATALOGO.treinos.filter((x) => x.id.startsWith("inferior-"))) {
      for (const p of t.exercicios) expect(BRACO, `${t.id} ${p.exercicio}`).not.toContain(ex(p.exercicio).grupo);
    }
  });

  it("glúteo (máximo + médio) por semana: na Fundação em SERIES_GLUTEO_SEMANA; nas outras, na soma das faixas da fase", () => {
    for (const fase of FASES) {
      const n = daFase(fase).flatMap((t) => t.exercicios).filter((p) => !p.ladoExtra && ["gluteo", "gluteo-medio"].includes(ex(p.exercicio).grupo)).reduce((s, p) => s + p.series, 0);
      const f = SERIES_SEMANA_POR_FASE[fase as keyof typeof SERIES_SEMANA_POR_FASE];
      const [lo, hi] = fase === "fundacao" ? SERIES_GLUTEO_SEMANA : [f.gluteo[0] + f["gluteo-medio"][0], f.gluteo[1] + f["gluteo-medio"][1]];
      expect(n, fase).toBeGreaterThanOrEqual(lo);
      expect(n, fase).toBeLessThanOrEqual(hi);
    }
  });

  it("todo treino de baixo, em toda fase, começa pela ponte de uma perna só na direita", () => {
    const baixo = CATALOGO.treinos.filter((t) => t.id.startsWith("inferior-"));
    expect(baixo.length).toBe(3 * FASES.length);
    for (const t of baixo) expect(t.exercicios[0], t.id).toMatchObject({ exercicio: "ponte-unilateral", series: 2, ladoExtra: "direito" });
  });

  it("toda instrução de exercício em máquina ou polia tem ajuste do aparelho", () => {
    const deMaquina = CATALOGO.exercicios.filter(DE_MAQUINA_OU_POLIA);
    expect(deMaquina.length).toBeGreaterThan(20);
    for (const e of deMaquina) expect(CATALOGO.instrucoes[e.instrucao].ajusteAparelho?.trim(), e.id).toBeTruthy();
  });

  it("exercício semParciais nunca é a preferida de prescrição com parciais nem fala em meias repetições", () => {
    for (const p of CATALOGO.treinos.flatMap((t) => t.exercicios).filter((x) => x.parciaisNaUltima)) {
      expect(ex(p.exercicio).semParciais, p.exercicio).toBeUndefined();
    }
    for (const e of CATALOGO.exercicios.filter((x) => x.semParciais)) {
      expect(JSON.stringify(CATALOGO.instrucoes[e.instrucao]), e.id).not.toMatch(/meias repeti|parciais/i);
    }
  });

  it("nenhuma prescrição em segundos: todas em repetições inteiras, e nada de prancha parada", () => {
    for (const p of CATALOGO.treinos.flatMap((t) => t.exercicios)) {
      expect(Number.isInteger(p.repsMin) && Number.isInteger(p.repsMax) && p.repsMin >= 1, p.exercicio).toBe(true);
      expect(ex(p.exercicio).nome, p.exercicio).not.toMatch(/^prancha/i);
    }
  });

  it("ponte de uma perna e toda instrução com meias repetições levam evidenciaFraca", () => {
    expect(CATALOGO.instrucoes["i-ponte-unilateral"].evidenciaFraca).toBe(true);
    for (const e of CATALOGO.exercicios) {
      const ins = CATALOGO.instrucoes[e.instrucao];
      if (ins.praRenderMais.includes(PARCIAIS)) expect(ins.evidenciaFraca, e.id).toBe(true);
    }
  });

  it("todo dia de treino, em toda fase, fala de água e calor", () => {
    const doDia = [...new Set(CATALOGO.itens.filter((i) => i.alvo?.tipo === "treino").map((i) => i.instrucao))];
    expect(doDia.sort()).toEqual([
      "i-treino-inferior", "i-treino-inferior-construcao", "i-treino-inferior-th",
      "i-treino-superior", "i-treino-superior-construcao", "i-treino-superior-th",
    ]);
    for (const id of doDia) {
      const texto = JSON.stringify(CATALOGO.instrucoes[id]);
      expect(texto, id).toMatch(/garrafa/);
      expect(texto, id).toMatch(/calor/);
    }
    // a caminhada é item do dia: o dia de treino só aponta pra ela, sem cronômetro (não marca duas vezes)
    for (const id of doDia) {
      const ins = CATALOGO.instrucoes[id];
      const k = ins.passos.indexOf("Se der, faça a caminhada inclinada (item do dia).");
      expect(k, id).toBeGreaterThan(-1);
      expect(ins.esperas?.some((e) => e.passo === k), id).toBe(false);
    }
    // as das fases depois da TH pedem revisão com o corpo de agora
    for (const id of ["i-treino-inferior-th", "i-treino-superior-th"]) expect(CATALOGO.instrucoes[id].praQueServe, id).toMatch(/revise com o seu corpo de agora/);
  });

  // OBJETIVO §5: toda sessão, em toda fase, tem aquecimento específico, séries de preparação no 1º exercício pesado
  // (que não contam) e alongamento do que treinou, depois do miolo e do cardio, com cronômetro em cada posição.
  it("todo dia de treino, em toda fase: aquecimento específico, preparação e alongamento com tempo no fim", () => {
    const doDia = [...new Set(CATALOGO.itens.filter((i) => i.alvo?.tipo === "treino").map((i) => i.instrucao))];
    expect(doDia).toHaveLength(6);
    for (const id of doDia) {
      const ins = CATALOGO.instrucoes[id];
      const inferior = id.startsWith("i-treino-inferior");
      const aquecer = ins.passos.findIndex((p) => /^Acorde/.test(p));
      const preparo = ins.passos.findIndex((p) => /^Preparação/.test(p));
      const sessao = ins.passos.findIndex((p) => /ordem da sessão/.test(p));
      const alongar = ins.passos.map((p, n) => (/^(Alongue|Solte a lombar)/.test(p) ? n : -1)).filter((n) => n >= 0);
      expect(aquecer, id).toBeGreaterThan(-1);
      expect(ins.passos[aquecer], id).toMatch(inferior ? /quadril/ : /costas e ombros/);
      expect(preparo, id).toBeGreaterThan(aquecer);
      expect(ins.passos[preparo], id).toMatch(inferior ? /^Preparação no hip thrust/ : /^Preparação na remada \(o 1º exercício\)/);
      expect(ins.passos[preparo], id).toMatch(/não conta/);
      expect(sessao, id).toBeGreaterThan(preparo);
      expect(alongar.length, id).toBeGreaterThanOrEqual(3);
      expect(alongar[0], id).toBeGreaterThan(sessao);
      expect(alongar.at(-1), id).toBe(ins.passos.length - 1);
      for (const n of alongar) expect(ins.esperas?.some((e) => e.passo === n && e.segundos >= 30), `${id} passo ${n}`).toBe(true);
      // exposição baixa na academia (OBJETIVO §8, item 2): aquecimento e alongamento em pé ou sentada no banco
      for (const n of [aquecer, ...alongar]) expect(ins.passos[n], `${id} passo ${n}`).not.toMatch(/deitad|ajoelhad|joelho[^.]*no chão|no chão da|contra o peito/i);
      if (inferior) expect(ins.passos.join(" "), id).toMatch(/glúteo.*parte de trás da coxa/s);
      else expect(ins.passos.join(" "), id).toMatch(/peito.*costas/s);
    }
  });

  it("itens do dia em toda fase: mobilidade de quadril, caminhada inclinada, cães e passos (do metas, sem corrida)", () => {
    const MOVIMENTO = ["mobilidade-quadril", "caminhada-inclinada", "caes", "passos-dia"];
    for (const f of CATALOGO.fases) for (const id of MOVIMENTO) expect(f.itens, `${f.id} ${id}`).toContain(id);
    const passos = CATALOGO.itens.find((i) => i.id === "passos-dia")!;
    const n = PASSOS_DIA.toLocaleString("pt-BR");
    expect(passos.resumo).toContain(n);
    expect(CATALOGO.instrucoes["passos-dia"].quanto).toContain(n);
    expect(JSON.stringify(CATALOGO.instrucoes["passos-dia"])).toMatch(/[Cc]orrida não/);
    expect(CATALOGO.instrucoes.caes.praQueServe).toMatch(/passos do dia/);
    expect(CATALOGO.itens.find((i) => i.id === "caminhada-inclinada")).toMatchObject({ periodo: "depois-trabalho", dias: [1, 2, 3, 4, 5] });
    expect(CATALOGO.itens.find((i) => i.id === "mobilidade-quadril")?.periodo).toBe("antes-trabalho");
    // calor: os cães e a caminhada também
    expect(CATALOGO.instrucoes.caes.passos[0]).toMatch(/quente demais pras patas/);
  });

  it("caminhada inclinada sai de CAMINHADA_INCLINADA_MIN (resumo, quanto e cronômetros)", () => {
    const [lo, hi] = CAMINHADA_INCLINADA_MIN;
    expect(CATALOGO.itens.find((i) => i.id === "caminhada-inclinada")?.resumo).toBe(`${lo} a ${hi} min depois do treino, quando der`);
    const ins = CATALOGO.instrucoes["caminhada-inclinada"];
    expect(ins.quanto).toContain(`${lo} a ${hi} min`);
    expect((ins.esperas ?? []).reduce((s, e) => s + e.segundos, 0)).toBe(hi * 60);
  });

  it("Construção em diante: flexora sentada preferida (Maeo 2021) e antirrotação no Superior B", () => {
    for (const t of CATALOGO.treinos.filter((x) => x.fase !== "fundacao")) {
      for (const p of t.exercicios.filter((x) => /flexora/.test(x.exercicio))) expect(p.exercicio, t.id).toBe("flexora-sentada");
      if (t.nome === "Superior B") expect(t.exercicios.some((p) => p.exercicio === "pallof-polia" && p.series === 2), t.id).toBe(true);
    }
  });

  it("o guia do joelho na parede: título, no atributo Inferior, para iniciante (calcanhar no chão, medida do dedão)", () => {
    const g = CATALOGO.instrucoes["i-joelho-na-parede"];
    expect(g.titulo).toBe("Teste do joelho na parede");
    expect(CATALOGO.atributos.find((a) => a.id === "inferior")?.guias).toContain("i-joelho-na-parede");
    const passos = g.passos.join(" ");
    expect(passos).toMatch(/calcanhar direito não pode sair do chão/);
    expect(passos).toMatch(/ponta do dedão até a parede/);
    expect(passos).toMatch(/segundo dedo/);
    for (const p of g.passos) expect(p.length).toBeLessThanOrEqual(200);
    expect(g.adaptar.maisDificil).toBe("Refaça depois de 4 semanas de mobilidade e compare com a primeira medida.");
  });

  // Task 26: o erro que ela cometeu foi neste teste. O desenho mostra de lado as três coisas que decidem a medida:
  // o joelho encostado na parede, o calcanhar da frente no chão e a fita do dedão até a parede.
  it("o guia do joelho na parede tem desenho: parede, joelho encostado, calcanhar no chão e a medida do dedão", () => {
    const svg = CATALOGO.instrucoes["i-joelho-na-parede"].figura!;
    expect(svg).toBeTruthy();
    const raiz = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
    expect(raiz.tagName.toLowerCase()).toBe("svg");
    expect(raiz.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(raiz.getAttribute("width")).toBeNull(); // escala no celular
    for (const parte of ["parede", "joelho", "calcanhar", "medida"]) expect(raiz.querySelector(`[data-parte=${parte}]`), parte).not.toBeNull();
    const textos = Array.from(raiz.querySelectorAll("text")).map((t) => t.textContent);
    expect(textos).toEqual(expect.arrayContaining(["parede", "joelho encosta", "calcanhar no chão", "dedão até a parede"]));
    // Joelho encostado: o centro do joelho fica a menos de um raio da parede.
    const parede = Number(raiz.querySelector("[data-parte=parede]")!.getAttribute("x1"));
    const joelho = raiz.querySelector("[data-parte=joelho]")!;
    expect(parede - Number(joelho.getAttribute("cx"))).toBeLessThanOrEqual(Number(joelho.getAttribute("r")));
    // A medida vai do dedão (a ponta do pé da frente) até a parede, nunca do calcanhar.
    const medida = raiz.querySelector("[data-parte=medida]")!;
    expect(Number(medida.getAttribute("x2"))).toBe(parede);
    expect(Number(medida.getAttribute("x1"))).toBe(Number(raiz.querySelector("[data-parte=dedao]")!.getAttribute("cx")));
    // Nunca rosa: só as cores da marca.
    const cores = new Set(Array.from(svg.matchAll(/#[0-9A-Fa-f]{6}/g)).map((m) => m[0].toUpperCase()));
    const daMarca = new Set(Object.values(PERFIL.marca.cores).map((c) => c.toUpperCase()));
    for (const c of cores) expect(daMarca.has(c), c).toBe(true);
  });
});
