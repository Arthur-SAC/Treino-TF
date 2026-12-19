import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Catalogo } from "@/catalogo/tipos";
import { buscar } from "@/lista/busca";
import { camada } from "@/lista/camadas";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { rotaDoGuia } from "@/rotina/rota-guia";

// E6, Task 5b (G3): os guias dos atributos na Lista (camada "guias") e na busca. Motor: só o perfil de exemplo.
const c = CATALOGO;
const SEMANA = "2026-W51";
const GUIA = { id: "guia-folego", titulo: "Fôlego em quatro tempos" };
const copia = (): Catalogo => structuredClone(CATALOGO);

describe("rotaDoGuia", () => {
  it("leva a /guia/<id>", () => expect(rotaDoGuia("guia-folego")).toBe("/guia/guia-folego"));
});

describe("camada 'guias'", () => {
  it("a camada 'guias' da área lista os guias dos atributos dela", () => {
    const k = camada(c, ["cuidados", "etapa-um", "guias"], SEMANA, ANCORA_PADRAO);
    expect(k).toMatchObject({ tipo: "lista", titulo: "Guias", voltar: "/lista/cuidados/etapa-um", voltarRotulo: "Etapa um" });
    const ritmo = c.atributos.find((a) => a.id === "ritmo")!;
    expect(k?.tipo === "lista" && k.entradas).toEqual([{ rotulo: GUIA.titulo, rota: rotaDoGuia(GUIA.id), cor: ritmo.cor }]);
  });

  it("entra na lista de seções da fase, na ordem de `secoes`", () => {
    const k = camada(c, ["cuidados", "etapa-um"], SEMANA, ANCORA_PADRAO);
    expect(k?.tipo === "lista" && k.entradas.map((e) => e.rotulo)).toEqual(["Rotina", "Produtos", "Guias", "Mural"]);
  });

  it("na ordem dos atributos da área e de Atributo.guias, sem repetir o guia que dois atributos dividem", () => {
    const x = copia();
    x.instrucoes["guia-mesa"] = { ...x.instrucoes[GUIA.id], titulo: "Mesa arrumada" };
    x.atributos.find((a) => a.id === "jogo")!.guias = ["guia-mesa", GUIA.id];
    x.atributos.find((a) => a.id === "ritmo")!.guias = [GUIA.id];
    const k = camada(x, ["cuidados", "etapa-um", "guias"], SEMANA, ANCORA_PADRAO);
    // cuidados = ["ritmo", "jogo"]
    expect(k?.tipo === "lista" && k.entradas.map((e) => e.rotulo)).toEqual([GUIA.titulo, "Mesa arrumada"]);
  });

  it("guia não tem alvo dentro da Lista, e área sem a seção não abre 'guias'", () => {
    expect(camada(c, ["cuidados", "etapa-um", "guias", GUIA.id], SEMANA, ANCORA_PADRAO)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "guias"], SEMANA, ANCORA_PADRAO)).toBeNull();
  });

  it("guia sem instrução (o validador acusa) não vira entrada", () => {
    const x = copia();
    x.atributos.find((a) => a.id === "ritmo")!.guias = ["nao-existe", GUIA.id];
    const k = camada(x, ["cuidados", "etapa-um", "guias"], SEMANA, ANCORA_PADRAO);
    expect(k?.tipo === "lista" && k.entradas.map((e) => e.rota)).toEqual([rotaDoGuia(GUIA.id)]);
  });
});

describe("busca dos guias", () => {
  it("a busca acha o guia pelo título e nunca por palavra que só existe no texto da instrução", () => {
    const guia = { tipo: "guia", id: GUIA.id, titulo: GUIA.titulo, rota: rotaDoGuia(GUIA.id) };
    expect(buscar(c, "folego", "etapa-um")).toContainEqual(guia);
    expect(buscar(c, "QUATRO tempos", "etapa-um")[0]).toEqual(guia);
    // "diafragma" está só no passo do guia: nenhum resultado (e nenhum trecho do texto sai da busca)
    expect(c.instrucoes[GUIA.id].passos.join(" ")).toContain("diafragma");
    expect(buscar(c, "diafragma", "etapa-um")).toEqual([]);
  });

  it("o guia aparece uma vez só, mesmo listado em dois atributos", () => {
    const x = copia();
    x.atributos.find((a) => a.id === "jogo")!.guias = [GUIA.id];
    expect(buscar(x, "folego", "etapa-um").filter((r) => r.tipo === "guia")).toHaveLength(1);
  });
});

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");
const DONO = path.join(SRC, "rotina", "rota-guia.ts");
/** "/guia/ começando um literal (aspas ou crase): endereço montado no código; comentário não conta. */
const LITERAL_GUIA = /["'`]\/guia\//;

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const p = path.join(dir, nome);
    if (statSync(p).isDirectory()) return arquivos(p);
    return /\.(ts|tsx)$/.test(nome) ? [p] : [];
  });
}

describe("regra única", () => {
  it("rotaDoGuia é a única montagem de /guia/ (nenhum '/guia/' escrito à mão nas telas)", () => {
    const todos = arquivos(SRC);
    expect(todos).toContain(DONO);
    expect(readFileSync(DONO, "utf8")).toMatch(LITERAL_GUIA);
    const ofensores = todos
      .filter((p) => p !== DONO)
      .filter((p) => LITERAL_GUIA.test(readFileSync(p, "utf8")))
      .map((p) => path.relative(SRC, p).replace(/\\/g, "/"));
    // rotas.tsx declara o padrão da rota (/guia/:id), que não é montagem de endereço
    expect(ofensores).toEqual(["rotas.tsx"]);
    expect(readFileSync(path.join(SRC, "rotas.tsx"), "utf8").match(/["'`]\/guia\/[^"'`]*/g)).toEqual(['"/guia/:id']);
  });
});
