import { describe, expect, it } from "vitest";
import type { Atributo, Catalogo, Criterio, Fase, RegraCalculada } from "@/catalogo/tipos";
import { PERFIL } from "@perfil";
import { semanaISO, somarDias } from "@/rotina/data";
import {
  criterioCumprido, faseSeguinte, linhaMeta, melhorKg, nivelAtual, nivelPraVoltar, nivelPronto, ofertaDeNivel, progressoCriterio, progressoFase,
  silenciadoAte, type ContextoAvaliacao,
} from "@/rotina/niveis";

const HOJE = "2026-12-16"; // quarta
// Medidas da partida só via PERFIL.partida: os testes não repetem os números do perfil.
const P = PERFIL.partida.medidas;
const meio = (a: number, b: number) => (a + b) / 2;
const virgula = (x: number) => String(x).replace(".", ",");

function ctx(p: Partial<ContextoAvaliacao> = {}): ContextoAvaliacao {
  return {
    hoje: HOJE, medidas: { ...PERFIL.partida.medidas }, cargas: {}, treinosPorSemana: {},
    diasFeitos: {}, declaracoes: {}, ...p,
  };
}
const calc = (id: string, regra: RegraCalculada, descricao = id): Criterio => ({ id, descricao, tipo: "calculado", regra });
const cintura = (valor: number) => calc("c", { tipo: "medida-max", medida: "volta-cintura", valor });

describe("critério de medida", () => {
  it("medida-max: cintura da partida rumo a 91 dá 0; no meio do caminho dá 0,5; 91 cumpre", () => {
    const c = cintura(91);
    expect(progressoCriterio(c, ctx())).toBe(0);
    expect(progressoCriterio(c, ctx({ medidas: { "volta-cintura": meio(P["volta-cintura"], 91) } }))).toBeCloseTo(0.5);
    expect(criterioCumprido(c, ctx({ medidas: { "volta-cintura": 91 } }))).toBe(true);
    expect(progressoCriterio(c, ctx({ medidas: { "volta-cintura": 91 } }))).toBe(1);
    expect(progressoCriterio(c, ctx({ medidas: { "volta-cintura": 110 } }))).toBe(0);
  });
  it("medida ausente não cumpre e dá 0", () => {
    expect(criterioCumprido(cintura(91), ctx({ medidas: {} }))).toBe(false);
    expect(progressoCriterio(cintura(91), ctx({ medidas: {} }))).toBe(0);
  });
  it("medida-min: espelho (quadril da partida rumo a 106)", () => {
    const c = calc("q", { tipo: "medida-min", medida: "volta-quadril", valor: 106 });
    expect(progressoCriterio(c, ctx({ medidas: { "volta-quadril": meio(P["volta-quadril"], 106) } }))).toBeCloseTo(0.5);
    expect(criterioCumprido(c, ctx({ medidas: { "volta-quadril": 106 } }))).toBe(true);
    expect(criterioCumprido(c, ctx())).toBe(false);
  });
  it("medida-min com partida já no alvo cumpre (progresso 1) e abaixo dele dá 0", () => {
    const c = calc("q", { tipo: "medida-min", medida: "volta-quadril", valor: P["volta-quadril"] });
    expect(progressoCriterio(c, ctx())).toBe(1);
    expect(progressoCriterio(c, ctx({ medidas: { "volta-quadril": P["volta-quadril"] - 2 } }))).toBe(0);
  });
  it("razao-max: na partida não cumpre, 0,8 cumpre", () => {
    const c = calc("r", { tipo: "razao-max", num: "volta-cintura", den: "volta-quadril", valor: 0.8 });
    expect(progressoCriterio(c, ctx())).toBe(0);
    expect(criterioCumprido(c, ctx())).toBe(false);
    expect(criterioCumprido(c, ctx({ medidas: { "volta-cintura": 0.8 * P["volta-quadril"], "volta-quadril": P["volta-quadril"] } }))).toBe(true);
    expect(progressoCriterio(c, ctx({ medidas: { "volta-cintura": 0.8 * P["volta-quadril"], "volta-quadril": P["volta-quadril"] } }))).toBe(1);
    expect(criterioCumprido(c, ctx({ medidas: { "volta-cintura": 91 } }))).toBe(false);
  });
});

