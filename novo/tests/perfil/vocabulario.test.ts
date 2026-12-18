import { PERFIL, type Academia, type Grupo, type IdMedida, type Periodo } from "@perfil";
import type { Academia as AcademiaDoMotor, Grupo as GrupoDoMotor, IdMedida as IdMedidaDoMotor, Periodo as PeriodoDoMotor } from "@/catalogo/tipos";

it("academias, medidas e grupos são os de antes", () => {
  expectTypeOf<Academia>().toEqualTypeOf<"jardins" | "siqueira">();
  expectTypeOf<IdMedida>().toEqualTypeOf<"peso" | "pescoco" | "ombro" | "busto" | "sobBusto" | "cinturaFina" | "cinturaUmbigo" | "quadril" | "coxaE" | "coxaD" | "bracoE" | "bracoD">();
  expectTypeOf<Grupo>().toEqualTypeOf<(typeof PERFIL.grupos)[number]>();
  expectTypeOf<Grupo>().toEqualTypeOf<"gluteo" | "gluteo-medio" | "coxa" | "adutor" | "posterior" | "costas" | "peito" | "ombro-post" | "core" | "mobilidade">();
  expect(PERFIL.grupos).toEqual(["gluteo", "gluteo-medio", "coxa", "adutor", "posterior", "costas", "peito", "ombro-post", "core", "mobilidade"]);
  expect(PERFIL.academias).toEqual({ ids: ["jardins", "siqueira"], nomes: { jardins: "Jardins", siqueira: "Siqueira" }, padrao: "jardins" });
  expect([PERFIL.faseInicial, PERFIL.faseDaGrande, PERFIL.medidas.pesoCorporal]).toEqual(["fundacao", "preparacao", "peso"]);
  expect(PERFIL.medidas.ids).toEqual(["peso", "pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"]);
  expect(Object.entries(PERFIL.medidas.unidade).filter(([, u]) => u === "kg").map(([m]) => m)).toEqual(["peso"]);
  expect(Object.keys(PERFIL.medidas.unidade)).toEqual(PERFIL.medidas.ids);
});

it("o motor vê os mesmos tipos que o perfil", () => {
  expectTypeOf<AcademiaDoMotor>().toEqualTypeOf<Academia>();
  expectTypeOf<GrupoDoMotor>().toEqualTypeOf<Grupo>();
  expectTypeOf<IdMedidaDoMotor>().toEqualTypeOf<IdMedida>();
  expectTypeOf<PeriodoDoMotor>().toEqualTypeOf<Periodo>();
});

it("períodos do dia e rótulos são os de antes", () => {
  expectTypeOf<Periodo>().toEqualTypeOf<"antes-trabalho" | "no-trabalho" | "depois-trabalho" | "antes-dormir">();
  expect(PERFIL.periodos.ids).toEqual(["antes-trabalho", "no-trabalho", "depois-trabalho", "antes-dormir"]);
  expect(PERFIL.periodos.rotulos).toEqual({
    util: {
      "antes-trabalho": "Antes do trabalho",
      "no-trabalho": "No trabalho",
      "depois-trabalho": "Depois do trabalho",
      "antes-dormir": "Antes de dormir",
    },
    fimDeSemana: {
      "antes-trabalho": "Manhã",
      "no-trabalho": "Meio do dia",
      "depois-trabalho": "Tarde",
      "antes-dormir": "Antes de dormir",
    },
  });
  expect(PERFIL.periodos.noiteLivre).toBe("antes-dormir");
});
