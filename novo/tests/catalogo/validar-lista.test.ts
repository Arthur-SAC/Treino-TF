import { PERFIL } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo/validar";
import type { Catalogo } from "@/catalogo/tipos";
import { baseLista } from "./base";

// Motor: só ids do perfil de exemplo (`prato` é o atributo de comida dele; `ritmo`, um de cuidado).
const erros = (mexer: (c: Catalogo) => void) => {
  const c = baseLista();
  mexer(c);
  return validarCatalogo(c);
};

describe("validarLista", () => {
  it("catálogo de lista mínimo válido não tem erros", () => expect(validarCatalogo(baseLista())).toEqual([]));

  it("o exemplo usa o atributo de comida dele", () => expect(PERFIL.atributoComida).toBe("prato"));

  describe("receita", () => {
    it("produto inexistente", () => {
      expect(erros((c) => (c.receitas[0].ingredientes[0].produto = "x"))).toContain('Receita "sopa": produto "x" não existe');
    });

    it("ingrediente com gramas ≤ 0 ou que não é número", () => {
      expect(erros((c) => (c.receitas[0].ingredientes[0].gramas = 0))).toContain('Receita "sopa": "lentilha" com gramas inválidas (0)');
      expect(erros((c) => (c.receitas[0].ingredientes[0].gramas = Number.NaN))).toContain('Receita "sopa": "lentilha" com gramas inválidas (NaN)');
    });

    it("sem passos ou com porções < 1 ou quebradas", () => {
      const e = erros((c) => {
        c.receitas[0].passos = [];
        c.receitas[0].porcoes = 0;
      });
      expect(e).toContain('Receita "sopa": sem passos');
      expect(e).toContain('Receita "sopa": porções inválidas (0)');
      expect(erros((c) => (c.receitas[0].porcoes = 1.5))).toContain('Receita "sopa": porções inválidas (1.5)');
    });

    it("kcal ≤ 0 e proteína negativa", () => {
      const e = erros((c) => {
        c.receitas[0].kcalPorcao = 0;
        c.receitas[0].proteinaPorcao = -1;
      });
      expect(e).toContain('Receita "sopa": kcal inválida (0)');
      expect(e).toContain('Receita "sopa": proteína inválida (-1)');
    });

    it("produto em receita que não é de comida", () => {
      expect(erros((c) => (c.receitas[0].ingredientes[0].produto = "locao"))).toContain('Receita "sopa": "locao" não é produto de comida');
    });

    it("o atributo de comida vem das regras, não do alias (F8)", () => {
      const c = baseLista();
      expect(validarCatalogo(c, { ...PERFIL, atributoComida: "ritmo" })).toContain('Receita "sopa": "lentilha" não é produto de comida');
    });

    it("nome visível que expõe", () => {
      expect(erros((c) => (c.receitas[0].nome = "Sopa segredo"))).toContain('Receita "sopa": nome visível expõe ("Sopa segredo")');
    });
  });

  describe("produto", () => {
    it("lugar inválido", () => {
      expect(erros((c) => ((c.produtos[2] as { lugar: string }).lugar = "loja"))).toContain('Produto "locao": lugar "loja" inválido');
    });

    it("preço negativo e duraDias ≤ 0", () => {
      const e = erros((c) => {
        c.produtos[2].precoRef = -1;
        c.produtos[2].duraDias = 0;
      });
      expect(e).toContain('Produto "locao": preço inválido (-1)');
      expect(e).toContain('Produto "locao": duraDias inválido (0)');
    });

    it("produto com atributo inexistente", () => {
      expect(erros((c) => (c.produtos[2].atributo = "x"))).toContain('Produto "locao": atributo "x" não existe');
    });

    it("nome visível que expõe", () => {
      expect(erros((c) => (c.produtos[2].nome = "Caixa segredo"))).toContain('Produto "locao": nome visível expõe ("Caixa segredo")');
    });

    it("peso pronto com fator positivo e estado escrito", () => {
      expect(erros((c) => (c.produtos[1].pronto = { fator: 0, estado: "cozida" }))).toContain('Produto "aveia": pronto inválido');
      expect(erros((c) => (c.produtos[1].pronto = { fator: 2, estado: " " }))).toContain('Produto "aveia": pronto inválido');
      expect(erros((c) => (c.produtos[1].pronto = { fator: 2, estado: "cozida" }))).toEqual([]);
    });

    it("pacote usado em receita sem embalagemG; a peso não precisa", () => {
      expect(erros((c) => delete c.produtos[1].embalagemG)).toContain('Produto "aveia": vendido em "pacote" sem embalagemG');
      expect(erros((c) => (c.produtos[1].embalagemG = 0))).toContain('Produto "aveia": embalagemG inválido (0)');
      // fora de receita, o pacote não precisa de embalagem
      expect(erros((c) => (delete c.produtos[1].embalagemG, (c.receitas[0].ingredientes = [c.receitas[0].ingredientes[0]])))).toEqual([]);
    });

    // Produto contado em doses (cápsula): a receita diz quantas, a compra repõe pela unidade e o duraDias.
    it("dose: precisa de duraDias e nome nas duas formas; não leva peso pronto nem embalagemG", () => {
      const dose = (c: Catalogo) => {
        c.produtos[1] = { id: "aveia", nome: "Aveia", lugar: "farmacia", precoRef: 30, unidade: "frasco", atributo: "prato", duraDias: 60, dose: { singular: "cápsula", plural: "cápsulas" } };
      };
      expect(erros(dose)).toEqual([]);
      expect(erros((c) => (dose(c), delete c.produtos[1].duraDias))).toContain('Produto "aveia": dose sem duraDias');
      expect(erros((c) => (dose(c), (c.produtos[1].dose = { singular: " ", plural: "cápsulas" })))).toContain('Produto "aveia": dose inválida');
      expect(erros((c) => (dose(c), (c.produtos[1].pronto = { fator: 2, estado: "cozida" })))).toContain('Produto "aveia": dose com peso pronto');
      expect(erros((c) => (dose(c), (c.produtos[1].embalagemG = 30)))).toContain('Produto "aveia": dose com embalagemG');
      expect(erros((c) => (dose(c), (c.receitas[0].ingredientes[1].gramas = 1.5)))).toContain('Receita "sopa": "aveia" com doses quebradas (1.5)');
    });
  });

  describe("cardápio", () => {
    const refeicao = (c: Catalogo, id: string) => c.cardapios[0].refeicoes.find((r) => r.id === id)!;

    it("jantar na sexta", () => {
      expect(erros((c) => refeicao(c, "janta").dias.push(5))).toContain('Cardápio "etapa-um": jantar na sexta (noite livre) em "janta"');
    });

    it("almoço na sexta pode", () => expect(erros((c) => (refeicao(c, "prato-do-dia").dias = [5]))).toEqual([]));

    it("refeição sem receita nem rodízio, ou com os dois", () => {
      const msg = 'Cardápio "etapa-um": "prato-do-dia" precisa de receita ou rodízio (só um)';
      expect(erros((c) => delete refeicao(c, "prato-do-dia").receita)).toContain(msg);
      expect(erros((c) => (refeicao(c, "prato-do-dia").rodizio = ["sopa"]))).toContain(msg);
      expect(erros((c) => (delete refeicao(c, "prato-do-dia").receita, (refeicao(c, "prato-do-dia").rodizio = [])))).toContain(msg);
    });

    it("receita da refeição ou do rodízio que não existe", () => {
      expect(erros((c) => (refeicao(c, "janta").receita = "x"))).toContain('Cardápio "etapa-um": "janta" receita "x" não existe');
      expect(erros((c) => (refeicao(c, "janta-junto").rodizio = ["sopa", "y"]))).toContain('Cardápio "etapa-um": "janta-junto" receita "y" não existe');
    });

    it("refeição de fim de semana fora de sábado/domingo", () => {
      expect(erros((c) => refeicao(c, "janta-junto").dias.push(3))).toContain('Cardápio "etapa-um": "janta-junto" é de fim de semana mas tem dia 3');
    });

    it("dia fora de 0 a 6 e porções < 1", () => {
      expect(erros((c) => refeicao(c, "janta").dias.push(7))).toContain('Cardápio "etapa-um": "janta" dia 7 inválido');
      expect(erros((c) => (refeicao(c, "janta").porcoes = 0))).toContain('Cardápio "etapa-um": "janta" porções inválidas (0)');
    });

    it("cardápio de fase inexistente", () => {
      expect(erros((c) => (c.cardapios[0].fase = "x"))).toContain('Cardápio "x": fase não existe');
    });

    it("dois cardápios da mesma fase", () => {
      expect(erros((c) => c.cardapios.push({ fase: "etapa-um", refeicoes: [] }))).toContain('Cardápio "etapa-um": repetido');
    });
  });

  describe("área e mural", () => {
    it("área chamada compras, área com atributo ou mural inexistente", () => {
      const e = erros((c) => {
        c.areas[0].atributos.push("x");
        c.areas[0].murais!.push("y");
        c.areas.push({ id: "compras", nome: "Outra", resumo: "r", cor: "musgo", atributos: [], secoes: ["rotina"] });
      });
      expect(e).toContain('Área "compras": id reservado');
      expect(e).toContain('Área "cozinha": atributo "x" não existe');
      expect(e).toContain('Área "cozinha": mural "y" não existe');
    });

    it("área sem seção ou com seção inválida", () => {
      expect(erros((c) => (c.areas[0].secoes = []))).toContain('Área "cozinha": sem seção');
      expect(erros((c) => c.areas[0].secoes.push("x" as never))).toContain('Área "cozinha": seção "x" inválida');
    });

    it("nome e resumo da área, nome do mural e título do pino que expõem", () => {
      const e = erros((c) => {
        c.areas[0].nome = "Área segredo";
        c.areas[0].resumo = "um segredo";
        c.murais[0].nome = "Mural segredo";
        c.murais[0].pinos[0].titulo = "Pino segredo";
      });
      expect(e).toContain('Área "cozinha": nome visível expõe ("Área segredo")');
      expect(e).toContain('Área "cozinha": resumo visível expõe ("um segredo")');
      expect(e).toContain('Mural "ideias": nome visível expõe ("Mural segredo")');
      expect(e).toContain('Pino "ideia-um": título visível expõe ("Pino segredo")');
    });

    it("pino com cor que não é hex de 6 dígitos ou link que não é https", () => {
      const e = erros((c) => {
        c.murais[0].pinos[0].cores = ["vermelho", "#abc"];
        c.murais[0].pinos[0].link = "http://exemplo.com";
      });
      expect(e).toContain('Pino "ideia-um": cor "vermelho" inválida');
      expect(e).toContain('Pino "ideia-um": cor "#abc" inválida');
      expect(e).toContain('Pino "ideia-um": link precisa ser https');
    });
  });

  describe("toda busca leva a uma camada que existe (F30)", () => {
    it("produto cujo atributo não está em nenhuma área com Produtos", () => {
      expect(erros((c) => (c.areas[0].secoes = c.areas[0].secoes.filter((s) => s !== "produtos")))).toContain('Produto "lentilha": nenhuma área mostra');
      expect(erros((c) => (c.areas[0].atributos = ["prato"]))).toContain('Produto "locao": nenhuma área mostra');
    });

    it("receita fora de todo cardápio", () => {
      expect(erros((c) => c.receitas.push({ ...c.receitas[0], id: "solta" }))).toContain('Receita "solta": fora de todo cardápio');
      // no rodízio conta
      expect(erros((c) => (c.receitas.push({ ...c.receitas[0], id: "solta" }), c.cardapios[0].refeicoes[2].rodizio!.push("solta")))).toEqual([]);
    });
  });

  describe("ids duplicados por coleção (F7)", () => {
    it.each([
      ["produtos", (c: Catalogo) => c.produtos.push({ ...c.produtos[0] }), "lentilha"],
      ["receitas", (c: Catalogo) => c.receitas.push({ ...c.receitas[0] }), "sopa"],
      ["áreas", (c: Catalogo) => c.areas.push({ ...c.areas[0] }), "cozinha"],
      ["murais", (c: Catalogo) => c.murais.push({ id: "ideias", nome: "Outro", pinos: [] }), "ideias"],
      ["pinos de murais diferentes", (c: Catalogo) => c.murais.push({ id: "outro", nome: "Outro", pinos: [{ id: "ideia-um", titulo: "Outra" }] }), "ideia-um"],
      ["refeições do cardápio", (c: Catalogo) => c.cardapios[0].refeicoes.push({ ...c.cardapios[0].refeicoes[0] }), "prato-do-dia"],
    ])("%s", (_nome, mexer, id) => expect(erros(mexer)).toContain(`Id duplicado: "${id}"`));

    it("produto pode ter o id de uma receita", () => {
      expect(erros((c) => c.produtos.push({ ...c.produtos[2], id: "sopa" }))).toEqual([]);
    });
  });

  // Ajuste pós-E5: o que a E5 deixou sem conferir e a E6 (Task 1) liga, uma regra por teste.
  describe("regras que a E6 liga", () => {
    it("momento fora de Momento em runtime", () => {
      expect(erros((c) => ((c.cardapios[0].refeicoes[0] as { momento: string }).momento = "ceia"))).toContain(
        'Cardápio "etapa-um": "prato-do-dia" com momento "ceia" inválido',
      );
    });

    it("refeição com dias vazio", () => {
      expect(erros((c) => (c.cardapios[0].refeicoes[0].dias = []))).toContain('Cardápio "etapa-um": "prato-do-dia" sem dia');
    });

    it("ingrediente repetido na mesma receita", () => {
      const e = erros((c) => c.receitas[0].ingredientes.push({ produto: "lentilha", gramas: 50 }));
      expect(e).toContain('Receita "sopa": "lentilha" repetido');
      expect(e.filter((x) => x.includes("repetido"))).toHaveLength(1);
    });

    it("reposição a peso (unidade kg com duraDias) sem embalagemG", () => {
      expect(erros((c) => (c.produtos[0].duraDias = 30))).toContain('Produto "lentilha": reposição a peso sem embalagemG');
      expect(erros((c) => ((c.produtos[0].duraDias = 30), (c.produtos[0].embalagemG = 500)))).toEqual([]);
    });
  });
});

