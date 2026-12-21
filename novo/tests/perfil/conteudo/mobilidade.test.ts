import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { FLEX_CONSTRUCAO_MIN_DIA, FLEX_PRAZOS_MESES, HABITO, METAS_NIVEL } from "@/perfil/objetivo/metas";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 13: mobilidade avançada (core profundo, os testes do nível 3, pelve e coluna, resistência) e o fio entre os
// atributos: como mobilidade, treino, postura e dança se ligam (por referência, sem copiar texto de outra área) e o
// "pra vocês duas" espalhado nas instruções de vários atributos (objetivo §4, fio da intimidade).

const F = FATIAS.mobilidade;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "mobilidade"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id)!;
const criterio = (id: string) => CATALOGO.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios)).find((c) => c.id === id)!;
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const GUIAS = ["mobilidade-fio", "borboleta-teste", "ponte-60", "pelve-coluna", "resistencia-posicoes", "flexibilidade", "flex-metas"];

// O fio "pra vocês duas": instrução → atributo a que ela serve (o item, o treino ou o guia que a mostra).
const FIO: Record<string, string> = {
  "core-profundo": "mobilidade",
  "mobilidade-quadril": "mobilidade",
  "i-hip-thrust-maquina": "inferior",
  "i-hip-thrust": "inferior",
  rebolado: "danca",
  "i-supino-inclinado-maquina": "peito",
  "i-supino-inclinado-halteres": "peito",
  "seis-meses-antes": "consultas",
};

