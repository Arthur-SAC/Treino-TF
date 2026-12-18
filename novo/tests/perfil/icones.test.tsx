import { EXPOE, PERFIL } from "@perfil";
import { ICONES } from "@/ui/icones";
import { conferirDesenhoIcone } from "../ui/ajuda";

const ATRIBUTOS = [
  "cintura", "inferior", "pele", "superior", "mobilidade", "gingado", "comida", "sono",
  "trabalho", "pelos", "cabelo", "estilo", "consultas", "caes", "leitura", "desenho",
  "rpg", "conteudo", "financas", "peito", "danca", "voz",
];

const parse = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;

describe("ícones do perfil", () => {
  it("todo atributo do catálogo tem ícone", () => {
    for (const a of PERFIL.catalogo.atributos) expect(ICONES[`atributo:${a.id}`], a.id).toBeTruthy();
  });

  it("os desenhos vêm do perfil, só de atributo", () => {
    expect(Object.keys(PERFIL.icones).length).toBeGreaterThan(0);
    for (const [id, miolo] of Object.entries(PERFIL.icones)) {
      expect(id).toMatch(/^atributo:/);
      expect(ICONES[id], id).toContain(miolo);
    }
  });

  it("os 22 atributos da E2 continuam com ícone", () => {
    expect(ATRIBUTOS).toHaveLength(22);
    for (const a of ATRIBUTOS) expect(ICONES[`atributo:${a}`], a).toBeTruthy();
  });

  it("todo ícone tem a forma do motor", () => {
    for (const [id, svg] of Object.entries(ICONES)) conferirDesenhoIcone(id, svg);
  });

  it("nenhum id, título ou texto dentro dos SVG casa com EXPOE", () => {
    for (const [id, svg] of Object.entries(ICONES)) {
      expect(EXPOE.test(id), id).toBe(false);
      expect(EXPOE.test(svg), id).toBe(false);
      expect(EXPOE.test(parse(svg).textContent ?? ""), id).toBe(false);
    }
  });
});
