import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { criterioCumprido, nivelAtual } from "@/rotina/niveis";
import { semanaISO, somarDias } from "@/rotina/data";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HABITO, METAS_NIVEL, PARTIDA, SONO_RAMPA } from "@/perfil/objetivo/metas";

// E6, Task 3: atributos, níveis e fases revistos pelo objetivo. A E2 é dona dos ids (chave das declarações):
// esta lista fixa garante que nenhum some. O que a revisão acrescenta (voz-n3) entra no fim. Exceção: financas-n4
// saiu de propósito (2026-12-21): o N4 mudou de sentido e ganhou id novo (financas-n4-emergencia).

const ATRIBUTOS_E2 = [
  "cintura", "inferior", "pele", "superior", "mobilidade", "gingado", "comida", "sono", "trabalho", "pelos", "cabelo", "estilo",
  "consultas", "caes", "leitura", "desenho", "rpg", "conteudo", "financas", "peito", "danca", "voz",
];
const CRITERIOS_E2 = [
  "cintura-n2", "cintura-n3", "cintura-n4", "cintura-n5",
  "inferior-n2-treinos", "inferior-n2-carga", "inferior-n3-carga", "inferior-n4-quadril",
  "pele-n2", "pele-n3", "pele-n4", "superior-n2", "superior-n3",
  "mobilidade-n2", "mobilidade-n3-borboleta", "mobilidade-n3-ponte", "mobilidade-n4", "mobilidade-n5", "gingado-n2", "gingado-n3",
  "comida-n2", "comida-n3", "comida-n4", "sono-n2", "sono-n3", "sono-n4", "trabalho-n2", "trabalho-n3",
  "pelos-n2", "pelos-n3", "pelos-n4", "cabelo-n2", "cabelo-n3", "cabelo-n4", "estilo-n2", "estilo-n3",
  "consultas-n2", "consultas-n3", "consultas-n4", "consultas-n5", "caes-n2", "leitura-n2", "leitura-n3", "desenho-n2",
  "rpg-n2", "conteudo-n2", "conteudo-n3", "conteudo-n4", "financas-n2", "financas-n3",
  "peito-n2", "peito-n3", "danca-n2", "danca-n3", "voz-n2",
];
const SAIDA_E2 = ["saida-f1-cintura", "saida-f1-peso", "saida-f1-treinos", "saida-f2-cintura", "saida-f2-quadril", "saida-f2-razao", "saida-f3-exames", "saida-f3-data", "saida-f4-ano", "saida-f5-forma"];
const DEPOIS_DA_TH = ["adaptacao", "forma", "manutencao"];

const fatia = FATIAS.atributos;
const fase = (id: string) => CATALOGO.fases.find((f) => f.id === id)!;
const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id)!;
const criterios = () => CATALOGO.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios));
const criterio = (id: string) => criterios().find((c) => c.id === id)!;