describe("carga e qualquer", () => {
  const maquina = calc("hm", { tipo: "carga-relativa", exercicio: "hip-maquina", fatorPeso: 0.5, reps: 8 });
  const barra = calc("hb", { tipo: "carga-relativa", exercicio: "hip-barra", fatorPeso: 0.5, reps: 8 });
  it("carga-relativa com a massa da partida e fator 0,5: metade da massa × 8 cumpre; 30 × 10 é parcial; carga alta × 6 não conta", () => {
    expect(criterioCumprido(maquina, ctx({ cargas: { "hip-maquina": [{ kg: P.massa / 2, reps: 8 }] } }))).toBe(true);
    expect(progressoCriterio(maquina, ctx({ cargas: { "hip-maquina": [{ kg: 30, reps: 10 }] } }))).toBeCloseTo(30 / (P.massa / 2));
    expect(progressoCriterio(maquina, ctx({ cargas: { "hip-maquina": [{ kg: P.massa, reps: 6 }] } }))).toBe(0);
  });
  it("carga-relativa sem massa ou sem série dá 0", () => {
    expect(progressoCriterio(maquina, ctx())).toBe(0);
    expect(progressoCriterio(maquina, ctx({ medidas: {}, cargas: { "hip-maquina": [{ kg: 50, reps: 8 }] } }))).toBe(0);
  });
  const qualquer = calc("hq", { tipo: "qualquer", regras: [maquina.regra!, barra.regra!] });
  it("qualquer: barra 45 × 8 com fator 0,5 e massa 80 cumpre mesmo sem máquina; progresso é o maior das duas", () => {
    const c = ctx({ medidas: { massa: 80 }, cargas: { "hip-barra": [{ kg: 45, reps: 8 }] } });
    expect(criterioCumprido(qualquer, c)).toBe(true);
    const parcial = ctx({
      medidas: { massa: 80 },
      cargas: { "hip-barra": [{ kg: 30, reps: 8 }], "hip-maquina": [{ kg: 20, reps: 8 }] },
    });
    expect(progressoCriterio(qualquer, parcial)).toBeCloseTo(30 / 40);
  });
  it("qualquer: carga da máquina não entra na conta da barra", () => {
    const soBarra = calc("b", { tipo: "qualquer", regras: [barra.regra!] });
    const c = ctx({ medidas: { massa: 80 }, cargas: { "hip-maquina": [{ kg: 100, reps: 8 }] } });
    expect(criterioCumprido(soBarra, c)).toBe(false);
    expect(progressoCriterio(soBarra, c)).toBe(0);
  });
  it("carga-relativa cumpre no limite mesmo com erro de ponto flutuante (1,1 × 100 = 110)", () => {
    const k = calc("f", { tipo: "carga-relativa", exercicio: "e", fatorPeso: 1.1, reps: 8 });
    expect(criterioCumprido(k, ctx({ medidas: { massa: 100 }, cargas: { e: [{ kg: 110, reps: 8 }] } }))).toBe(true);
  });
  it("melhorKg respeita o mínimo de reps e devolve null sem série", () => {
    expect(melhorKg([{ kg: 50, reps: 6 }, { kg: 45, reps: 8 }], 8)).toBe(45);
    expect(melhorKg(undefined, 8)).toBeNull();
    expect(melhorKg([{ kg: 50, reps: 6 }], 8)).toBeNull();
  });
});

