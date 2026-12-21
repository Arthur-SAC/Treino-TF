import { PERFIL, PARTIDA, EXPOE } from "@perfil";
import { CATALOGO, expoe } from "@/catalogo";

it("o motor lê o catálogo e a partida do perfil", () => {
  expect(CATALOGO).toBe(PERFIL.catalogo);
  expect(PERFIL.partida).toBe(PARTIDA);
  expect(expoe("Preparação TH")).toBe(true);
  expect(EXPOE.test("Fundação")).toBe(false);
});

it("a cor dos rótulos e o texto da grande são os dela", () => {
  expect(PERFIL.marca.classes.rotulo).toBe("text-atributo-tijolo");
  expect(PERFIL.textos.chegouLa).toBe("Você chegou lá");
  // 2026-12-21: estilo com verba própria; a de cuidado sobe no N2 da Pele
  expect(PERFIL.textos.verba).toBe("Cuidado");
  expect(PERFIL.textos.verbaSeparada).toBe("Estilo");
  expect(PERFIL.metas.verbaSeparada).toEqual({ limite: 200, atributos: ["estilo"] });
  expect(PERFIL.metas.verbaCuidadoPorNivel).toEqual({ atributo: "pele", degraus: [{ nivelMin: 2, limite: 250 }] });
});
