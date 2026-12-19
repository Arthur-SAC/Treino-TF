import { validarCatalogo } from "@/catalogo/validar";
import type { Catalogo, PrescricaoExercicio } from "@/catalogo/tipos";
import { baseComTreino as base, instrucaoCompleta } from "./base";

const erros = (c: Catalogo) => validarCatalogo(c);
const presc = (c: Catalogo): PrescricaoExercicio => c.treinos[0].exercicios[0];

describe("validarCatalogo: exercícios e treinos", () => {
  it("catálogo com treino válido não tem erros", () => expect(validarCatalogo(base())).toEqual([]));

  it("exercício com instrução inexistente", () => {
    const c = base(); c.exercicios[0].instrucao = "x";
    expect(erros(c)).toContain('Exercício "hip": instrução "x" não existe');
  });

  it("instrução de exercício incompleta", () => {
    const c = base();
    const i = c.instrucoes["i-hip"];
    i.praQueServe = ""; i.quanto = ""; i.comoSaberSeEstaCerto = ""; i.errosComuns = [];
    i.adaptar = { maisFacil: "", maisDificil: "" };
    expect(erros(c)).toEqual(expect.arrayContaining([
      'Instrução "i-hip": sem "pra que serve"', 'Instrução "i-hip": sem "quanto"',
      'Instrução "i-hip": sem "como saber se está certo"', 'Instrução "i-hip": sem erros comuns',
      'Instrução "i-hip": sem "mais fácil"', 'Instrução "i-hip": sem "mais difícil"',
    ]));
  });

  it("desde a E6, instrução que não é de exercício também precisa dos campos todos", () => {
    const c = base(); c.instrucoes["i-manha"].errosComuns = [];
    expect(erros(c)).toEqual(['Instrução "i-manha": sem erros comuns']);
  });

  it("nota de academia sem ajuste do aparelho", () => {
    const c = base();
    c.exercicios[0].notaAcademia = { norte: "Pino 4." };
    c.instrucoes["i-hip"].ajusteAparelho = undefined;
    expect(erros(c)).toContain('Exercício "hip": nota de academia sem "ajuste do aparelho" na instrução');
  });

  it("quanto do exercício repete a prescrição", () => {
    const c = base(); c.instrucoes["i-hip"].quanto = "3 séries de 8 a 12";
    expect(erros(c)).toContain('Instrução "i-hip": "quanto" repete séries ou repetições (isso mora no treino)');
  });

  it("treino com exercício inexistente", () => {
    const c = base(); presc(c).exercicio = "x";
    expect(erros(c)).toContain('Treino "inf-a": exercício "x" não existe');
  });

  it("treino com fase inexistente", () => {
    const c = base(); c.treinos[0].fase = "x";
    expect(erros(c)).toContain('Treino "inf-a": fase "x" não existe');
  });

  it("repsMin maior que repsMax", () => {
    const c = base(); presc(c).repsMin = 12; presc(c).repsMax = 8;
    expect(erros(c)).toContain('Treino "inf-a": "hip" com repsMin 12 maior que repsMax 8');
  });

  it("repsMin zero", () => {
    const c = base(); presc(c).repsMin = 0;
    expect(erros(c)).toContain('Treino "inf-a": "hip" com repsMin 0 (mínimo 1)');
  });

  it("séries zero ou fracionadas", () => {
    const c = base(); presc(c).series = 0;
    expect(erros(c)).toContain('Treino "inf-a": "hip" com 0 séries (mínimo 1)');
    presc(c).series = 2.5;
    expect(erros(c)).toContain('Treino "inf-a": "hip" com 2.5 séries (precisa ser inteiro)');
  });

  it("treino vazio", () => {
    const c = base(); c.treinos[0].exercicios = [];
    expect(erros(c)).toContain('Treino "inf-a": sem exercícios');
  });

  it("exercício repetido no mesmo treino (entre prescrições, só a mensagem de repetido)", () => {
    const c = base(); c.treinos[0].exercicios.push({ ...presc(c), alternativas: ["hip2"] });
    const e = erros(c);
    expect(e).toContain('Treino "inf-a": "hip" repetido');
    expect(e.filter((x) => x.includes("repetida"))).toEqual([]);
  });

  it("alternativa de uma prescrição que é a preferida de outra conta como repetido", () => {
    const c = base();
    c.treinos[0].exercicios.push({ ...presc(c), exercicio: "hip2", alternativas: ["hip"] });
    expect(erros(c)).toEqual(expect.arrayContaining(['Treino "inf-a": "hip" repetido', 'Treino "inf-a": "hip2" repetido']));
  });

  it("dia da semana fora de 0–6", () => {
    const c = base(); c.treinos[0].diaSemana = 7;
    expect(erros(c)).toContain('Treino "inf-a": dia 7 inválido');
  });

  it("dois treinos no mesmo dia da mesma fase", () => {
    const c = base(); c.treinos.push({ ...c.treinos[0], id: "inf-b" });
    expect(erros(c)).toContain('Treinos "inf-a" e "inf-b" no mesmo dia da fase "etapa-um"');
  });

  it("item com alvo de treino inexistente", () => {
    const c = base(); c.itens[0].alvo = { tipo: "treino", treino: "x" };
    expect(erros(c)).toContain('Item "manha": treino "x" não existe');
  });

  it("item com alvo de treino existente é válido", () => {
    const c = base(); c.itens[0].alvo = { tipo: "treino", treino: "inf-a" };
    expect(erros(c)).toEqual([]);
  });

  it("alternativa inexistente", () => {
    const c = base(); presc(c).alternativas = ["x"];
    expect(erros(c)).toContain('Treino "inf-a": alternativa "x" de "hip" não existe');
  });

  it("alternativa igual à preferida: só 'alternativa … repetida' (B26)", () => {
    const c = base(); presc(c).alternativas = ["hip"];
    const e = erros(c);
    expect(e).toContain('Treino "inf-a": alternativa "hip" de "hip" repetida');
    expect(e).not.toContain('Treino "inf-a": "hip" repetido');
  });

  it("alternativa repetida na mesma prescrição", () => {
    const c = base(); presc(c).alternativas = ["hip2", "hip2"];
    const e = erros(c);
    expect(e).toContain('Treino "inf-a": alternativa "hip2" de "hip" repetida');
    expect(e).not.toContain('Treino "inf-a": "hip2" repetido');
  });

  it("alternativa de outro grupo", () => {
    const c = base();
    c.instrucoes["i-remada"] = instrucaoCompleta();
    c.exercicios.push({ id: "remada", nome: "Remada", instrucao: "i-remada", grupo: "tronco-tras" });
    presc(c).alternativas = ["remada"];
    expect(erros(c)).toContain('Treino "inf-a": alternativa "remada" de "hip" é de outro grupo');
  });

  it("exercício que o objetivo manda evitar é recusado, mesmo só como alternativa", () => {
    const c = base();
    c.instrucoes["i-proibido"] = instrucaoCompleta();
    c.exercicios.push({ id: "proibido-frente", nome: "Costas no cabo", instrucao: "i-proibido", grupo: "quadril-tras" });
    presc(c).alternativas = ["hip2", "proibido-frente"];
    expect(erros(c)).toContain('Exercício "proibido-frente": contraria o objetivo (proibido no exemplo)');
  });

  it("grupo desconhecido", () => {
    const c = base();
    (c.exercicios[0] as { grupo: string }).grupo = "grupo-inexistente";
    expect(erros(c)).toContain('Exercício "hip": grupo "grupo-inexistente" desconhecido');
  });

  it("coxa-dentro é grupo válido", () => {
    const c = base();
    c.exercicios[0].grupo = "coxa-dentro"; c.exercicios[1].grupo = "coxa-dentro";
    expect(erros(c)).toEqual([]);
  });

  it("prescrição sem alternativa", () => {
    const c = base(); presc(c).alternativas = [];
    expect(erros(c)).toContain('Treino "inf-a": "hip" sem alternativa (todo exercício precisa de ao menos uma)');
  });

  it("prescrição sem nenhuma opção em alguma academia", () => {
    const c = base(); c.exercicios[0].academias = ["norte"]; c.exercicios[1].academias = ["norte"];
    expect(erros(c)).toContain('Treino "inf-a": "hip" sem opção na sul');
  });

  it("prescrição com uma opção só em alguma academia", () => {
    const c = base(); c.exercicios[1].academias = ["norte"];
    expect(erros(c)).toContain('Treino "inf-a": "hip" sem alternativa na sul');
  });

  it("academias vazio", () => {
    const c = base(); c.exercicios[0].academias = [];
    expect(erros(c)).toContain('Exercício "hip": academias vazio (tire o campo pra valer em todas)');
  });

  it("nome de exercício que expõe", () => {
    const c = base(); c.exercicios[0].nome = "Segredo do treino";
    expect(erros(c)).toContain('Exercício "hip": nome visível expõe ("Segredo do treino")');
  });

  it("nome de treino que expõe", () => {
    const c = base(); c.treinos[0].nome = "Segredo do treino";
    expect(erros(c)).toContain('Treino "inf-a": nome visível expõe ("Segredo do treino")');
  });

  it("exercício com id repetido", () => {
    const c = base(); c.exercicios.push({ ...c.exercicios[0] });
    expect(erros(c)).toContain('Id duplicado: "hip"');
  });

  it("critério carga-relativa com exercício inexistente", () => {
    const c = base();
    c.atributos[0].niveis[1].criterios[0] = { id: "c1", descricao: "Carga.", tipo: "calculado", regra: { tipo: "carga-relativa", exercicio: "x", fatorPeso: 0.5, reps: 8 } };
    expect(erros(c)).toContain('Critério "c1": exercício "x" não existe');
  });

  it("carga-relativa dentro de 'qualquer' também é validada", () => {
    const c = base();
    c.atributos[0].niveis[1].criterios[0] = {
      id: "c1", descricao: "Carga.", tipo: "calculado",
      regra: { tipo: "qualquer", regras: [
        { tipo: "carga-relativa", exercicio: "hip", fatorPeso: 0.5, reps: 8 },
        { tipo: "carga-relativa", exercicio: "x", fatorPeso: 0.5, reps: 8 },
      ] },
    };
    expect(erros(c)).toEqual(['Critério "c1": exercício "x" não existe']);
  });

  it("carga-relativa com fator ≤ 0 ou reps < 1", () => {
    for (const [fatorPeso, reps] of [[0, 8], [-1, 8], [0.5, 0]]) {
      const c = base();
      c.atributos[0].niveis[1].criterios[0] = { id: "c1", descricao: "Carga.", tipo: "calculado", regra: { tipo: "carga-relativa", exercicio: "hip", fatorPeso, reps } };
      expect(erros(c), `${fatorPeso}/${reps}`).toEqual(['Critério "c1": carga-relativa precisa de fator > 0 e reps ≥ 1']);
    }
  });

  it("carga-relativa com exercício existente é válida", () => {
    const c = base();
    c.atributos[0].niveis[1].criterios[0] = { id: "c1", descricao: "Carga.", tipo: "calculado", regra: { tipo: "carga-relativa", exercicio: "hip", fatorPeso: 0.5, reps: 8 } };
    expect(erros(c)).toEqual([]);
  });
});