describe("treinos-semana e dias-feitos", () => {
  const regra = calc("t", { tipo: "treinos-semana", minimo: 4, semanasSeguidas: 8 });
  const semana = (i: number) => {
    // i semanas atrás: reaproveita a conta do módulo via data
    return somarDias(HOJE, -7 * i);
  };
  it("4,4,3,4,4 nas últimas 5 semanas (da mais antiga à semana passada) → 2 seguidas → 2/8", () => {
    const valores = [4, 4, 3, 4, 4]; // mais antiga ... semana passada
    const treinosPorSemana: Record<string, number> = {};
    valores.forEach((v, k) => { treinosPorSemana[semanaISO(semana(5 - k))] = v; });
    const c = ctx({ treinosPorSemana });
    expect(progressoCriterio(regra, c)).toBeCloseTo(2 / 8);
    expect(criterioCumprido(regra, c)).toBe(false);
  });
  it("semana atual com 4 entra na conta; com 2 não zera as anteriores", () => {
    const base = { [semanaISO(semana(1))]: 4, [semanaISO(semana(2))]: 4 };
    expect(progressoCriterio(regra, ctx({ treinosPorSemana: { ...base, [semanaISO(HOJE)]: 4 } }))).toBeCloseTo(3 / 8);
    expect(progressoCriterio(regra, ctx({ treinosPorSemana: { ...base, [semanaISO(HOJE)]: 2 } }))).toBeCloseTo(2 / 8);
  });
  it("treinos-semana cumpre com as semanas seguidas pedidas", () => {
    const t: Record<string, number> = {};
    for (let i = 1; i <= 8; i++) t[semanaISO(semana(i))] = 4;
    expect(criterioCumprido(regra, ctx({ treinosPorSemana: t }))).toBe(true);
    expect(progressoCriterio(regra, ctx({ treinosPorSemana: t }))).toBe(1);
  });
  it("treinos-semana com `treinos` conta só as datas desses treinos (dia com dois deles conta 1)", () => {
    const so = calc("s", { tipo: "treinos-semana", minimo: 2, semanasSeguidas: 1, treinos: ["t-a", "t-b"] });
    const seg = somarDias(HOJE, -2);
    const ter = somarDias(HOJE, -1);
    // Semana cheia de treinos no total, mas só 1 data dos treinos pedidos: não cumpre.
    const um = { "t-a": [seg], "t-c": [ter, HOJE] };
    expect(criterioCumprido(so, ctx({ treinosPorSemana: { [semanaISO(HOJE)]: 3 }, datasPorTreino: um }))).toBe(false);
    // t-a e t-b no mesmo dia contam 1; com outro dia, 2.
    expect(criterioCumprido(so, ctx({ datasPorTreino: { "t-a": [seg], "t-b": [seg] } }))).toBe(false);
    expect(criterioCumprido(so, ctx({ datasPorTreino: { "t-a": [seg], "t-b": [ter] } }))).toBe(true);
    // Sem `datasPorTreino` no contexto, nada conta (nunca cai no total geral).
    expect(progressoCriterio(so, ctx({ treinosPorSemana: { [semanaISO(HOJE)]: 5 } }))).toBe(0);
  });
  it("treinos-semana com mínimo 0 (catálogo inválido) termina e não passa de 1", { timeout: 2000 }, () => {
    const zero = calc("z", { tipo: "treinos-semana", minimo: 0, semanasSeguidas: 3 });
    expect(progressoCriterio(zero, ctx())).toBe(1);
  });
  const dias = calc("d", { tipo: "dias-feitos", item: "x", dias: 4, janelaDias: 28 });
  it("dias-feitos: só conta datas dentro da janela (a de 28 dias atrás fica fora)", () => {
    const feitos = [HOJE, somarDias(HOJE, -1), somarDias(HOJE, -27), somarDias(HOJE, -28)];
    expect(progressoCriterio(dias, ctx({ diasFeitos: { x: feitos } }))).toBeCloseTo(3 / 4);
    expect(criterioCumprido(dias, ctx({ diasFeitos: { x: [...feitos, somarDias(HOJE, -5)] } }))).toBe(true);
  });
  it("dias-feitos ignora datas futuras e repetidas; item sem marcação dá 0", () => {
    expect(progressoCriterio(dias, ctx({ diasFeitos: { x: [HOJE, HOJE, somarDias(HOJE, 1)] } }))).toBeCloseTo(1 / 4);
    expect(progressoCriterio(dias, ctx())).toBe(0);
  });
  it("dias-feitos: item só de sábado em 4/28 segue no Nv 2 no sábado de manhã, antes de marcar", () => {
    const sabado = "2026-12-19";
    const rabisco: Atributo = {
      id: "rabisco", nome: "Rabisco", cor: "vinho",
      niveis: [{ numero: 1, nome: "N1", criterios: [] }, { numero: 2, nome: "N2", criterios: [dias] }],
    };
    const anteriores = [7, 14, 21, 28].map((n) => somarDias(sabado, -n));
    expect(nivelAtual(rabisco, ctx({ hoje: sabado, diasFeitos: { x: anteriores } }))).toBe(2);
    // marcou hoje: a janela volta a terminar hoje e o sábado de 28 dias atrás sai, sem mudar a conta
    expect(nivelAtual(rabisco, ctx({ hoje: sabado, diasFeitos: { x: [...anteriores, sabado] } }))).toBe(2);
  });
  it("dias-feitos no limite exato com o dia mais antigo feito: o nível segura a virada da noite", () => {
    const feitos = [somarDias(HOJE, -27), somarDias(HOJE, -14), somarDias(HOJE, -7), HOJE];
    expect(criterioCumprido(dias, ctx({ diasFeitos: { x: feitos } }))).toBe(true);
    const amanha = somarDias(HOJE, 1);
    expect(criterioCumprido(dias, ctx({ hoje: amanha, diasFeitos: { x: feitos } }))).toBe(true);
    // marcou amanhã: o mais antigo sai, o novo entra, a conta segue em 4
    expect(criterioCumprido(dias, ctx({ hoje: amanha, diasFeitos: { x: [...feitos, amanha] } }))).toBe(true);
  });
});

