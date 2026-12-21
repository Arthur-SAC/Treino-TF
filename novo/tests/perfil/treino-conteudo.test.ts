import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOGO } from "@/catalogo";
import { itemDoTreino } from "@/catalogo/consultas";
import { validarPerfil } from "@/catalogo/validar";
import type { Academia, Catalogo, Exercicio, Treino } from "@/catalogo/tipos";
import { PERFIL, SERIES_GLUTEO_SEMANA } from "@perfil";
import { resumoDoId } from "@/dados/academias-renomeadas";

const exercicio = (c: Catalogo, id: string): Exercicio | undefined => c.exercicios.find((e) => e.id === id);
const inferiores = ["inferior-a", "inferior-b", "inferior-c"].map((id) => CATALOGO.treinos.find((t) => t.id === id) as Treino);

/** Séries por semana de um grupo, contadas pela preferida de cada prescrição. */
function somaSeries(c: Catalogo, grupo: Exercicio["grupo"], op: { semLadoExtra: boolean }): number {
  return c.treinos
    .flatMap((t) => t.exercicios)
    .filter((p) => !(op.semLadoExtra && p.ladoExtra))
    .filter((p) => exercicio(c, p.exercicio)?.grupo === grupo)
    .reduce((s, p) => s + p.series, 0);
}

const PREFERIDOS = [
  "ponte-unilateral", "hip-thrust-maquina", "leg-press", "leg-press-horizontal", "abdutora", "adutora",
  "flexora-sentada", "flexora-deitada", "coice-polia", "cadeira-extensora",
];
const ALTERNATIVAS = [
  "hip-thrust", "ponte-barra-chao", "ponte-unilateral-banco", "abducao-polia", "aducao-polia", "agachamento-bulgaro",
  "stiff-halteres", "agachamento-goblet", "coice-caneleira", "extensao-caneleira",
];
const PESO_LIVRE = ["hip-thrust", "ponte-barra-chao", "agachamento-bulgaro", "stiff-halteres", "agachamento-goblet"];
const DE_APARELHO = [
  "hip-thrust-maquina", "leg-press", "leg-press-horizontal", "abdutora", "flexora-sentada",
  "flexora-deitada", "coice-polia", "cadeira-extensora", "abducao-polia", "adutora", "aducao-polia",
];
const REPETE_PRESCRICAO = /\d+\s*(s[ée]ries?|reps?|repeti[çc][õo]es|x|×)/i;
const PARCIAIS = "Na última série, quando não sair mais uma repetição inteira, faça mais 3 a 5 meias repetições na parte esticada (o começo do movimento, com o músculo alongado).";
/** Peso livre em que levar à falha e fazer meias repetições é risco pra iniciante (lombar, equilíbrio). */
const SEM_PARCIAIS = ["agachamento-bulgaro", "agachamento-goblet", "stiff-barra", "stiff-halteres"];
/** Só os treinos da Fundação (as outras fases têm faixas próprias, conferidas em conteudo/treino-fases.test.ts). */
const FUNDACAO: Catalogo = { ...CATALOGO, treinos: CATALOGO.treinos.filter((t) => t.fase === "fundacao") };

