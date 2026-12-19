import { describe, expect, it } from "vitest";
import { gestoFechaPeriodo, itensDoDia } from "@/rotina/do-dia";
import type { Catalogo } from "@/catalogo/tipos";
import { CATALOGO } from "@/catalogo";
import { dataDeISO } from "@/rotina/data";
import { noiteLivre } from "@/rotina/fim-de-semana";

const base = { instrucao: "i", atributo: "a", resumo: "" };
const CAT: Catalogo = {
  fases: [{ id: "f1", nome: "Fase", descricao: "", atributos: ["a"], itens: ["semana", "todo-dia"], criteriosSaida: [] }],
  atributos: [],
  itens: [
    { ...base, id: "semana", nome: "Semana", periodo: "meio", dias: [1, 2, 3, 4] },
    { ...base, id: "todo-dia", nome: "Todo dia", periodo: "cedo", dias: [0, 1, 2, 3, 4, 5, 6] },
    { ...base, id: "fora-da-fase", nome: "Fora", periodo: "cedo", dias: [0, 1, 2, 3, 4, 5, 6] },
  ],
  instrucoes: {}, exercicios: [], treinos: [], medidas: [],
  produtos: [], receitas: [], cardapios: [], areas: [], murais: [],
};

const SEGUNDA = new Date(2026, 11, 14); // getDay 1
const SABADO = new Date(2026, 11, 19); // getDay 6

describe("itensDoDia", () => {
  it("agrupa os itens da fase pelos 4 períodos, com as 4 chaves mesmo vazias", () => {
    const r = itensDoDia(CAT, "f1", SEGUNDA);
    expect(Object.keys(r).sort()).toEqual(["cedo", "meio", "noite", "tarde"]);
    expect(r["cedo"].map((i) => i.id)).toEqual(["todo-dia"]);
    expect(r["meio"].map((i) => i.id)).toEqual(["semana"]);
    expect(r["tarde"]).toEqual([]);
    expect(r["noite"]).toEqual([]);
  });

  it("item com dias [1,2,3,4] não aparece no sábado (getDay 6)", () => {
    expect(SABADO.getDay()).toBe(6);
    const r = itensDoDia(CAT, "f1", SABADO);
    expect(r["meio"]).toEqual([]);
    expect(r["cedo"].map((i) => i.id)).toEqual(["todo-dia"]);
  });

  it("fase desconhecida devolve as 4 chaves vazias", () => {
    const r = itensDoDia(CAT, "nao-existe", SEGUNDA);
    expect(Object.values(r).every((l) => l.length === 0)).toBe(true);
    expect(Object.keys(r)).toHaveLength(4);
  });
});

describe("itensDoDia com fim de semana A/B", () => {
  const ids = (r: ReturnType<typeof itensDoDia>) => Object.values(r).flat().map((i) => i.id);
  const sab = dataDeISO("2026-12-19");
  it("no sábado A aparecem jogo-mesa, petisco-mesa e castanha e não cozinhar/sobremesa; no B o contrário", () => {
    const a = ids(itensDoDia(CATALOGO, "etapa-um", sab, "A"));
    expect(a).toEqual(expect.arrayContaining(["jogo-mesa", "petisco-mesa", "castanha"]));
    expect(a).not.toContain("cozinhar-junto");
    expect(a).not.toContain("doce");
    const b = ids(itensDoDia(CATALOGO, "etapa-um", sab, "B"));
    expect(b).toEqual(expect.arrayContaining(["cozinhar-junto", "doce"]));
    expect(b).not.toContain("jogo-mesa");
  });
  it("na sexta 18/12 a noite não tem tela-desligada nem apagar-luz e noiteLivre é true", () => {
    const r = ids(itensDoDia(CATALOGO, "etapa-um", dataDeISO("2026-12-18"), "A"));
    expect(r).not.toContain("tela-desligada");
    expect(r).not.toContain("apagar-luz");
    expect(r).toContain("creme-noite");
    expect(noiteLivre("2026-12-18")).toBe(true);
  });
  it("item com variante nunca aparece em dia útil", () => {
    const r = ids(itensDoDia(CATALOGO, "etapa-um", dataDeISO("2026-12-16"), "A"));
    expect(r).not.toContain("jogo-mesa");
    expect(r).not.toContain("cozinhar-junto");
  });
  it("sem variante informada, item com variante não entra", () => {
    expect(ids(itensDoDia(CATALOGO, "etapa-um", sab))).not.toContain("jogo-mesa");
  });
});

describe("gestoFechaPeriodo", () => {
  const itens = CATALOGO.itens.slice(0, 3);
  const [a, b, c] = itens.map((i) => i.id);
  it("fecha quando o item tocado completa o período", () => {
    expect(gestoFechaPeriodo(itens, new Set([a, b]), c)).toBe(true);
    expect(gestoFechaPeriodo(itens, new Set([a, b, c]), c)).toBe(true); // o toque já aplicado (otimista)
  });
  it("não fecha quando falta outro item", () => {
    expect(gestoFechaPeriodo(itens, new Set([a]), c)).toBe(false);
  });
  it("item opcional não segura nem fecha o período (E6, Task 12: sem cobrança)", () => {
    const opc = { ...itens[2], id: "opc", opcional: true as const };
    const comOpc = [itens[0], itens[1], opc];
    // o opcional desmarcado não impede de fechar
    expect(gestoFechaPeriodo(comOpc, new Set([a]), b)).toBe(true);
    // marcar o opcional nunca fecha (nem comemora de novo)
    expect(gestoFechaPeriodo(comOpc, new Set([a, b]), "opc")).toBe(false);
    // período só com opcional não fecha
    expect(gestoFechaPeriodo([opc], new Set(), "opc")).toBe(false);
  });
  it("no exemplo: o domingo cedo tem o opcional, e o período fecha sem ele", () => {
    const DOMINGO = new Date(2026, 11, 13); // getDay 0
    const tarde = itensDoDia(CATALOGO, CATALOGO.fases[0].id, DOMINGO)["cedo"];
    const opc = tarde.find((i) => i.opcional);
    expect(opc?.id).toBe("cantar-livre");
    const cobrados = tarde.filter((i) => !i.opcional).map((i) => i.id);
    expect(cobrados.length).toBeGreaterThan(0);
    const ultimo = cobrados.at(-1)!;
    expect(gestoFechaPeriodo(tarde, new Set(cobrados.slice(0, -1)), ultimo)).toBe(true);
    expect(gestoFechaPeriodo(tarde, new Set(cobrados), "cantar-livre")).toBe(false);
  });

  it("item que não é do período não fecha nada", () => {
    expect(gestoFechaPeriodo(itens.slice(0, 2), new Set([a, b]), c)).toBe(false);
    expect(gestoFechaPeriodo([], new Set(), a)).toBe(false);
  });
});