describe("declarado", () => {
  const c: Criterio = { id: "dec", descricao: "Fiz", tipo: "declarado" };
  it("cumpre só com declaração", () => {
    expect(criterioCumprido(c, ctx())).toBe(false);
    expect(progressoCriterio(c, ctx())).toBe(0);
    expect(criterioCumprido(c, ctx({ declaracoes: { dec: "2026-12-10" } }))).toBe(true);
    expect(progressoCriterio(c, ctx({ declaracoes: { dec: "2026-12-10" } }))).toBe(1);
  });
});

function atributo(): Atributo {
  const n = (numero: number, valor: number) => ({
    numero, nome: `N${numero}`, criterios: [calc(`c${numero}`, { tipo: "medida-max", medida: "volta-cintura", valor })],
  });
  return {
    id: "medida", nome: "Medida", cor: "vinho",
    niveis: [{ numero: 1, nome: "N1", criterios: [] }, n(2, 92), n(3, 89), n(4, 85)],
  };
}

describe("nivelAtual", () => {
  it("medida começa em 1; 91 cm sobe pra 2; 89 cm (o limite) vai a 3; nível 4 sem o 3 não conta", () => {
    const a = atributo();
    expect(nivelAtual(a, ctx())).toBe(1);
    expect(nivelAtual(a, ctx({ medidas: { "volta-cintura": 91 } }))).toBe(2);
    expect(nivelAtual(a, ctx({ medidas: { "volta-cintura": 89 } }))).toBe(3);
    // nível 3 com critério impossível: o 4, mesmo cumprido, não conta
    const b = atributo();
    b.niveis[2].criterios.push({ id: "x", descricao: "x", tipo: "declarado" });
    expect(nivelAtual(b, ctx({ medidas: { "volta-cintura": 80 } }))).toBe(2);
  });
  it("cai se a medida volta (sem memória)", () => {
    const a = atributo();
    expect(nivelAtual(a, ctx({ medidas: { "volta-cintura": 89 } }))).toBe(3);
    expect(nivelAtual(a, ctx({ medidas: { "volta-cintura": 94 } }))).toBe(1);
  });
});