describe("mobilidade avançada e o fio (E6, Task 13)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("core-profundo: antes de dormir, todo dia, nome e resumo neutros, no atributo mobilidade, em todas as fases", () => {
    expect(item("core-profundo")).toMatchObject({
      nome: "Core profundo", resumo: "Contrair e soltar", periodo: "antes-dormir", dias: [0, 1, 2, 3, 4, 5, 6], atributo: "mobilidade",
    });
    expect(item("core-profundo").opcional).toBeUndefined();
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("core-profundo");
  });

  it("core-profundo ensina contrair, segurar e soltar por completo, com o reverse Kegel", () => {
    const passos = ins("core-profundo").passos.join(" ");
    expect(passos).toMatch(/soltar|solte/i);
    expect(passos).toMatch(/por completo/);
    expect(passos).toMatch(/segure/i);
    expect(passos).toMatch(/reverse Kegel/i);
  });

  it("mobilidade-n2 é calculado: dias-feitos de core-profundo no limiar de HABITO (G35; o id fica)", () => {
    expect(criterio("mobilidade-n2")).toMatchObject({
      tipo: "calculado",
      regra: { tipo: "dias-feitos", item: "core-profundo", dias: HABITO.dias, janelaDias: HABITO.janelaDias },
    });
  });

  it("guias da mobilidade com título; borboleta e ponte com a meta de METAS_NIVEL", () => {
    // rodada final (2026-12-21): o teste do tornozelo (guia do Inferior) também é da Mobilidade
    expect(atributo("mobilidade").guias).toEqual([...GUIAS, "i-joelho-na-parede"]);
    for (const id of GUIAS) expect(ins(id)?.titulo?.trim(), id).toBeTruthy();
    expect(texto("borboleta-teste")).toMatch(/cm/);
    expect(texto("borboleta-teste")).toContain(`${METAS_NIVEL.mobilidadeBorboletaMaxCm} cm`);
    expect(texto("ponte-60")).toContain(`${METAS_NIVEL.mobilidadePonteS} s`);
    // o descrito no nível bate com o guia
    expect(criterio("mobilidade-n3-borboleta").descricao).toContain(`${METAS_NIVEL.mobilidadeBorboletaMaxCm} cm`);
  });

  it("flexibilidade (decisão dela, 2026-12-21): mínimo na Fundação, 10–12 min por dia e metas da Construção em diante", () => {
    const [min, max] = FLEX_CONSTRUCAO_MIN_DIA;
    expect(FLEX_CONSTRUCAO_MIN_DIA).toEqual([10, 12]);
    expect(item("flexibilidade")).toMatchObject({ periodo: "depois-trabalho", dias: [0, 1, 2, 3, 4, 5, 6], atributo: "mobilidade" });
    expect(item("flexibilidade").resumo).toContain(`${min}–${max} min`);
    // Fundação: só o mínimo (os 4 min de quadril da manhã); o item de flexibilidade fica de fora
    const fundacao = CATALOGO.fases.find((f) => f.id === "fundacao")!;
    expect(fundacao.itens).toContain("mobilidade-quadril");
    expect(item("mobilidade-quadril").resumo).toMatch(/^4 min/);
    expect(fundacao.itens).not.toContain("flexibilidade");
    for (const f of CATALOGO.fases.filter((x) => x.id !== "fundacao")) expect(f.itens, f.id).toContain("flexibilidade");
    // os passos somam a faixa (esperas em segundos)
    const total = ins("flexibilidade").esperas!.reduce((s, e) => s + e.segundos, 0) / 60;
    expect(total).toBeGreaterThanOrEqual(min);
    expect(total).toBeLessThanOrEqual(max);
    // as metas com prazo vindo de FLEX_PRAZOS_MESES; o N5 da Mobilidade são elas
    const m = texto("flex-metas");
    for (const t of ["Mãos nos pés", "Borboleta perto do chão", "Espacate frontal", "Ponte completa"]) expect(m, t).toContain(t);
    expect(m).toContain(`uns ${FLEX_PRAZOS_MESES.maosNosPes} meses`);
    expect(m).toContain(`uns ${FLEX_PRAZOS_MESES.borboletaChao} meses`);
    expect(m).toContain(`uns ${FLEX_PRAZOS_MESES.espacateEPonte} meses`);
    expect(m).toMatch(/início da Construção/);
    expect(criterio("mobilidade-n5").descricao).toBe("Espacate frontal e ponte completa");
    // o texto de pelve e coluna não diz mais que mais tempo não traz ganho (contradizia a Construção)
    expect(texto("pelve-coluna")).not.toMatch(/não traz ganho/);
    expect(texto("pelve-coluna")).toContain(`${min} a ${max} min por dia`);
  });

  it("pelve e coluna: alonga o lado puxado, glúteo médio, coluna e ombro sem carga acima da cabeça", () => {
    const t = texto("pelve-coluna");
    expect(t).toMatch(/lado mais alto/);
    expect(t).toMatch(/glúteo médio/);
    expect(t).toMatch(/coluna|costas/);
    expect(t).toMatch(/(sem|nada de) carga acima da cabeça/i);
  });

  it("o fio: cita as peças das outras áreas pelo título ou pelo nome, sem copiar o texto delas", () => {
    const fio = ins("mobilidade-fio");
    const t = texto("mobilidade-fio");
    for (const nome of [item("mobilidade-quadril").nome, ins("postura-em-pe").titulo!, ins("caminhada").titulo!, item("rebolado").nome, item("core-profundo").nome]) {
      expect(t, nome).toContain(nome);
    }
    for (const outra of ["mobilidade-quadril", "postura-em-pe", "caminhada", "rebolado", "i-hip-thrust-maquina", "i-abdutora"]) {
      for (const passo of ins(outra).passos) expect(fio.passos, outra).not.toContain(passo);
    }
  });

  it("pra vocês duas em ≥ 5 instruções de ≥ 4 atributos, falando de duração, intensidade, quadril, resistência, beijo e ela primeiro", () => {
    const com = Object.keys(FIO).filter((id) => ins(id)?.praVoces?.trim());
    expect(com).toEqual(Object.keys(FIO));
    expect(new Set(com.map((id) => FIO[id])).size).toBeGreaterThanOrEqual(4);
    const tudo = com.map((id) => ins(id).praVoces!).join(" ");
    for (const tema of [/dura/i, /intens/i, /quadril/i, /resist/i, /beijo/i, /ela primeiro/i]) expect(tudo).toMatch(tema);
  });

  it("nenhum rótulo visível da área expõe; sem dado pessoal nem lado do corpo dela no texto", () => {
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
    for (const id of Object.keys(F.instrucoes)) expect(texto(id), id).not.toMatch(/glúteo (direito|esquerdo) (é )?menor/);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });

  // Tornozelo como alvo próprio (OBJETIVO §7; auditoria 2.4): um passo na mobilidade da manhã nos dias de baixo.
  it("tornozelo na mobilidade da manhã: seg, qua e sex, joelho à parede com o calcanhar no chão", () => {
    const m = ins("mobilidade-quadril")!;
    const passo = m.passos.find((p) => /^Tornozelo/.test(p));
    expect(passo).toMatch(/segunda, quarta e sexta/);
    expect(passo).toMatch(/calcanhar/);
    expect(m.quanto).toMatch(/1 min de tornozelo/);
  });
});