// E6, Task 6b (G21/G22): produto por nível, instrução do produto e porção do casal.
describe("validarLista: campos da Task 6b", () => {
  /** A loção (atributo "ritmo") com o ritmo em 3 níveis. */
  const comNiveis = (mexer: (c: Catalogo) => void) =>
    erros((c) => {
      const ritmo = c.atributos.find((a) => a.id === "ritmo")!;
      ritmo.niveis = [
        { numero: 1, nome: "Partida", criterios: [] },
        { numero: 2, nome: "Dois", criterios: [{ id: "r2", descricao: "Fazer.", tipo: "declarado" }] },
        { numero: 3, nome: "Três", criterios: [{ id: "r3", descricao: "Fazer mais.", tipo: "declarado" }] },
      ];
      mexer(c);
    });
  const locao = (c: Catalogo) => c.produtos.find((p) => p.id === "locao")!;

  it("validador: nivelMin fora dos níveis do atributo, instrucao inexistente e porcoesCasal < 1 dão erro", () => {
    for (const n of [1, 0, 2.5, 4, Number.NaN]) {
      expect(comNiveis((c) => (locao(c).nivelMin = n))).toContain(`Produto "locao": nivelMin inválido (${n})`);
    }
    expect(comNiveis((c) => (locao(c).instrucao = "sumiu"))).toContain('Produto "locao": instrução "sumiu" não existe');
    for (const n of [0, -1, 1.5]) {
      expect(erros((c) => (c.cardapios[0].refeicoes[0].porcoesCasal = n))).toContain(`Cardápio "etapa-um": "prato-do-dia" porções do casal inválidas (${n})`);
    }
  });

  it("nivelMin de 2 até o último nível, instrução que existe e porcoesCasal inteiro ≥ 1 são válidos", () => {
    for (const n of [2, 3]) expect(comNiveis((c) => (locao(c).nivelMin = n))).toEqual([]);
    expect(comNiveis((c) => ((locao(c).instrucao = "i-manha"), (c.instrucoes["i-manha"].titulo = "Chá")))).toEqual([]);
    expect(erros((c) => (c.cardapios[0].refeicoes[0].porcoesCasal = 2))).toEqual([]);
  });

  it("nivelMin em produto de receita dá erro (o ingrediente faltaria na compra sem aviso)", () => {
    const e = erros((c) => {
      const prato = c.atributos.find((a) => a.id === "prato")!;
      prato.niveis = [...prato.niveis, { numero: 2, nome: "Dois", criterios: [{ id: "p2", descricao: "Fazer.", tipo: "declarado" }] }];
      c.produtos.find((p) => p.id === "lentilha")!.nivelMin = 2;
    });
    expect(e).toEqual(['Produto "lentilha": nivelMin em produto usado em receita']);
  });

  it("depoisDe: id que não existe ou o próprio produto dão erro; um produto que existe é válido", () => {
    expect(erros((c) => (locao(c).depoisDe = ["sumiu"]))).toContain('Produto "locao": depoisDe "sumiu" não existe');
    expect(erros((c) => (locao(c).depoisDe = ["locao"]))).toContain('Produto "locao": depoisDe "locao" é ele mesmo');
    expect(erros((c) => (c.produtos[0].depoisDe = ["locao"]))).toEqual([]);
  });

  const creme = { id: "creme", nome: "Creme", lugar: "farmacia" as const, precoRef: 10, unidade: "pote", atributo: "ritmo" };
  it("depoisDe em ciclo dá erro (a fila nunca andaria)", () => {
    const e = erros((c) => {
      c.produtos.push({ ...creme, depoisDe: ["locao"] });
      locao(c).depoisDe = ["creme"];
    });
    expect(e).toContain('Produto "locao": depoisDe forma ciclo');
    expect(e).toContain('Produto "creme": depoisDe forma ciclo');
    // em cadeia, sem fechar, é válido
    expect(erros((c) => (c.produtos.push({ ...creme, depoisDe: ["locao"] }), (c.produtos[0].depoisDe = ["creme"])))).toEqual([]);
  });

  it("depoisDe apontando pra produto que nunca entra na compra (atributo fora de todas as fases) dá erro", () => {
    const e = erros((c) => {
      c.atributos.push({ id: "jogo", nome: "Jogo", cor: "ardosia", niveis: [{ numero: 1, nome: "Partida", criterios: [] }] });
      c.areas[0].atributos.push("jogo");
      c.produtos.push({ ...creme, id: "dado", nome: "Dado", atributo: "jogo" });
      locao(c).depoisDe = ["dado"];
    });
    expect(e).toContain('Produto "locao": depoisDe "dado" nunca entra na compra');
  });

  it("atributo de um nível só não aceita nivelMin nenhum", () => {
    expect(erros((c) => (locao(c).nivelMin = 2))).toContain('Produto "locao": nivelMin inválido (2)');
  });
});