describe("nível aceito: aviso, aceite e \"Agora não\" (decisão dela, 2026-12-21)", () => {
  const DIAS = PERFIL.metas.nivelAgoraNaoDias;
  const em89 = ctx({ medidas: { "volta-cintura": 89 } }); // critérios do 2 e do 3 cumpridos

  it("o número da espera vem do perfil (o exemplo usa outro, pra não esconder um 7 escrito no motor)", () => {
    expect(DIAS).not.toBe(7);
  });

  it("nivelPronto: só o próximo depois do aceito (um por vez), e nada se o disponível não passa do aceito", () => {
    const a = atributo();
    expect(nivelPronto(a, ctx(), 1)).toBeNull();
    expect(nivelPronto(a, em89, 1)).toBe(2);
    expect(nivelPronto(a, em89, 2)).toBe(3);
    expect(nivelPronto(a, em89, 3)).toBeNull();
    // o critério regrediu: o aceito não desce e nada é oferecido
    expect(nivelPronto(a, ctx({ medidas: { "volta-cintura": 94 } }), 3)).toBeNull();
  });

  it("silenciadoAte: o \"Agora não\" vale por N dias contando o dia do toque; data futura não silencia", () => {
    expect(silenciadoAte(undefined, HOJE, DIAS)).toBe(false);
    expect(silenciadoAte(HOJE, HOJE, DIAS)).toBe(true);
    expect(silenciadoAte(somarDias(HOJE, -(DIAS - 1)), HOJE, DIAS)).toBe(true);
    expect(silenciadoAte(somarDias(HOJE, -DIAS), HOJE, DIAS)).toBe(false);
    expect(silenciadoAte(somarDias(HOJE, 3), HOJE, DIAS)).toBe(false);
  });

  it("ofertaDeNivel: disponível > aceito mostra o aviso; aceito em dia não mostra", () => {
    const a = atributo();
    expect(ofertaDeNivel([a], em89, { aceitos: {}, agoraNao: {}, manter: {} })).toEqual({ atributo: a, nivel: 2, tipo: "subir" });
    expect(ofertaDeNivel([a], em89, { aceitos: { medida: 2 }, agoraNao: {}, manter: {} })).toEqual({ atributo: a, nivel: 3, tipo: "subir" });
    expect(ofertaDeNivel([a], em89, { aceitos: { medida: 3 }, agoraNao: {}, manter: {} })).toBeNull();
    expect(ofertaDeNivel([a], ctx(), { aceitos: {}, agoraNao: {}, manter: {} })).toBeNull();
  });

  it("ofertaDeNivel: \"Agora não\" silencia o atributo pelos dias do perfil e volta a perguntar depois; o outro segue", () => {
    const a = atributo();
    const b = { ...atributo(), id: "outra", nome: "Outra" };
    const ontem = somarDias(HOJE, -1);
    expect(ofertaDeNivel([a, b], em89, { aceitos: {}, agoraNao: { medida: ontem }, manter: {} })).toEqual({ atributo: b, nivel: 2, tipo: "subir" });
    expect(ofertaDeNivel([a], em89, { aceitos: {}, agoraNao: { medida: ontem }, manter: {} })).toBeNull();
    const depois = ctx({ hoje: somarDias(ontem, DIAS), medidas: { "volta-cintura": 89 } });
    expect(ofertaDeNivel([a], depois, { aceitos: {}, agoraNao: { medida: ontem }, manter: {} })).toEqual({ atributo: a, nivel: 2, tipo: "subir" });
  });
});

