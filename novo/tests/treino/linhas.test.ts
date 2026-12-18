import { describe, expect, it } from "vitest";
import { CATALOGO } from "../../src/catalogo";
import type { Catalogo, Exercicio, PrescricaoExercicio, Treino } from "../../src/catalogo/tipos";
import { exercicioDaPrescricao, montarBlocos, prescricaoEmTexto, valoresAoMarcar, type Linha } from "../../src/treino/linhas";
import type { Serie } from "../../src/treino/tipos";

const treino = (id: string) => CATALOGO.treinos.find((t) => t.id === id)!;
const ex = (id: string): Exercicio => CATALOGO.exercicios.find((e) => e.id === id)!;
const serie = (prescricao: string, ordem: number, exercicio: string, kg: number | null, reps: number | null, feito: boolean): Serie => ({
  sessaoId: 1, prescricao, exercicio, ordem, kg, reps, ...(feito ? { feitoEm: 9 } : {}),
});
const U = (kg: number, reps: number) => ({ kg, reps });

describe("exercicioDaPrescricao", () => {
  const p = treino("pernas-seg").exercicios[1];
  it("sem escolha usa a preferida, nas duas academias", () => {
    expect(exercicioDaPrescricao(p, CATALOGO, "norte").id).toBe("elevacao-maquina");
    expect(exercicioDaPrescricao(p, CATALOGO, "sul").id).toBe("elevacao-maquina");
  });
  it("escolha válida vence", () => expect(exercicioDaPrescricao(p, CATALOGO, "norte", "elevacao-barra").id).toBe("elevacao-barra"));
  it("escolha que não existe cai na regra padrão", () => expect(exercicioDaPrescricao(p, CATALOGO, "norte", "nao-existe").id).toBe("elevacao-maquina"));
  it("escolha fora das opções do bloco cai na regra padrão", () => expect(exercicioDaPrescricao(p, CATALOGO, "norte", "prensa").id).toBe("elevacao-maquina"));
});

describe("fixture com academia restrita", () => {
  const e = (id: string, academias?: Exercicio["academias"]): Exercicio => ({ id, nome: id, instrucao: "i", grupo: "quadril-tras", ...(academias ? { academias } : {}) });
  const presc: PrescricaoExercicio = { exercicio: "a", alternativas: ["b", "c"], series: 2, repsMin: 8, repsMax: 10, descansoS: 60 };
  const c = { exercicios: [e("c"), e("a", ["norte"]), e("b", ["sul"])], treinos: [] } as unknown as Catalogo;
  it("preferida ausente na academia: 1ª alternativa que existe, na ordem da prescrição", () => {
    expect(exercicioDaPrescricao(presc, c, "sul").id).toBe("b");
    expect(exercicioDaPrescricao(presc, c, "norte").id).toBe("a");
  });
  it("escolha salva que não está na academia cai na regra padrão", () => {
    expect(exercicioDaPrescricao(presc, c, "norte", "b").id).toBe("a");
  });
  it("opcoes só com o que existe na academia", () => {
    const t: Treino = { id: "t", nome: "T", diaSemana: 1, fase: "f", exercicios: [presc] };
    expect(montarBlocos(t, c, "sul", {}, [], {})[0].opcoes.map((o) => o.id)).toEqual(["b", "c"]);
  });
});

