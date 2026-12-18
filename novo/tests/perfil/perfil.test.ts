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
  expect(PERFIL.textos.verba).toBe("Cuidado e estilo");
});
