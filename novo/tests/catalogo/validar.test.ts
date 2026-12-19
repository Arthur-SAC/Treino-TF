import { validarCatalogo } from "@/catalogo/validar";
import type { Catalogo, Criterio, RegraCalculada } from "@/catalogo/tipos";
import { base } from "./base";

describe("validarCatalogo", () => {
  it("catálogo mínimo válido não tem erros", () => expect(validarCatalogo(base())).toEqual([]));

  it("item apontando pra instrução inexistente", () => {
    const c = base(); c.itens[0].instrucao = "x";
    expect(validarCatalogo(c)).toContain('Item "manha": instrução "x" não existe');
  });

  it("item apontando pra atributo inexistente", () => {
    const c = base(); c.itens[0].atributo = "x";
    expect(validarCatalogo(c)).toContain('Item "manha": atributo "x" não existe');
  });

  it("fase listando item ou atributo inexistente", () => {
    const c = base(); c.fases[0].itens.push("x"); c.fases[0].atributos.push("y");
    const e = validarCatalogo(c);
    expect(e).toContain('Fase "etapa-um": item "x" não existe');
    expect(e).toContain('Fase "etapa-um": atributo "y" não existe');
  });

  it("instrução sem passos ou sem pra-render-mais", () => {
    const c = base(); c.instrucoes["i-manha"].passos = []; c.instrucoes["i-manha"].praRenderMais = "";
    const e = validarCatalogo(c);
    expect(e).toContain('Instrução "i-manha": sem passos');
    expect(e).toContain('Instrução "i-manha": sem "pra render mais"');
  });

  it("vídeo sem conferência", () => {
    const c = base(); c.instrucoes["i-manha"].video!.conferidoEm = "";
    expect(validarCatalogo(c)).toContain('Instrução "i-manha": vídeo sem data de conferência');
  });

  it("rótulo visível que expõe", () => {
    const c = base(); c.atributos[0].nome = "Etapa segredo";
    expect(validarCatalogo(c)).toContain('Atributo "medida": nome visível expõe ("Etapa segredo")');
  });

  it("ids duplicados na mesma coleção", () => {
    const c = base(); c.itens.push({ ...c.itens[0] });
    expect(validarCatalogo(c)).toContain('Id duplicado: "manha"');
  });

  it("o mesmo id em coleções diferentes não é duplicado", () => {
    const c = base();
    c.atributos.push({ id: "rabisco", nome: "Rabisco", cor: "musgo", niveis: [{ numero: 1, nome: "Partida", criterios: [] }] });
    c.itens.push({ ...c.itens[0], id: "rabisco" });
    expect(validarCatalogo(c)).toEqual([]);
  });

  it("dia fora de 0–6", () => {
    const c = base(); c.itens[0].dias = [7];
    expect(validarCatalogo(c)).toContain('Item "manha": dia 7 inválido');
  });

  it.each([
    ["nome da fase", (c: Catalogo) => (c.fases[0].nome = "Fase segredo"), 'Fase "etapa-um": nome visível expõe ("Fase segredo")'],
    ["nome do nível", (c: Catalogo) => (c.atributos[0].niveis[1].nome = "Segredo"), 'Atributo "medida": nome do nível 2 expõe ("Segredo")'],
    ["nome do item", (c: Catalogo) => (c.itens[0].nome = "Segredo"), 'Item "manha": nome visível expõe ("Segredo")'],
    ["resumo do item", (c: Catalogo) => (c.itens[0].resumo = "Antes do segredo."), 'Item "manha": resumo visível expõe ("Antes do segredo.")'],
  ])("rótulo que expõe: %s", (_campo, mudar, erro) => {
    const c = base();
    mudar(c);
    expect(validarCatalogo(c)).toContain(erro);
  });

  it("guia do atributo apontando pra instrução inexistente", () => {
    const c = base(); c.atributos[0].guias = ["i-manha", "sumiu"]; c.instrucoes["i-manha"].titulo = "Chá sem pressa";
    expect(validarCatalogo(c)).toEqual(['Atributo "medida": guia "sumiu" não existe']);
  });

  it.each([[-1], [1.5], [7]])("dia %s é inválido", (dia) => {
    const c = base(); c.itens[0].dias = [1, dia];
    expect(validarCatalogo(c)).toEqual([`Item "manha": dia ${dia} inválido`]);
  });

  it("passo vazio ou só com espaço é erro", () => {
    const c = base(); c.instrucoes["i-manha"].passos = ["Prepare o chá.", "", "   "];
    expect(validarCatalogo(c)).toEqual(['Instrução "i-manha": passo 2 vazio', 'Instrução "i-manha": passo 3 vazio']);
  });

  it("'pra render mais' só com espaço é erro", () => {
    const c = base(); c.instrucoes["i-manha"].praRenderMais = "  \n ";
    expect(validarCatalogo(c)).toEqual(['Instrução "i-manha": sem "pra render mais"']);
  });

  describe("critérios, saída de fase e variante", () => {
    const calc = (regra?: RegraCalculada): Criterio => ({ id: "c1", descricao: "Medir.", tipo: "calculado", regra });
    const comCriterio = (k: Criterio) => { const c = base(); c.atributos[0].niveis[1].criterios = [k]; return c; };

    it("critério calculado sem regra", () =>
      expect(validarCatalogo(comCriterio(calc()))).toContain('Critério "c1": calculado sem regra'));

    it("critério declarado com regra", () => {
      const k: Criterio = { id: "c1", descricao: "Fazer.", tipo: "declarado", regra: { tipo: "medida-max", medida: "massa", valor: 1 } };
      expect(validarCatalogo(comCriterio(k))).toContain('Critério "c1": declarado não leva regra');
    });

    it("fase que não é a última sem critério de saída", () => {
      const c = base();
      c.fases.push({ id: "etapa-dois", nome: "Etapa dois", descricao: "Depois.", atributos: [], itens: [], criteriosSaida: [] });
      const e = validarCatalogo(c);
      expect(e).toContain('Fase "etapa-um": sem critério de saída');
      expect(e).not.toContain('Fase "etapa-dois": sem critério de saída');
    });

    it("id de critério repetido entre atributos e fases", () => {
      const c = base();
      c.fases[0].criteriosSaida = [{ id: "c1", descricao: "Sair.", tipo: "declarado" }];
      expect(validarCatalogo(c)).toContain('Id de critério duplicado: "c1"');
    });

    it("dias-feitos apontando pra item inexistente", () =>
      expect(validarCatalogo(comCriterio(calc({ tipo: "dias-feitos", item: "x", dias: 1, janelaDias: 28 })))).toContain('Critério "c1": item "x" não existe'));

    it("dias-feitos impossível na janela", () => {
      const c = comCriterio(calc({ tipo: "dias-feitos", item: "manha", dias: 24, janelaDias: 28 }));
      c.itens[0].dias = [1, 2, 3, 4, 5];
      expect(validarCatalogo(c)).toContain('Critério "c1": 24 dias não cabem em 28 (item só em 5 dias da semana)');
    });

    it("dias-feitos que cabe é válido", () => {
      const c = comCriterio(calc({ tipo: "dias-feitos", item: "manha", dias: 24, janelaDias: 28 }));
      expect(validarCatalogo(c)).toEqual([]);
    });

    it("níveis fora de ordem ou nível 1 com critério", () => {
      const c = base();
      c.atributos[0].niveis = [
        { numero: 1, nome: "Partida", criterios: [{ id: "c0", descricao: "Fazer.", tipo: "declarado" }] },
        { numero: 3, nome: "Pulou", criterios: [] },
      ];
      const e = validarCatalogo(c);
      expect(e).toContain('Atributo "medida": níveis devem ser 1, 2, 3…');
      expect(e).toContain('Atributo "medida": nível 1 é a partida e não tem critério');
      expect(e).toContain('Atributo "medida": nível 3 sem critério');
    });

    it("nível 2 sem critério", () => {
      const c = base(); c.atributos[0].niveis[1].criterios = [];
      expect(validarCatalogo(c)).toContain('Atributo "medida": nível 2 sem critério');
    });

    it("atributo sem níveis", () => {
      const c = base(); c.atributos[0].niveis = [];
      expect(validarCatalogo(c)).toContain('Atributo "medida": nível 1 obrigatório');
    });

    it("descrição de critério e de fase passam pela discrição", () => {
      const c = comCriterio({ id: "c1", descricao: "Antes do segredo.", tipo: "declarado" });
      c.fases[0].descricao = "Fase segredo.";
      const e = validarCatalogo(c);
      expect(e).toContain('Critério "c1": descrição visível expõe ("Antes do segredo.")');
      expect(e).toContain('Fase "etapa-um": descrição visível expõe ("Fase segredo.")');
    });

    it("fase listando atributo de forma repetida", () => {
      const c = base(); c.fases[0].atributos = ["medida", "medida"];
      expect(validarCatalogo(c)).toContain('Fase "etapa-um": atributo "medida" repetido');
    });

    it("qualquer com menos de 2 regras", () =>
      expect(validarCatalogo(comCriterio(calc({ tipo: "qualquer", regras: [{ tipo: "medida-max", medida: "massa", valor: 1 }] })))).toContain('Critério "c1": "qualquer" precisa de ao menos 2 regras'));

    it("qualquer valida as regras de dentro", () => {
      const r: RegraCalculada = { tipo: "qualquer", regras: [{ tipo: "medida-max", medida: "massa", valor: 1 }, { tipo: "dias-feitos", item: "x", dias: 1, janelaDias: 28 }] };
      expect(validarCatalogo(comCriterio(calc(r)))).toContain('Critério "c1": item "x" não existe');
    });

    it("variante fora do fim de semana", () => {
      const c = base(); c.itens[0].variante = "A"; c.itens[0].dias = [3];
      expect(validarCatalogo(c)).toContain('Item "manha": variante só em sábado ou domingo');
    });

    it("variante sem nenhum dia é rejeitada", () => {
      const c = base(); c.itens[0].variante = "A"; c.itens[0].dias = [];
      expect(validarCatalogo(c)).toContain('Item "manha": variante só em sábado ou domingo');
    });

    it("dias-feitos com dias ou janela ≤ 0 é rejeitado", () => {
      const e1 = validarCatalogo(comCriterio(calc({ tipo: "dias-feitos", item: "manha", dias: 0, janelaDias: 28 })));
      expect(e1).toContain('Critério "c1": dias-feitos precisa de dias ≥ 1 e janela ≥ 1');
      const e2 = validarCatalogo(comCriterio(calc({ tipo: "dias-feitos", item: "manha", dias: 1, janelaDias: 0 })));
      expect(e2).toContain('Critério "c1": dias-feitos precisa de dias ≥ 1 e janela ≥ 1');
    });

    it("treinos-semana com mínimo ou semanas < 1 é rejeitado", () => {
      const e1 = validarCatalogo(comCriterio(calc({ tipo: "treinos-semana", minimo: 0, semanasSeguidas: 4 })));
      expect(e1).toContain('Critério "c1": treinos-semana precisa de mínimo ≥ 1 e semanas ≥ 1');
      const e2 = validarCatalogo(comCriterio(calc({ tipo: "treinos-semana", minimo: 3, semanasSeguidas: 0 })));
      expect(e2).toContain('Critério "c1": treinos-semana precisa de mínimo ≥ 1 e semanas ≥ 1');
      expect(validarCatalogo(comCriterio(calc({ tipo: "treinos-semana", minimo: 3, semanasSeguidas: 4 })))).toEqual([]);
    });
    it("treinos-semana com `treinos` vazio ou com treino que não existe é rejeitado", () => {
      const vazio = validarCatalogo(comCriterio(calc({ tipo: "treinos-semana", minimo: 3, semanasSeguidas: 4, treinos: [] })));
      expect(vazio).toContain('Critério "c1": treinos-semana com lista de treinos vazia');
      const fantasma = validarCatalogo(comCriterio(calc({ tipo: "treinos-semana", minimo: 3, semanasSeguidas: 4, treinos: ["nao-existe"] })));
      expect(fantasma).toContain('Critério "c1": treino "nao-existe" não existe');
    });

    it("item opcional não pode ser o item de dias-feitos (opcional nunca cobra; E6, Task 12)", () => {
      const c = comCriterio(calc({ tipo: "dias-feitos", item: "manha", dias: 1, janelaDias: 28 }));
      c.itens[0].opcional = true;
      expect(validarCatalogo(c)).toContain('Critério "c1": item "manha" é opcional e não conta como hábito');
    });

    it("variante em sábado e domingo é válida", () => {
      const c = base(); c.itens[0].variante = "B"; c.itens[0].dias = [0, 6];
      expect(validarCatalogo(c)).toEqual([]);
    });
  });

  it("validarCatalogo: espera com passo fora do índice ou segundos fora de 5..3600 (ou não inteiro) dá erro em pt-BR", () => {
    const c = base();
    const ins = c.instrucoes["i-manha"];
    ins.passos = ["Prepare o chá.", "Espere."];
    ins.esperas = [{ passo: 1, segundos: 120 }];
    expect(validarCatalogo(c)).toEqual([]);

    // passo é 0-based no dado; a mensagem fala em base 1, como "passo N vazio"
    ins.esperas = [{ passo: ins.passos.length, segundos: 60 }, { passo: -1, segundos: 60 }];
    let e = validarCatalogo(c);
    expect(e).toContain(`Instrução "i-manha": espera no passo ${ins.passos.length + 1} não existe`);
    expect(e).toContain('Instrução "i-manha": espera no passo 0 não existe');

    ins.esperas = [{ passo: 0, segundos: 4 }, { passo: 0, segundos: 3601 }, { passo: 1, segundos: 2.5 }];
    e = validarCatalogo(c);
    expect(e).toContain('Instrução "i-manha": espera de 4 s inválida (use 5 a 3600)');
    expect(e).toContain('Instrução "i-manha": espera de 3601 s inválida (use 5 a 3600)');
    expect(e).toContain('Instrução "i-manha": espera de 2.5 s inválida (use 5 a 3600)');

    ins.esperas = [{ passo: 0, segundos: 5 }, { passo: 1, segundos: 3600 }];
    expect(validarCatalogo(c)).toEqual([]);
  });
});