describe("montarBlocos", () => {
  const t = treino("pernas-seg");
  it("um bloco por prescrição, na ordem, com 'series' linhas", () => {
    const b = montarBlocos(t, CATALOGO, "norte", {}, [], {});
    expect(b.map((x) => x.prescricao.exercicio)).toEqual(t.exercicios.map((p) => p.exercicio));
    expect(b.map((x) => x.linhas.length)).toEqual(t.exercicios.map((p) => p.series));
    expect(b[1].linhas.map((l) => l.ordem)).toEqual([0, 1, 2, 3]);
    expect(b[1].linhas.every((l) => l.prescricao === "elevacao-maquina" && l.exercicio.id === "elevacao-maquina" && !l.feito)).toBe(true);
  });
  it("elevação: escolha salva da barra vale só onde foi passada", () => {
    expect(montarBlocos(t, CATALOGO, "norte", { "elevacao-maquina": "elevacao-barra" }, [], {})[1].exercicio.id).toBe("elevacao-barra");
    expect(montarBlocos(t, CATALOGO, "sul", {}, [], {})[1].exercicio.id).toBe("elevacao-maquina");
  });
  it("rascunho e última vez do bloco são do exercício escolhido, nunca da outra variante", () => {
    const ultimas = { "elevacao-maquina": [U(40, 10)], "elevacao-barra": [U(30, 8)] };
    const b = montarBlocos(t, CATALOGO, "norte", { "elevacao-maquina": "elevacao-barra" }, [], ultimas);
    expect(b[1].linhas[0].ultima).toEqual(U(30, 8));
  });
  it("última vez entra por posição; linha além do que foi feito fica null", () => {
    const b = montarBlocos(t, CATALOGO, "norte", {}, [], { "elevacao-maquina": [U(40, 10), U(45, 8)] });
    expect(b[1].linhas.map((l) => l.ultima)).toEqual([U(40, 10), U(45, 8), null, null]);
  });
  it("ultimas null ou ausente dá null", () => {
    const b = montarBlocos(t, CATALOGO, "norte", {}, [], { "elevacao-maquina": null });
    expect(b[1].linhas.every((l) => l.ultima === null)).toBe(true);
  });
  it("bloco com troca no meio: feitas mostram a máquina; pendentes são da barra e pegam a 1ª e 2ª série da última vez da barra", () => {
    const rascunho = [serie("elevacao-maquina", 0, "elevacao-maquina", 40, 10, true), serie("elevacao-maquina", 1, "elevacao-maquina", 40, 9, true)];
    const ultimas = { "elevacao-maquina": [U(35, 10), U(35, 10), U(35, 10), U(35, 10)], "elevacao-barra": [U(30, 8), U(32, 8)] };
    const b = montarBlocos(t, CATALOGO, "norte", { "elevacao-maquina": "elevacao-barra" }, rascunho, ultimas);
    const l = b[1].linhas;
    expect(l.map((x) => x.exercicio.id)).toEqual(["elevacao-maquina", "elevacao-maquina", "elevacao-barra", "elevacao-barra"]);
    expect(l.map((x) => x.ultima)).toEqual([U(35, 10), U(35, 10), U(30, 8), U(32, 8)]);
    expect(l.map((x) => x.feito)).toEqual([true, true, false, false]);
    expect(b[1].exercicio.id).toBe("elevacao-barra");
  });
  it("todo bloco do catálogo real tem opcoes ≥ 2 nas duas academias", () => {
    for (const tr of CATALOGO.treinos) for (const a of ["norte", "sul"] as const)
      for (const b of montarBlocos(tr, CATALOGO, a, {}, [], {})) expect(b.opcoes.length, `${tr.id}/${b.prescricao.exercicio}/${a}`).toBeGreaterThanOrEqual(2);
  });
  it("rascunho preenche kgTexto formatado, repsTexto e feito; pendente digitado fica não feito", () => {
    const rascunho = [serie("elevacao-maquina", 0, "elevacao-maquina", 42.5, 8, true), serie("elevacao-maquina", 1, "elevacao-maquina", 40, null, false)];
    const l = montarBlocos(t, CATALOGO, "norte", {}, rascunho, {})[1].linhas;
    expect(l[0]).toMatchObject({ kgTexto: "42,5", repsTexto: "8", feito: true });
    expect(l[1]).toMatchObject({ kgTexto: "40", repsTexto: "", feito: false });
    expect(l[2]).toMatchObject({ kgTexto: "", repsTexto: "", feito: false });
  });
  it("kg 0 gravado aparece como '0'", () => {
    const l = montarBlocos(t, CATALOGO, "norte", {}, [serie("elevacao-maquina", 0, "elevacao-maquina", 0, 10, true)], {})[1].linhas;
    expect(l[0].kgTexto).toBe("0");
  });
  it("ladoExtra marca todas as linhas com lado; sem ladoExtra não há lado", () => {
    const b = montarBlocos(t, CATALOGO, "norte", {}, [], {});
    expect(b[0].linhas.every((l) => l.lado === "esquerdo")).toBe(true);
    expect(b[1].linhas.every((l) => l.lado === undefined)).toBe(true);
  });
  it("parciais só na última linha da prescrição com parciaisNaUltima", () => {
    const b = montarBlocos(t, CATALOGO, "norte", {}, [], {});
    expect(b[1].linhas.map((l) => l.parciais)).toEqual([false, false, false, true]);
    expect(b[3].linhas.every((l) => !l.parciais)).toBe(true);
  });
  it("I2: a variante de peso livre (levantamento, afundo, agachamento com halter) no lugar da máquina não mostra parciais", () => {
    const casos: [string, string, string][] = [
      ["pernas-qua", "dobra-deitada", "levantamento-halter"],
      ["pernas-qua", "prensa-sentada", "afundo-banco"],
      ["pernas-sex", "prensa", "agachamento-halter"],
    ];
    for (const [tid, presc, livre] of casos) {
      const tr = treino(tid);
      const i = tr.exercicios.findIndex((p) => p.exercicio === presc);
      expect(tr.exercicios[i].parciaisNaUltima, presc).toBe(true);
      const naMaquina = montarBlocos(tr, CATALOGO, "norte", {}, [], {})[i];
      expect(naMaquina.linhas.at(-1)!.parciais, presc).toBe(true);
      const trocado = montarBlocos(tr, CATALOGO, "norte", { [presc]: livre }, [], {})[i];
      expect(trocado.exercicio.id).toBe(livre);
      expect(trocado.linhas.every((l) => !l.parciais), livre).toBe(true);
      // Última série feita no peso livre, bloco de volta na máquina: a linha feita também não mostra.
      const ultima = tr.exercicios[i].series - 1;
      const feita = montarBlocos(tr, CATALOGO, "norte", {}, [serie(presc, ultima, livre, 10, 10, true)], {})[i];
      expect(feita.linhas[ultima].parciais, livre).toBe(false);
    }
  });
});