describe("validarPerfil: instrução de produto", () => {
  const comInstrucao = (mexer: (c: Catalogo) => void) => {
    const catalogo = structuredClone(PERFIL.catalogo) as Catalogo;
    catalogo.instrucoes["i-so-do-produto"] = { ...catalogo.instrucoes["i-locao"], titulo: "Só do produto" };
    mexer(catalogo);
    return validarPerfil({ ...PERFIL, catalogo });
  };

  it("Produto.instrucao conta como uso: a instrução não é órfã no validarPerfil", () => {
    // sem ninguém apontando, a instrução nova é órfã; o produto apontando pra ela, não
    expect(comInstrucao(() => {})).toContain('Instrução "i-so-do-produto": órfã (nada aponta pra ela)');
    expect(comInstrucao((c) => (c.produtos.find((p) => p.id === "dado")!.instrucao = "i-so-do-produto"))).toEqual([]);
  });

  it("instrução de produto sem título ou com título que expõe dá erro", () => {
    const dado = (c: Catalogo) => (c.produtos.find((p) => p.id === "dado")!.instrucao = "i-so-do-produto");
    expect(comInstrucao((c) => (dado(c), delete c.instrucoes["i-so-do-produto"].titulo))).toContain('Instrução "i-so-do-produto": produto sem título');
    expect(comInstrucao((c) => (dado(c), (c.instrucoes["i-so-do-produto"].titulo = "Um segredo")))).toContain(
      'Instrução "i-so-do-produto": título visível expõe ("Um segredo")',
    );
  });
});
