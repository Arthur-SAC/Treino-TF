import { describe, expect, it } from "vitest";
import { CATALOGO, expoe } from "@/catalogo";
import { buscar } from "@/lista/busca";

// A busca com o conteúdo dela (os casos do motor, com o exemplo, estão em tests/lista/busca.test.ts).
const c = CATALOGO;
const f = "fundacao";
const titulos = (r: { titulo: string }[]) => r.map((x) => x.titulo);

describe("busca com o conteúdo dela", () => {
  it("ignora acento, caixa e espaço sobrando", () => {
    expect(buscar(c, "gluteo", f).length).toBeGreaterThan(0);
    expect(buscar(c, "  GLÚTEO ", f)).toEqual(buscar(c, "gluteo", f));
  });

  it("vários termos: todos precisam aparecer", () => {
    expect(titulos(buscar(c, "hip thr", f))).toEqual(expect.arrayContaining(["Hip thrust na máquina", "Hip thrust com barra"]));
    expect(buscar(c, "hip sardinha", f)).toEqual([]);
  });

  it("acha pela instrução e devolve o dono, com o rótulo neutro", () => {
    const r = buscar(c, "joelhos caírem", f); // texto da instrução de mobilidade-quadril
    expect(r[0]).toMatchObject({ tipo: "item", id: "mobilidade-quadril", rota: "/item/mobilidade-quadril" });
  });

  it("resultado nunca carrega trecho do texto que casou", () => {
    expect(Object.keys(buscar(c, "pizza", f)[0]).sort()).toEqual(["id", "rota", "tipo", "titulo"]);
  });

  it("acha produto e receita com a rota da camada", () => {
    expect(buscar(c, "protetor", f)).toContainEqual(expect.objectContaining({ tipo: "produto", id: "protetor", rota: "/lista/pele/fundacao/produtos/protetor" }));
    expect(buscar(c, "pizza", f)).toContainEqual(
      expect.objectContaining({ tipo: "receita", id: "pizza-frigideira", rota: "/lista/comida/fundacao/receitas/pizza-frigideira" }),
    );
  });

  it("nenhum rótulo de resultado expõe (buscando cada nome que a busca pode devolver)", () => {
    const nomes = [c.exercicios, c.itens, c.treinos, c.produtos, c.receitas, c.medidas].flatMap((xs) => xs.map((x) => x.nome));
    let vistos = 0;
    for (const nome of nomes) {
      for (const r of buscar(c, nome, f)) {
        vistos += 1;
        expect(expoe(r.titulo), `${nome}: ${r.titulo}`).toBe(false);
      }
    }
    expect(vistos).toBeGreaterThan(nomes.length / 2);
  });
});