describe("conteúdo de atributos e fases", () => {
  it("sem erro da área no perfil inteiro", () => {
    const ids = [
      ...fatia.atributos.map((a) => a.id),
      ...fatia.fases.map((f) => f.id),
      ...fatia.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios.map((c) => c.id))),
      ...fatia.fases.flatMap((f) => f.criteriosSaida.map((c) => c.id)),
    ];
    expect(validarPerfil(PERFIL).filter((e) => ids.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("os 22 atributos e os critérios da E2 continuam existindo", () => {
    expect(fatia.atributos.map((a) => a.id)).toEqual(ATRIBUTOS_E2);
    const nivel = new Set(criterios().map((c) => c.id));
    for (const id of CRITERIOS_E2) expect(nivel.has(id), id).toBe(true);
    const saida = new Set(CATALOGO.fases.flatMap((f) => f.criteriosSaida.map((c) => c.id)));
    for (const id of SAIDA_E2) expect(saida.has(id), id).toBe(true);
  });

  it("todo nível a partir do 2 tem pelo menos um critério", () => {
    for (const a of CATALOGO.atributos) {
      for (const n of a.niveis.filter((x) => x.numero >= 2)) expect(n.criterios.length, `${a.id} N${n.numero}`).toBeGreaterThan(0);
    }
  });

  // A voz entra já na Fundação (decisão dela, 2026-12-21): antes este teste travava "Fundação sem voz".
  it("Fundação sem peito e o atributo de Dança, com a voz; da dança fica só o item opcional (OBJETIVO §5)", () => {
    expect(fase("fundacao").atributos).not.toContain("peito");
    expect(fase("fundacao").atributos).toContain("voz");
    expect(fase("fundacao").atributos).not.toContain("danca");
    expect(fase("fundacao").itens).toContain("danca-livre");
    expect(CATALOGO.itens.find((i) => i.id === "danca-livre")?.opcional).toBe(true);
    expect(fase("fundacao").itens).not.toContain("rebolado");
    for (const f of CATALOGO.fases.filter((x) => x.id !== "fundacao")) expect(f.atributos, f.id).toContain("danca");
  });

  it("revisarAoChegar exatamente nas três fases depois da TH, e a descrição diz que é estimativa", () => {
    expect(CATALOGO.fases.filter((f) => f.revisarAoChegar).map((f) => f.id)).toEqual(DEPOIS_DA_TH);
    for (const id of DEPOIS_DA_TH) expect(fase(id).descricao, id).toMatch(/estimativa/);
  });

  it("N2 de Pele (libera o gel da noite) é declarado: uma semana ruim não derruba o nível nem tira o produto da compra", () => {
    const c = criterio("pele-n2");
    expect(c.tipo).toBe("declarado");
    expect(c.descricao).toBe(`Protetor ${HABITO.dias} de ${HABITO.janelaDias} manhãs`);
    // Declarou uma vez e não marcou mais o protetor: o nível continua 2.
    const ctx = { hoje: "2027-03-01", medidas: PARTIDA.medidas, cargas: {}, treinosPorSemana: {}, diasFeitos: {}, declaracoes: { "pele-n2": "2027-01-15" } };
    expect(nivelAtual(atributo("pele"), ctx)).toBe(2);
  });

  it("descrições com número saem das metas", () => {
    expect(METAS_NIVEL.pele.noitesSemana).toBe(7);
    expect(criterio("pele-n3").descricao).toBe("Gel da noite toda noite, sem irritar");
    expect(criterio("leitura-n3").descricao).toBe(`${SONO_RAMPA.leituraMin} min antes de dormir virou rotina`);
    expect(criterio("peito-n2").descricao).toBe(`Peito de cima no treino por ${METAS_NIVEL.peito.semanas} semanas`);
    // Task 21, rodada 1: o voz-n2 conta o Cantarolar (dias-feitos), vezesSemana × semanas na janela das semanas.
    const { vezesSemana, semanas } = METAS_NIVEL.voz;
    expect(criterio("voz-n2")).toMatchObject({
      tipo: "calculado", descricao: `${vezesSemana * semanas} de ${semanas * 7} dias feitos`,
      regra: { tipo: "dias-feitos", item: "voz-tom", dias: vezesSemana * semanas, janelaDias: semanas * 7 },
    });
  });

  it("N2 de Inferior conta só os treinos de baixo: seg+ter+qua (2 de baixo) não fecha a semana", () => {
    const c = criterio("inferior-n2-treinos");
    const baixo = CATALOGO.treinos.filter((t) => t.id.startsWith("inferior-")).map((t) => t.id);
    // Os de baixo de TODAS as fases (Task 4): Fundação com os ids da E3; da Construção em diante, inferior-<fase>-<letra>.
    expect(baixo).toEqual([
      "inferior-a", "inferior-b", "inferior-c",
      ...["construcao", "preparacao", "adaptacao", "forma", "manutencao"].flatMap((f) => ["a", "b", "c"].map((l) => `inferior-${f}-${l}`)),
    ]);
    for (const t of CATALOGO.treinos) expect(t.id.startsWith("inferior-"), t.id).toBe(t.exercicios[0].exercicio === "ponte-unilateral");
    expect(c.regra).toEqual({ tipo: "treinos-semana", minimo: METAS_NIVEL.inferior.treinosMinSemana, semanasSeguidas: METAS_NIVEL.inferior.semanasSeguidas, treinos: baixo });
    expect(c.descricao).toBe(`${METAS_NIVEL.inferior.semanasSeguidas} semanas seguidas com ${METAS_NIVEL.inferior.treinosMinSemana} treinos de baixo`);
    // Semanas ISO fechadas a partir de uma segunda: seg inferior-a, ter superior-a, qua inferior-b.
    const segundas = Array.from({ length: METAS_NIVEL.inferior.semanasSeguidas }, (_, i) => somarDias("2027-03-01", -7 * (i + 1)));
    const semana = (treinos: string[]) => {
      const datas: Record<string, string[]> = {};
      for (const seg of segundas) treinos.forEach((t, d) => (datas[t] ??= []).push(somarDias(seg, d)));
      return datas;
    };
    const base = { hoje: "2027-03-01", medidas: PARTIDA.medidas, cargas: {}, diasFeitos: {}, declaracoes: {} };
    const tres = Object.fromEntries(segundas.map((s) => [semanaISO(s), 3]));
    expect(criterioCumprido(c, { ...base, treinosPorSemana: tres, datasPorTreino: semana(["inferior-a", "superior-a", "inferior-b"]) })).toBe(false);
    expect(criterioCumprido(c, { ...base, treinosPorSemana: tres, datasPorTreino: semana(["inferior-a", "superior-a", "inferior-b", "superior-b", "inferior-c"]) })).toBe(true);
  });

  it("Voz ganha um nível de conversa (resultado, não só frequência)", () => {
    expect(atributo("voz").niveis.map((n) => n.criterios.map((c) => c.id))).toEqual([[], ["voz-n2"], ["voz-n3"]]);
  });
});