describe("treinos de baixo da Fundação", () => {
  it("o catálogo real continua sem erros", () => expect(validarPerfil(PERFIL)).toEqual([]));

  it("3 treinos de baixo em seg, qua e sex da Fundação", () => {
    expect(inferiores.every(Boolean)).toBe(true);
    expect(inferiores.map((t) => t.diaSemana)).toEqual([1, 3, 5]);
    for (const t of inferiores) expect(t.fase, t.id).toBe("fundacao");
  });

  it("os 20 exercícios de baixo existem, com nome e grupo", () => {
    const ids = CATALOGO.exercicios.map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining([...PREFERIDOS, ...ALTERNATIVAS]));
    expect(exercicio(CATALOGO, "hip-thrust-maquina")?.nome).toBe("Hip thrust na máquina");
    expect(exercicio(CATALOGO, "hip-thrust")?.nome).toBe("Hip thrust com barra");
    expect(exercicio(CATALOGO, "ponte-barra-chao")?.nome).toBe("Ponte com barra no chão");
    expect(exercicio(CATALOGO, "leg-press-horizontal")?.nome).toBe("Leg press sentado");
    expect(exercicio(CATALOGO, "flexora-deitada")?.nome).toBe("Mesa flexora");
    expect(exercicio(CATALOGO, "ponte-unilateral-banco")?.nome).toBe("Ponte de uma perna com as costas no banco");
    expect(exercicio(CATALOGO, "abducao-polia")?.nome).toBe("Abdução em pé na polia");
    expect(exercicio(CATALOGO, "coice-caneleira")?.nome).toBe("Coice de quatro apoios com caneleira");
    expect(exercicio(CATALOGO, "extensao-caneleira")?.nome).toBe("Extensão de joelho sentada com caneleira");
    expect(exercicio(CATALOGO, "adutora")?.nome).toBe("Cadeira adutora");
    expect(exercicio(CATALOGO, "aducao-polia")?.nome).toBe("Adução em pé na polia");
    const grupos = (g: Exercicio["grupo"]) => [...PREFERIDOS, ...ALTERNATIVAS].filter((id) => exercicio(CATALOGO, id)?.grupo === g).length;
    expect([grupos("gluteo"), grupos("gluteo-medio"), grupos("coxa"), grupos("adutor"), grupos("posterior")]).toEqual([7, 2, 6, 2, 3]);
    for (const id of [...PREFERIDOS, ...ALTERNATIVAS]) expect(exercicio(CATALOGO, id)?.instrucao, id).toBe(`i-${id}`);
  });

  it("séries de glúteo por semana (máximo + médio) dentro de SERIES_GLUTEO_SEMANA", () => {
    const n = somaSeries(FUNDACAO, "gluteo", { semLadoExtra: true }) + somaSeries(FUNDACAO, "gluteo-medio", { semLadoExtra: true });
    expect(n).toBeGreaterThanOrEqual(SERIES_GLUTEO_SEMANA[0]);
    expect(n).toBeLessThanOrEqual(SERIES_GLUTEO_SEMANA[1]);
  });

  it("todo treino de baixo começa com a ponte só na direita, 2 séries", () => {
    for (const t of inferiores) {
      expect(t.exercicios[0], t.id).toMatchObject({ exercicio: "ponte-unilateral", series: 2, ladoExtra: "direito" });
    }
  });

  it("Inferior A dela: o descanso da flexora (1:30) e do hip thrust (2:00, parciais na última) que as telas de sessão mostram", () => {
    const a = inferiores[0];
    expect(a.id).toBe("inferior-a");
    expect(a.exercicios).toHaveLength(6);
    expect(a.exercicios.find((p) => p.exercicio === "flexora-sentada")).toMatchObject({ descansoS: 90 });
    expect(a.exercicios.find((p) => p.exercicio === "hip-thrust-maquina")).toMatchObject({ descansoS: 120, parciaisNaUltima: true });
    expect(a.exercicios[0]).toMatchObject({ descansoS: 45, ladoExtra: "direito" });
    expect(a.exercicios.find((p) => p.exercicio === "leg-press")?.alternativas).toContain("leg-press-horizontal");
  });

  it("hip thrust é o primeiro exercício depois da ponte nos 3: máquina, com a barra e a barra no chão de alternativa", () => {
    for (const t of inferiores) {
      expect(t.exercicios[1], t.id).toMatchObject({ exercicio: "hip-thrust-maquina", alternativas: ["hip-thrust", "ponte-barra-chao"] });
    }
  });

  it("toda prescrição tem ao menos uma alternativa do mesmo grupo, e ≥ 2 opções em cada academia", () => {
    const naAcademia = (id: string, a: Academia) => { const e = exercicio(CATALOGO, id); return !!e && (!e.academias || e.academias.includes(a)); };
    for (const t of inferiores) {
      for (const p of t.exercicios) {
        expect(p.alternativas.length, p.exercicio).toBeGreaterThanOrEqual(1);
        for (const a of p.alternativas) expect(exercicio(CATALOGO, a)?.grupo, `${p.exercicio} → ${a}`).toBe(exercicio(CATALOGO, p.exercicio)?.grupo);
        for (const ac of PERFIL.academias.ids) {
          expect([p.exercicio, ...p.alternativas].filter((id) => naAcademia(id, ac)).length, `${p.exercicio} ${ac}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("a soma de glúteo é a mesma escolhendo a preferida ou qualquer alternativa em cada prescrição", () => {
    const antes = somaSeries(CATALOGO, "gluteo", { semLadoExtra: true });
    const maxAlt = Math.max(...CATALOGO.treinos.flatMap((t) => t.exercicios.map((p) => p.alternativas.length)));
    for (let k = 0; k < maxAlt; k++) {
      const trocado: Catalogo = {
        ...CATALOGO,
        treinos: CATALOGO.treinos.map((t) => ({
          ...t,
          exercicios: t.exercicios.map((p) => ({ ...p, exercicio: p.alternativas[Math.min(k, p.alternativas.length - 1)] })),
        })),
      };
      expect(somaSeries(trocado, "gluteo", { semLadoExtra: true }), `alternativa ${k + 1}`).toBe(antes);
    }
  });

  it("o critério de carga do Inferior aponta pras duas variantes do hip thrust", () => {
    const inferior = CATALOGO.atributos.find((a) => a.id === "inferior");
    const regras = inferior?.niveis.flatMap((n) => n.criterios).map((c) => c.regra).filter((r) => r?.tipo === "qualquer") ?? [];
    expect(regras.length).toBeGreaterThan(0);
    for (const r of regras) {
      if (r?.tipo !== "qualquer") continue;
      expect(r.regras.map((s) => (s.tipo === "carga-relativa" ? s.exercicio : null))).toEqual(["hip-thrust-maquina", "hip-thrust"]);
    }
  });

  it("todo treino de baixo tem ao menos uma prescrição com parciaisNaUltima", () => {
    for (const t of inferiores) expect(t.exercicios.some((p) => p.parciaisNaUltima), t.id).toBe(true);
  });

  it("prescrição com parciais leva a dica no 'pra render mais' da preferida e das alternativas que aceitam, marcada como evidência fraca", () => {
    for (const p of inferiores.flatMap((t) => t.exercicios).filter((p) => p.parciaisNaUltima)) {
      for (const id of [p.exercicio, ...p.alternativas]) {
        const ins = CATALOGO.instrucoes[`i-${id}`];
        if (exercicio(CATALOGO, id)?.semParciais) continue;
        expect(ins.praRenderMais, id).toContain(PARCIAIS);
        expect(ins.evidenciaFraca, id).toBe(true);
      }
    }
  });

  it("I2: stiff (halteres e barra), búlgaro e goblet (peso livre) não aceitam parciais e a instrução deles não fala em meias repetições", () => {
    expect(CATALOGO.exercicios.filter((e) => e.semParciais).map((e) => e.id).sort()).toEqual(SEM_PARCIAIS);
    for (const id of SEM_PARCIAIS) expect(JSON.stringify(CATALOGO.instrucoes[`i-${id}`]), id).not.toMatch(/meias repeti|parciais/i);
    // A preferida de toda prescrição com parciais aceita parciais.
    for (const p of inferiores.flatMap((t) => t.exercicios).filter((p) => p.parciaisNaUltima)) {
      expect(exercicio(CATALOGO, p.exercicio)?.semParciais, p.exercicio).toBeUndefined();
    }
  });

  it("M5: a dica de parciais não diz 'embaixo' onde a parte esticada não fica embaixo", () => {
    for (const ins of Object.values(CATALOGO.instrucoes)) expect(ins.praRenderMais ?? "").not.toContain("parte esticada (embaixo)");
    for (const id of ["leg-press-horizontal", "flexora-deitada", "flexora-sentada"]) {
      expect(CATALOGO.instrucoes[`i-${id}`].praRenderMais, id).not.toMatch(/embaixo/);
    }
    // N1: no leg press 45° a série começa em cima, pernas esticadas; a parte esticada é embaixo.
    expect(CATALOGO.instrucoes["i-leg-press"].praRenderMais).toContain(`${PARCIAIS} Aqui é com a plataforma embaixo, os joelhos perto do peito.`);
  });

  it("M4: no búlgaro o pé da frente fica a um passo grande do banco, não a dois passos", () => {
    const ins = CATALOGO.instrucoes["i-agachamento-bulgaro"];
    expect(ins.passos[0]).toContain("um passo grande");
    expect(JSON.stringify(ins)).not.toContain("dois passos");
  });

  it("a ponte de uma perna avisa que as dicas não têm estudo e não pede cronômetro pra pausa do topo", () => {
    const ins = CATALOGO.instrucoes["i-ponte-unilateral"];
    expect(ins.evidenciaFraca).toBe(true);
    expect(JSON.stringify(ins)).toContain("Não há estudo testando essas dicas pra esse problema. É prática comum, não prova.");
    expect(ins.passos.join(" ")).toMatch(/2 s/);
    expect(ins.esperas ?? []).toEqual([]);
  });

  it("nenhuma preferida é de peso livre e o peso livre vem sempre depois das opções sem peso livre", () => {
    for (const p of inferiores.flatMap((t) => t.exercicios)) {
      if (p.exercicio === "hip-thrust-maquina") continue; // as duas alternativas do hip thrust são de barra
      expect(PESO_LIVRE, p.exercicio).not.toContain(p.exercicio);
      const livres = p.alternativas.map((a) => PESO_LIVRE.includes(a));
      expect(livres.indexOf(true) === -1 || livres.slice(livres.indexOf(true)).every(Boolean), p.exercicio).toBe(true);
    }
  });

  it("exercício de aparelho ou polia tem ajuste do aparelho na instrução", () => {
    for (const id of DE_APARELHO) expect(CATALOGO.instrucoes[`i-${id}`]?.ajusteAparelho?.trim(), id).toBeTruthy();
  });

  it("instrução de exercício não repete séries nem repetições (isso mora no treino)", () => {
    for (const e of CATALOGO.exercicios) {
      const ins = CATALOGO.instrucoes[e.instrucao];
      const textos = [ins.praQueServe, ins.quanto, ins.ajusteAparelho ?? "", ...ins.passos, ins.comoSaberSeEstaCerto, ...ins.errosComuns, ins.adaptar.maisFacil, ins.adaptar.maisDificil];
      for (const t of textos) expect(t, e.id).not.toMatch(REPETE_PRESCRICAO);
    }
  });

  it("nenhuma instrução de exercício tem vídeo nesta entrega", () => {
    for (const e of CATALOGO.exercicios) expect(CATALOGO.instrucoes[e.instrucao].video, e.id).toBeUndefined();
  });

  it("todo exercício do catálogo é usado por algum treino, como preferido ou alternativa", () => {
    const usados = new Set(CATALOGO.treinos.flatMap((t) => t.exercicios.flatMap((p) => [p.exercicio, ...p.alternativas])));
    for (const e of CATALOGO.exercicios) expect(usados.has(e.id), e.id).toBe(true);
  });

  // Repositório público: o nome antigo das academias (bairro) não aparece em nenhum arquivo do app. A busca é pelo
  // resumo de cada palavra (o mesmo de academias.renomeadas), pra o próprio teste não escrever o nome.
  it("nenhum arquivo do app cita o nome antigo das academias", () => {
    const dir = join(__dirname, "../../src");
    const arquivos = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? arquivos(join(d, f.name)) : [join(d, f.name)]));
    const antigos = new Set(Object.keys(PERFIL.academias.renomeadas ?? {}));
    expect(antigos.size).toBe(2);
    for (const f of arquivos(dir)) {
      const palavras = readFileSync(f, "utf8").toLowerCase().match(/[a-zà-ú]+/g) ?? [];
      expect(palavras.filter((p) => antigos.has(resumoDoId(p))), f).toEqual([]);
    }
  });
});

const treino = (id: string) => CATALOGO.treinos.find((t) => t.id === id) as Treino;
const prescricoes = (id: string) => treino(id).exercicios.map((p) => [p.exercicio, p.alternativas, p.series, p.repsMin, p.repsMax, p.descansoS]);

const SUPERIOR_PREFERIDOS = [
  "supino-inclinado-maquina", "remada-baixa", "extensao-lombar-45", "face-pull", "pallof-polia",
  "remada-maquina", "crucifixo-polia-baixo", "crucifixo-inverso-polia", "dead-bug",
];
const SUPERIOR_ALTERNATIVAS = [
  "remada-unilateral-polia", "extensao-lombar-chao", "supino-inclinado-halteres", "remada-unilateral-halter", "crucifixo-inverso-maquina",
  "elevacao-quadril-prancha-lateral", "crucifixo-inclinado-halteres", "perdigueiro",
];
/** Peso livre = barra ou halter. Caneleira e o próprio corpo ficam fora. */
const PESO_LIVRE_TODOS = [
  "hip-thrust", "ponte-barra-chao", "agachamento-bulgaro", "stiff-halteres", "agachamento-goblet",
  "supino-inclinado-halteres", "remada-unilateral-halter", "crucifixo-inclinado-halteres",
];
/** Onde cada exercício de cima é feito. "chao" não fica ocupado: aí a alternativa pode ser no chão também. */
const APARELHO: Record<string, string> = {
  "remada-unilateral-polia": "polia-cross", "extensao-lombar-45": "banco-45", "extensao-lombar-chao": "chao",
  "remada-maquina": "maquina-remada", "remada-baixa": "polia-remada", "remada-unilateral-halter": "halter-banco",
  "supino-inclinado-maquina": "maquina-supino", "supino-inclinado-halteres": "halter-banco", "crucifixo-polia-baixo": "polia-cross",
  "crucifixo-inclinado-halteres": "halter-banco",
  "face-pull": "polia-cross", "crucifixo-inverso-polia": "polia-cross", "crucifixo-inverso-maquina": "voador",
  "pallof-polia": "polia-cross", "elevacao-quadril-prancha-lateral": "chao", "dead-bug": "chao", "perdigueiro": "chao",
};
const DE_APARELHO_SUPERIOR = [
  "remada-unilateral-polia", "extensao-lombar-45", "remada-maquina", "remada-baixa", "supino-inclinado-maquina",
  "crucifixo-polia-baixo", "face-pull", "crucifixo-inverso-polia", "crucifixo-inverso-maquina", "pallof-polia",
];
const ITENS_TREINO = ["treino-inferior-a", "treino-superior-a", "treino-inferior-b", "treino-superior-b", "treino-inferior-c"];

describe("treinos de cima da Fundação e itens de rotina do treino", () => {
  it("o catálogo real continua sem erros", () => expect(validarPerfil(PERFIL)).toEqual([]));

  it("5 treinos da Fundação, seg a sex, alternando baixo e cima", () =>
    expect(FUNDACAO.treinos.map((t) => [t.diaSemana, t.id])).toEqual([[1, "inferior-a"], [2, "superior-a"], [3, "inferior-b"], [4, "superior-b"], [5, "inferior-c"]]));

  it("superior A e B: nome, fase e prescrição exatas", () => {
    expect([treino("superior-a").nome, treino("superior-a").fase]).toEqual(["Superior A", "fundacao"]);
    expect([treino("superior-b").nome, treino("superior-b").fase]).toEqual(["Superior B", "fundacao"]);
    expect(prescricoes("superior-a")).toEqual([
      ["remada-baixa", ["remada-unilateral-polia", "remada-unilateral-halter"], 3, 10, 12, 90],
      ["supino-inclinado-maquina", ["supino-inclinado-halteres"], 3, 8, 12, 90],
      ["extensao-lombar-45", ["extensao-lombar-chao"], 3, 12, 15, 60],
      ["face-pull", ["crucifixo-inverso-maquina"], 2, 15, 20, 60],
      ["pallof-polia", ["elevacao-quadril-prancha-lateral"], 2, 10, 12, 60],
    ]);
    expect(prescricoes("superior-b")).toEqual([
      ["remada-maquina", ["remada-baixa", "remada-unilateral-halter"], 3, 8, 12, 90],
      ["crucifixo-polia-baixo", ["crucifixo-inclinado-halteres"], 3, 12, 15, 60],
      ["extensao-lombar-45", ["extensao-lombar-chao"], 2, 12, 15, 60],
      ["crucifixo-inverso-polia", ["crucifixo-inverso-maquina"], 2, 15, 20, 60],
      ["dead-bug", ["perdigueiro"], 2, 8, 10, 45],
    ]);
  });

  it("os 17 exercícios de cima da Fundação existem, com nome, grupo e instrução própria (a Construção soma uma remada)", () => {
    const nomes: Record<string, string> = {
      "remada-maquina": "Remada sentada na máquina",
      "supino-inclinado-maquina": "Supino inclinado na máquina",
      "remada-unilateral-polia": "Remada de um braço na polia",
      "extensao-lombar-45": "Extensão lombar no banco 45°",
      "extensao-lombar-chao": "Extensão lombar deitada no chão",
      "crucifixo-inverso-maquina": "Voador invertido",
      "elevacao-quadril-prancha-lateral": "Elevação de quadril na prancha lateral",
      "crucifixo-inclinado-halteres": "Crucifixo inclinado com halteres",
      perdigueiro: "Perdigueiro",
    };
    for (const [id, nome] of Object.entries(nomes)) expect(exercicio(CATALOGO, id)?.nome, id).toBe(nome);
    const grupos: Record<string, string[]> = {
      costas: ["remada-unilateral-polia", "extensao-lombar-45", "extensao-lombar-chao", "remada-maquina", "remada-baixa", "remada-unilateral-halter", "remada-halteres-banco"],
      peito: ["supino-inclinado-halteres", "supino-inclinado-maquina", "crucifixo-polia-baixo", "crucifixo-inclinado-halteres"],
      "ombro-post": ["face-pull", "crucifixo-inverso-polia", "crucifixo-inverso-maquina"],
      core: ["pallof-polia", "elevacao-quadril-prancha-lateral", "dead-bug", "perdigueiro"],
    };
    for (const [g, ids] of Object.entries(grupos)) {
      expect(CATALOGO.exercicios.filter((e) => e.grupo === g).map((e) => e.id).sort(), g).toEqual([...ids].sort());
    }
    for (const id of [...SUPERIOR_PREFERIDOS, ...SUPERIOR_ALTERNATIVAS]) expect(exercicio(CATALOGO, id)?.instrucao, id).toBe(`i-${id}`);
  });

  it("core contado em repetições: nada de prancha parada (isometria não cabe em kg × reps)", () => {
    const ids = CATALOGO.exercicios.map((e) => e.id);
    expect(ids).not.toContain("prancha");
    expect(ids).not.toContain("prancha-lateral");
  });

  it("parte de cima sem puxada, sem ombro lateral e sem braço", () => {
    const usados = ["superior-a", "superior-b"].flatMap((id) => treino(id).exercicios.flatMap((p) => [p.exercicio, ...p.alternativas]));
    for (const id of usados) {
      const e = exercicio(CATALOGO, id);
      expect(e?.nome, id).not.toMatch(/puxada|eleva[çc][ãa]o lateral|desenvolvimento|rosca|tr[íi]ceps|b[íi]ceps/i);
      expect(["costas", "peito", "ombro-post", "core"], id).toContain(e?.grupo);
    }
  });

  it("cada treino tem exatamente um item de rotina apontando pra ele, no dia do treino", () => {
    for (const t of CATALOGO.treinos) {
      const apontam = CATALOGO.itens.filter((i) => i.alvo?.tipo === "treino" && i.alvo.treino === t.id);
      expect(apontam.length, t.id).toBe(1);
      const i = itemDoTreino(CATALOGO, t.id)!;
      expect(i, t.id).toBe(apontam[0]);
      expect(i.dias, t.id).toEqual([t.diaSemana]);
      expect(i.periodo, t.id).toBe("depois-trabalho");
    }
  });

  it("os 5 itens: id, nome, atributo e instrução do dia", () => {
    const itens = ITENS_TREINO.map((id) => CATALOGO.itens.find((i) => i.id === id));
    expect(itens.map((i) => i?.nome)).toEqual(["Treino · Inferior A", "Treino · Superior A", "Treino · Inferior B", "Treino · Superior B", "Treino · Inferior C"]);
    expect(itens.map((i) => i?.alvo)).toEqual(["inferior-a", "superior-a", "inferior-b", "superior-b", "inferior-c"].map((treino) => ({ tipo: "treino", treino })));
    expect(itens.map((i) => i?.instrucao)).toEqual(["i-treino-inferior", "i-treino-superior", "i-treino-inferior", "i-treino-superior", "i-treino-inferior"]);
    expect(itens.map((i) => i?.atributo)).toEqual(["inferior", "superior", "inferior", "superior", "inferior"]);
    for (const i of itens) expect(i?.resumo.trim(), i?.id).toBeTruthy();
  });

  it("os 5 itens estão na fase fundacao e o item provisório academia saiu", () => {
    const fundacao = CATALOGO.fases.find((f) => f.id === "fundacao");
    expect(fundacao?.itens).toEqual(expect.arrayContaining(ITENS_TREINO));
    expect(CATALOGO.itens.map((i) => i.id)).not.toContain("academia");
    expect(CATALOGO.instrucoes.academia).toBeUndefined();
  });

  it("instruções do dia: aquecimento geral e específico, água, ponte só no baixo, preparação, sessão, caminhada e alongamento", () => {
    const inf = CATALOGO.instrucoes["i-treino-inferior"];
    const sup = CATALOGO.instrucoes["i-treino-superior"];
    const QUANTO_DIA = "O treino do dia está na sessão: séries, repetições e descanso de cada exercício.";
    expect(inf.quanto).toBe(QUANTO_DIA);
    expect(sup.quanto).toBe(QUANTO_DIA);
    expect(inf.passos).toHaveLength(10);
    expect(sup.passos).toHaveLength(9);
    for (const ins of [inf, sup]) {
      expect(ins.passos[0]).toMatch(/5 min.*(esteira|bicicleta)/);
      expect(ins.passos[1]).toMatch(/^Acorde/);
      // Task 4: o treino é no calor, então a água entra como passo logo depois do aquecimento.
      expect(ins.passos[2]).toMatch(/garrafa.*calor/);
    }
    expect(inf.passos[3]).toMatch(/ponte/i);
    expect(inf.passos[4]).toMatch(/^Preparação no hip thrust/);
    expect(inf.passos[6]).toMatch(/caminhada inclinada/);
    expect(sup.passos.join(" ")).not.toMatch(/ponte/i);
    expect(sup.passos[3]).toMatch(/^Preparação.*remada/);
    expect(sup.passos[5]).toMatch(/caminhada inclinada/);
    // a caminhada tem item do dia próprio: o treino só lembra dela, sem cronômetro (Task 4); o alongamento tem
    expect(inf.esperas).toEqual([{ passo: 0, segundos: 300 }, { passo: 7, segundos: 60 }, { passo: 8, segundos: 60 }, { passo: 9, segundos: 60 }]);
    expect(sup.esperas).toEqual([{ passo: 0, segundos: 300 }, { passo: 6, segundos: 60 }, { passo: 7, segundos: 30 }, { passo: 8, segundos: 30 }]);
    expect(inf.praRenderMais).toBe("Chegue perto da falha (sobrando 1–2 repetições) nas séries de trabalho. É isso que faz crescer, não o número de exercícios.");
    // "Hoje só o essencial" (rodada final, 2026-12-21): o texto diz como fechar a sessão curta pra contar
    expect(inf.adaptar.maisFacil).toBe("Hoje só o essencial: a ponte e o hip thrust. Depois, Terminar treino e Terminar assim mesmo: conta como treino.");
    expect(sup.adaptar.maisFacil).toMatch(/^Hoje só o essencial: .*Terminar assim mesmo: conta como treino\.$/);
  });

  it("37 exercícios na Fundação (47 no catálogo), nenhuma preferida da Fundação de peso livre, peso livre sempre por último e alternativa de aparelho diferente na parte de cima", () => {
    const daFundacao = new Set(FUNDACAO.treinos.flatMap((t) => t.exercicios.flatMap((p) => [p.exercicio, ...p.alternativas])));
    expect(daFundacao.size).toBe(37);
    expect(CATALOGO.exercicios).toHaveLength(47);
    for (const id of ["puxada-frente", "puxada-neutra", "puxada-unilateral-polia"]) expect(exercicio(CATALOGO, id), id).toBeUndefined();
    const usados = new Set(CATALOGO.treinos.flatMap((t) => t.exercicios.flatMap((p) => [p.exercicio, ...p.alternativas])));
    for (const e of CATALOGO.exercicios) expect(usados.has(e.id), e.id).toBe(true);
    for (const t of CATALOGO.treinos.filter((t) => t.fase === "fundacao")) {
      for (const p of t.exercicios) {
        expect(PESO_LIVRE_TODOS, `${t.id} ${p.exercicio}`).not.toContain(p.exercicio);
        const livres = p.alternativas.map((a) => PESO_LIVRE_TODOS.includes(a));
        const primeiro = livres.indexOf(true);
        expect(primeiro === -1 || livres.slice(primeiro).every(Boolean), `${t.id} ${p.exercicio}`).toBe(true);
      }
    }
    for (const p of ["superior-a", "superior-b"].flatMap((id) => treino(id).exercicios)) {
      const ap = APARELHO[p.exercicio];
      expect(ap, p.exercicio).toBeDefined();
      for (const a of p.alternativas) {
        expect(APARELHO[a], a).toBeDefined();
        if (ap !== "chao") expect(APARELHO[a], `${p.exercicio} → ${a}`).not.toBe(ap);
      }
    }
  });

  it("toda prescrição de cima tem alternativa do mesmo grupo, ≥ 2 opções em cada academia", () => {
    const naAcademia = (id: string, a: Academia) => { const e = exercicio(CATALOGO, id); return !!e && (!e.academias || e.academias.includes(a)); };
    for (const p of ["superior-a", "superior-b"].flatMap((id) => treino(id).exercicios)) {
      expect(p.alternativas.length, p.exercicio).toBeGreaterThanOrEqual(1);
      for (const a of p.alternativas) expect(exercicio(CATALOGO, a)?.grupo, `${p.exercicio} → ${a}`).toBe(exercicio(CATALOGO, p.exercicio)?.grupo);
      for (const ac of PERFIL.academias.ids) {
        expect([p.exercicio, ...p.alternativas].filter((id) => naAcademia(id, ac)).length, `${p.exercicio} ${ac}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("exercício de cima de aparelho ou polia tem ajuste do aparelho na instrução", () => {
    for (const id of DE_APARELHO_SUPERIOR) expect(CATALOGO.instrucoes[`i-${id}`]?.ajusteAparelho?.trim(), id).toBeTruthy();
  });

  it("remadas com dica de meio das costas: escápulas juntas e pra baixo, cotovelo a uns 30–45° do tronco, parando na linha do tronco", () => {
    const remadas = CATALOGO.exercicios.filter((e) => e.grupo === "costas" && /remada/.test(e.id));
    expect(remadas.map((e) => e.id).sort()).toEqual(["remada-baixa", "remada-halteres-banco", "remada-maquina", "remada-unilateral-halter", "remada-unilateral-polia"]);
    for (const e of remadas) {
      const texto = JSON.stringify(CATALOGO.instrucoes[e.instrucao]);
      // a dica clássica de dorsal (cotovelo colado indo pro quadril) não aparece
      expect(texto, e.id).not.toMatch(/bolso de tr[áa]s|rente ao corpo|cotovelos? rentes?|em dire[çc][ãa]o ao quadril|pro quadril|raspando/);
      expect(texto, e.id).toMatch(/escápula/);
      expect(texto, e.id).toMatch(/30 a 45°/);
      expect(texto, e.id).toMatch(/linha do tronco/);
    }
    expect(JSON.stringify(CATALOGO.instrucoes["i-treino-superior"])).not.toMatch(/rente/);
  });

  it("itemDoTreino de treino inexistente é undefined", () => expect(itemDoTreino(CATALOGO, "x")).toBeUndefined());
});

// E6, Tasks 13/14 rodada 1: o vacuum de todo dia (OBJETIVO §8: "vacuum em casa todo dia, fora dos treinos de academia").
describe("vacuum (OBJETIVO §8)", () => {
  it("item de toda manhã, cintura, logo depois da mobilidade de quadril e antes do café, em todas as fases", () => {
    const v = CATALOGO.itens.find((i) => i.id === "vacuum")!;
    expect(v).toMatchObject({ nome: "Vacuum", resumo: "3 min · barriga pra dentro", periodo: "antes-trabalho", dias: [0, 1, 2, 3, 4, 5, 6], atributo: "cintura", instrucao: "vacuum" });
    for (const f of CATALOGO.fases) {
      const manha = f.itens.filter((id) => CATALOGO.itens.find((i) => i.id === id)?.periodo === "antes-trabalho");
      const m = manha.indexOf("mobilidade-quadril");
      expect(manha[m + 1], f.id).toBe("vacuum");
      expect(manha.indexOf("vacuum"), f.id).toBeLessThan(manha.indexOf("cafe"));
    }
  });

  it("instrução: soltar o ar antes, umbigo pra dentro, 5 vezes de 15 s com esperas, evidência fraca", () => {
    const ins = CATALOGO.instrucoes.vacuum;
    expect(ins.quanto).toMatch(/5 vezes de 15 s/);
    expect(ins.esperas).toEqual([{ passo: 3, segundos: 15 }, { passo: 4, segundos: 15 }]);
    expect(ins.evidenciaFraca).toBe(true);
    expect(ins.passos.join(" ")).toMatch(/solte todo o ar/);
    expect(ins.praQueServe).toMatch(/Não tira gordura/);
  });
});