describe("valoresAoMarcar", () => {
  const linha = (o: Partial<Linha>): Linha => ({
    ordem: 0, prescricao: "p", exercicio: ex("elevacao-barra"), ultima: null, kgTexto: "", repsTexto: "", feito: false, parciais: false, ...o,
  });
  it("vazios assumem a última vez", () => expect(valoresAoMarcar(linha({ ultima: U(40, 10) }))).toEqual({ kg: 40, reps: 10 }));
  it("digitado vence a última vez; vírgula vale", () => expect(valoresAoMarcar(linha({ kgTexto: "42,5", repsTexto: "8", ultima: U(40, 10) }))).toEqual({ kg: 42.5, reps: 8 }));
  it("kg vazio sem última vez vira 0", () => expect(valoresAoMarcar(linha({ repsTexto: "12" }))).toEqual({ kg: 0, reps: 12 }));
  it("reps vazio sem última vez falta reps", () => expect(valoresAoMarcar(linha({ kgTexto: "10", repsTexto: "" }))).toEqual({ falta: "reps" }));
  it("kg inválido nunca vira número", () => expect(valoresAoMarcar(linha({ kgTexto: "4..5", repsTexto: "10" }))).toEqual({ falta: "kg-invalido" }));
  it("reps inválido", () => expect(valoresAoMarcar(linha({ kgTexto: "10", repsTexto: "0", ultima: U(40, 10) }))).toEqual({ falta: "reps-invalido" }));
});

describe("prescricaoEmTexto", () => {
  const base = { exercicio: "p", alternativas: ["q"], series: 2, repsMin: 10, repsMax: 12, descansoS: 45 };
  it("séries, reps e descanso em m:ss", () => expect(prescricaoEmTexto(base)).toBe("2 séries de 10–12 · descanso 0:45"));
  it("com lado extra", () => expect(prescricaoEmTexto({ ...base, ladoExtra: "direito" })).toBe("2 séries de 10–12 · descanso 0:45 · só lado direito"));
  it("descanso de 1:30 e reps fixas", () => expect(prescricaoEmTexto({ ...base, series: 3, repsMin: 8, repsMax: 8, descansoS: 90 })).toBe("3 séries de 8 · descanso 1:30"));
  it("uma série só fica no singular", () => expect(prescricaoEmTexto({ ...base, series: 1 })).toBe("1 série de 10–12 · descanso 0:45"));
});
