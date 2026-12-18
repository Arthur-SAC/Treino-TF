import { PERFIL, type IdMedida } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo";
import { medidaDoCatalogo } from "@/catalogo/consultas";
import type { Perfil } from "@/catalogo/perfil";
import type { Medida } from "@/catalogo/tipos";
import { ordemDaFita } from "@/medir/ordem";
import { base } from "./base";

const CAT = PERFIL.catalogo;
/** O catálogo de exemplo com a medida `id` alterada. */
const comMedida = (id: IdMedida, muda: Partial<Medida>) => ({ ...CAT, medidas: CAT.medidas.map((m) => (m.id === id ? { ...m, ...muda } : m)) });
const errosDaMedida = (muda: Partial<Medida>) => validarCatalogo(comMedida("massa", muda));
const errosDoPerfil = (muda: Partial<Perfil>) => validarPerfil({ ...PERFIL, ...muda });

describe("validarCatalogo: medidas", () => {
  it("o catálogo de exemplo e o catálogo sem medida nenhuma são válidos", () => {
    expect(validarCatalogo(CAT)).toEqual([]);
    expect(validarCatalogo(base())).toEqual([]);
  });

  it("medida apontando pra instrução inexistente", () => expect(errosDaMedida({ instrucao: "x" })).toContain('Medida "massa": instrução "x" não existe'));

  it("medida sem desenho", () => {
    expect(errosDaMedida({ figura: undefined })).toContain('Medida "massa": sem desenho');
    expect(errosDaMedida({ figura: " " })).toContain('Medida "massa": sem desenho');
  });

  it.each([
    "<svg><script>alert(1)</script></svg>",
    '<svg onload="alert(1)"></svg>',
    '<svg/onload="alert(1)"></svg>',
    '<svg viewBox="0 0 1 1"onload="alert(1)"></svg>',
    "<svg viewBox='0 0 1 1'onload='alert(1)'></svg>",
    '<svg><a href="javascript:alert(1)"/></svg>',
  ])("desenho com código: %s", (figura) => expect(errosDaMedida({ figura })).toContain('Medida "massa": desenho com código'));

  it("atributo inocente com 'on' no meio não é código", () => expect(errosDaMedida({ figura: '<svg contentScriptType="text/css"></svg>' })).toEqual([]));

  it("nome de medida que expõe", () => expect(errosDaMedida({ nome: "Volta do segredo" })).toContain('Medida "massa": nome visível expõe ("Volta do segredo")'));

  it("medida repetida", () => expect(validarCatalogo({ ...CAT, medidas: [...CAT.medidas, CAT.medidas[0]] })).toContain('Id duplicado: "massa"'));
});

describe("validarPerfil: medidas", () => {
  it("medida faltando", () => {
    const catalogo = { ...CAT, medidas: CAT.medidas.filter((m) => m.id !== "volta-ombro") };
    expect(errosDoPerfil({ catalogo })).toContain('Perfil: medida "volta-ombro" não está no catálogo');
  });

  it("medida fora do vocabulário", () => {
    const catalogo = { ...CAT, medidas: [...CAT.medidas, { ...CAT.medidas[0], id: "volta-pulso" as IdMedida }] };
    expect(errosDoPerfil({ catalogo })).toContain('Perfil: medida "volta-pulso" fora do vocabulário');
  });

  it("medida com unidade diferente da do vocabulário", () => {
    expect(errosDoPerfil({ catalogo: comMedida("massa", { unidade: "cm" }) })).toContain('Perfil: medida "massa" em cm, o vocabulário diz kg');
  });
});

describe("validarPerfil: medir, metas e progresso", () => {
  const { medir, metas, progresso } = PERFIL;

  it("instruções de fotos e fita existem", () => {
    expect(CAT.instrucoes[medir.fotos.instrucao]).toBeDefined();
    expect(CAT.instrucoes[medir.fita.instrucao]).toBeDefined();
  });

  it("instrução de medir que não existe", () => {
    expect(errosDoPerfil({ medir: { ...medir, fotos: { ...medir.fotos, instrucao: "x" } } })).toContain('Perfil: instrução de medir "x" não existe');
    expect(errosDoPerfil({ medir: { ...medir, fita: { ...medir.fita, instrucao: "y" } } })).toContain('Perfil: instrução de medir "y" não existe');
  });

  it("desenho das fotos ou da fita ausente ou com código", () => {
    expect(errosDoPerfil({ medir: { ...medir, fotos: { ...medir.fotos, figura: "" } } })).toContain("Perfil: medir fotos sem desenho");
    expect(errosDoPerfil({ medir: { ...medir, fita: { ...medir.fita, figura: "<svg><script/></svg>" } } })).toContain("Perfil: medir fita com código no desenho");
  });

  it("faixa invertida, ou que deixa a partida de fora", () => {
    for (const faixa of [[240, 32], [100, 240]] as const) {
      const p = errosDoPerfil({ medir: { ...medir, faixas: { ...medir.faixas, massa: faixa } } });
      expect(p, String(faixa)).toContain('Perfil: medida "massa" com faixa inválida');
    }
  });

  it("cadência que não é de semanas inteiras", () => {
    for (const cadencia of [{ pesoDias: 5, fitaEFotosDias: 21 }, { pesoDias: 7, fitaEFotosDias: 20 }, { pesoDias: 7, fitaEFotosDias: 0 }]) {
      expect(errosDoPerfil({ metas: { ...metas, cadencia } }), JSON.stringify(cadencia)).toContain("Perfil: cadência inválida");
    }
  });

  it("rótulo do progresso que expõe", () => {
    const muda: Perfil["progresso"][] = [
      { ...progresso, destaque: { ...progresso.destaque, rotulo: "segredo" } },
      { ...progresso, razao: { ...progresso.razao, rotulo: "segredo" } },
      { ...progresso, resumo: [{ rotulo: "segredo", medidas: ["massa"] }] },
    ];
    for (const p of muda) expect(errosDoPerfil({ progresso: p })).toContain('Perfil: rótulo do progresso expõe ("segredo")');
  });
});

describe("consultas de medida", () => {
  it("ordemDaFita é a ordem do catálogo sem o peso do corpo", () => {
    expect(ordemDaFita(CAT, "massa")).toEqual(["volta-cintura", "volta-quadril", "volta-ombro"]);
  });

  it("medidaDoCatalogo devolve a medida, ou lança se ela não existe", () => {
    expect(medidaDoCatalogo(CAT, "volta-quadril").nome).toBe("Volta do quadril");
    expect(() => medidaDoCatalogo(base(), "massa")).toThrow('Medida "massa" não está no catálogo');
  });
});
