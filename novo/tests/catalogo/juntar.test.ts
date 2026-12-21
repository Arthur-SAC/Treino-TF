import { juntar, type Fatia } from "@/catalogo/juntar";
import { validarCatalogo } from "@/catalogo/validar";
import { base, baseComTreino, baseLista } from "./base";

// Motor: só o catálogo de exemplo (base.ts), quebrado em fatias de nome inventado.

describe("juntar", () => {
  it("sem fatias dá um catálogo vazio, com todas as coleções", () => {
    expect(juntar()).toEqual({
      fases: [], atributos: [], itens: [], exercicios: [], treinos: [], medidas: [], instrucoes: {},
      produtos: [], receitas: [], cardapios: [], areas: [], murais: [], trocas: [],
    });
  });

  it("juntar concatena listas e une instruções", () => {
    const c = baseComTreino();
    const { exercicios, treinos, instrucoes, ...resto } = c;
    const comHip = { "i-hip": instrucoes["i-hip"], "i-hip2": instrucoes["i-hip2"] };
    const areaX: Fatia = { exercicios, treinos, instrucoes: comHip };
    const areaY: Fatia = { ...resto, instrucoes: { "i-manha": instrucoes["i-manha"] } };
    const junto = juntar(areaY, areaX, {});
    expect(junto.exercicios.map((e) => e.id)).toEqual(["hip", "hip2"]);
    expect(junto.treinos.map((t) => t.id)).toEqual(["inf-a"]);
    expect(Object.keys(junto.instrucoes)).toEqual(["i-manha", "i-hip", "i-hip2"]);
    expect(junto).toEqual({ ...c, trocas: [] }); // lote 5: a coleção opcional sai vazia
    expect(validarCatalogo(junto)).toEqual([]);
  });

  it("concatena na ordem das fatias, sem reordenar dentro de cada uma", () => {
    const c = baseLista();
    const [lentilha, aveia, locao] = c.produtos;
    const junto = juntar({ produtos: [locao] }, { produtos: [lentilha, aveia] });
    expect(junto.produtos.map((p) => p.id)).toEqual(["locao", "lentilha", "aveia"]);
  });

  it("não muda as fatias que recebeu", () => {
    const a: Fatia = { produtos: baseLista().produtos.slice(0, 1), instrucoes: { ...base().instrucoes } };
    const b: Fatia = { produtos: baseLista().produtos.slice(1) };
    const copia = structuredClone({ a, b });
    juntar(a, b);
    expect({ a, b }).toEqual(copia);
  });

  it("juntar lança com instrução duplicada entre fatias", () => {
    const a: Fatia = { instrucoes: base().instrucoes };
    expect(() => juntar(a, a)).toThrow('Instrução duplicada entre fatias: "i-manha"');
  });
});