describe("critério que deixou de valer depois do aceite: pergunta se quer voltar (decisão dela, 2026-12-21)", () => {
  const DIAS = PERFIL.metas.nivelAgoraNaoDias;
  const sem = (aceitos: Record<string, number>, manter: Record<string, string> = {}) => ({ aceitos, agoraNao: {}, manter });

  it("nivelPraVoltar: só um abaixo do aceito, e só com o disponível abaixo dele; o 1 nunca volta", () => {
    const a = atributo();
    expect(nivelPraVoltar(a, ctx({ medidas: { "volta-cintura": 91 } }), 3)).toBe(2); // disponível 2 < 3
    expect(nivelPraVoltar(a, ctx(), 3)).toBe(2); // disponível 1: um de cada vez
    expect(nivelPraVoltar(a, ctx({ medidas: { "volta-cintura": 89 } }), 3)).toBeNull();
    expect(nivelPraVoltar(a, ctx(), 1)).toBeNull();
  });

  it("ofertaDeNivel oferece voltar; \"Manter\" silencia pelos dias do perfil e volta a perguntar depois", () => {
    const a = atributo();
    expect(ofertaDeNivel([a], ctx(), sem({ medida: 3 }))).toEqual({ atributo: a, nivel: 2, tipo: "voltar" });
    expect(ofertaDeNivel([a], ctx(), sem({ medida: 3 }, { medida: HOJE }))).toBeNull();
    const depois = ctx({ hoje: somarDias(HOJE, DIAS) });
    expect(ofertaDeNivel([a], depois, sem({ medida: 3 }, { medida: HOJE }))).toEqual({ atributo: a, nivel: 2, tipo: "voltar" });
  });

  it("o \"Agora não\" de subir não silencia a pergunta de voltar, nem o contrário", () => {
    const a = atributo();
    expect(ofertaDeNivel([a], ctx(), { aceitos: { medida: 3 }, agoraNao: { medida: HOJE }, manter: {} })?.tipo).toBe("voltar");
    expect(ofertaDeNivel([a], ctx({ medidas: { "volta-cintura": 89 } }), { aceitos: {}, agoraNao: {}, manter: { medida: HOJE } })?.tipo).toBe("subir");
  });
});

const etapaUm: Fase = {
  id: "etapa-um", nome: "Etapa um", descricao: "d", atributos: [], itens: [],
  criteriosSaida: [
    calc("cin", { tipo: "medida-max", medida: "volta-cintura", valor: 91 }, "Volta da cintura até 91 cm"),
    calc("pes", { tipo: "medida-max", medida: "massa", valor: 75 }, "Massa até 75 kg"),
  ],
};

describe("fase", () => {
  it("progressoFase é a média dos critérios de saída e 1 sem critério", () => {
    expect(progressoFase(etapaUm, ctx())).toBe(0);
    // cintura no meio do caminho → 0,5; massa 75 → 1
    expect(progressoFase(etapaUm, ctx({ medidas: { "volta-cintura": meio(P["volta-cintura"], 91), massa: 75 } }))).toBeCloseTo(0.75);
    expect(progressoFase({ ...etapaUm, criteriosSaida: [] }, ctx())).toBe(1);
  });
  it("faseSeguinte da etapa um é a dois; da última é null", () => {
    const f = (id: string): Fase => ({ ...etapaUm, id });
    const cat: Catalogo = { fases: [f("etapa-um"), f("etapa-dois")], atributos: [], itens: [], instrucoes: {}, exercicios: [], treinos: [], medidas: [], produtos: [], receitas: [], cardapios: [], areas: [], murais: [] };
    expect(faseSeguinte(cat, "etapa-um")?.id).toBe("etapa-dois");
    expect(faseSeguinte(cat, "etapa-dois")).toBeNull();
    expect(faseSeguinte(cat, "inexistente")).toBeNull();
  });
  it("linhaMeta da etapa um na partida", () => {
    expect(linhaMeta(etapaUm, ctx())).toBe(`Meta: volta da cintura até 91 cm · hoje ${virgula(P["volta-cintura"])} cm`);
  });
  it("linhaMeta usa kg pra massa, vírgula decimal e cai na descrição sem critério calculado", () => {
    const soMassa: Fase = { ...etapaUm, criteriosSaida: [etapaUm.criteriosSaida[1]] };
    expect(linhaMeta(soMassa, ctx())).toBe(`Meta: massa até 75 kg · hoje ${virgula(P.massa)} kg`);
    const dec: Fase = { ...etapaUm, criteriosSaida: [{ id: "d", descricao: "Fez a coisa", tipo: "declarado" }] };
    expect(linhaMeta(dec, ctx())).toBe("Meta: Fez a coisa");
    expect(linhaMeta({ ...etapaUm, criteriosSaida: [] }, ctx())).toBe("");
  });
});
