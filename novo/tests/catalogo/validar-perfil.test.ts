import { PERFIL, type Academia, type Periodo } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo";

// Sem nenhum id do perfil: roda com qualquer perfil (o de exemplo entra na Task 6).
describe("validarPerfil", () => {
  it("o perfil atual é coerente", () => expect(validarPerfil(PERFIL)).toEqual([]));

  it("fase inicial que não existe", () => {
    expect(validarPerfil({ ...PERFIL, faseInicial: "nao-existe" })).toContain('Perfil: fase inicial "nao-existe" não existe');
  });

  it("fase da grande que não existe", () => {
    expect(validarPerfil({ ...PERFIL, faseDaGrande: "nao-existe" })).toContain('Perfil: fase da grande "nao-existe" não existe');
  });

  it("academia padrão fora da lista", () => {
    const p = { ...PERFIL, academias: { ...PERFIL.academias, padrao: "nao-existe" as Academia } };
    expect(validarPerfil(p)).toContain('Perfil: academia padrão "nao-existe" fora da lista');
  });

  it("academia renomeada: chave é o resumo (8 hexadecimais) e o destino está na lista", () => {
    expect(validarPerfil(PERFIL).filter((e) => e.includes("renomeadas"))).toEqual([]);
    const com = (renomeadas: Record<string, string>) =>
      validarPerfil({ ...PERFIL, academias: { ...PERFIL.academias, renomeadas: renomeadas as Record<string, Academia> } });
    expect(com({ d40d7c83: "nao-existe" })).toContain('Perfil: academias.renomeadas.d40d7c83 aponta pra "nao-existe", fora da lista');
    expect(com({ velha: PERFIL.academias.padrao })).toContain('Perfil: academias.renomeadas tem a chave "velha", que não é um resumo (8 hexadecimais)');
  });

  it("data da partida inválida", () => {
    expect(validarPerfil({ ...PERFIL, partida: { ...PERFIL.partida, data: "17/12/2026" } })).toContain('Perfil: data da partida inválida ("17/12/2026")');
  });

  it.each([
    ["zero", { pesagem: 0, completo: 18 }],
    ["quebrado", { pesagem: 2.5, completo: 18 }],
    ["negativo", { pesagem: 3, completo: -1 }],
  ])("minutos de medir %s", (_nome, minutos) => {
    expect(validarPerfil({ ...PERFIL, medir: { ...PERFIL.medir, minutos } })).toContain("Perfil: minutos de medir precisam ser inteiros acima de 0");
  });

  it("dia das compras fora de 0 a 6", () => {
    expect(validarPerfil({ ...PERFIL, diaDasCompras: 7 })).toContain("Perfil: diaDasCompras inválido (7)");
    expect(validarPerfil({ ...PERFIL, diaDasCompras: 1.5 })).toContain("Perfil: diaDasCompras inválido (1.5)");
  });

  it("atributo de comida que não existe", () => {
    expect(validarPerfil({ ...PERFIL, atributoComida: "nao-existe" })).toContain('Perfil: atributo de comida "nao-existe" não existe');
  });

  it("sem grupos", () => expect(validarPerfil({ ...PERFIL, grupos: [] })).toContain("Perfil: sem grupos"));

  it("peso do corpo fora de kg", () => {
    const p = { ...PERFIL, medidas: { ...PERFIL.medidas, unidade: { ...PERFIL.medidas.unidade, [PERFIL.medidas.pesoCorporal]: "cm" as const } } };
    expect(validarPerfil(p)).toContain("Perfil: a medida de peso do corpo precisa ser em kg");
  });

  it("item com período fora da lista do perfil", () => {
    const item = PERFIL.catalogo.itens[0];
    const catalogo = { ...PERFIL.catalogo, itens: [{ ...item, periodo: "nao-existe" as Periodo }, ...PERFIL.catalogo.itens.slice(1)] };
    expect(validarPerfil({ ...PERFIL, catalogo })).toContain(`Perfil: item "${item.id}" no período "nao-existe", fora da lista`);
  });

  it("período sem rótulo", () => {
    const [p0] = PERFIL.periodos.ids;
    const { [p0]: _fora, ...util } = PERFIL.periodos.rotulos.util;
    const p = { ...PERFIL, periodos: { ...PERFIL.periodos, rotulos: { ...PERFIL.periodos.rotulos, util: util as typeof PERFIL.periodos.rotulos.util } } };
    expect(validarPerfil(p)).toContain(`Perfil: período "${p0}" sem rótulo de dia útil`);
    const q = { ...PERFIL, periodos: { ...PERFIL.periodos, rotulos: { ...PERFIL.periodos.rotulos, fimDeSemana: { ...PERFIL.periodos.rotulos.fimDeSemana, [p0]: " " } } } };
    expect(validarPerfil(q)).toContain(`Perfil: período "${p0}" sem rótulo de fim de semana`);
  });

  it("noite livre fora da lista de períodos", () => {
    const p = { ...PERFIL, periodos: { ...PERFIL.periodos, noiteLivre: "nao-existe" as Periodo } };
    expect(validarPerfil(p)).toContain('Perfil: noite livre "nao-existe" fora dos períodos');
  });

  it("texto da grande vazio ou que expõe", () => {
    expect(validarPerfil({ ...PERFIL, textos: { ...PERFIL.textos, chegouLa: " " } })).toContain("Perfil: texto da grande vazio");
    const exposto = { ...PERFIL, expoe: (t: string) => t === "segredo", textos: { ...PERFIL.textos, chegouLa: "segredo" } };
    expect(validarPerfil(exposto)).toContain('Perfil: texto da grande expõe ("segredo")');
  });

  it("rótulo da verba vazio ou que expõe", () => {
    expect(validarPerfil(PERFIL)).toEqual([]);
    expect(validarPerfil({ ...PERFIL, textos: { ...PERFIL.textos, verba: " " } })).toContain("Perfil: rótulo da verba vazio");
    const exposto = { ...PERFIL, expoe: (t: string) => t === "segredo", textos: { ...PERFIL.textos, verba: "segredo" } };
    expect(validarPerfil(exposto)).toContain('Perfil: rótulo da verba expõe ("segredo")');
  });

  it("atributo sem ícone", () => {
    const [a0] = PERFIL.catalogo.atributos;
    expect(validarPerfil({ ...PERFIL, icones: {} })).toContain(`Perfil: atributo "${a0.id}" sem ícone`);
  });

  it("o validador do catálogo usa os grupos das regras", () => {
    const e = PERFIL.catalogo.exercicios[0];
    expect(validarCatalogo(PERFIL.catalogo, { ...PERFIL, grupos: [] })).toContain(`Exercício "${e.id}": grupo "${e.grupo}" desconhecido`);
  });
});
