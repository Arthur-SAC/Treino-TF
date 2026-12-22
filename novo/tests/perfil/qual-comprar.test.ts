import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { expoe } from "@perfil";
import { QUAL_COMPRAR } from "@/perfil/conteudo/qual-comprar";

// 2026-12-22: ela foi comprar e a Compras dizia só "Protetor de rosto · ~R$ 38", sem dizer qual. Todo produto que não é
// de mercado, e todo que tem instrução, diz o que comprar; o texto é neutro.
describe("qual comprar", () => {
  it("todo produto fora do mercado ou com instrução diz o que comprar", () => {
    const faltam = CATALOGO.produtos.filter((p) => (p.lugar !== "mercado" || p.instrucao !== undefined) && !p.compra?.trim()).map((p) => p.id);
    expect(faltam).toEqual([]);
  });

  it("toda chave é de um produto que existe", () => {
    const ids = new Set(CATALOGO.produtos.map((p) => p.id));
    expect(Object.keys(QUAL_COMPRAR).filter((id) => !ids.has(id))).toEqual([]);
  });

  it("nenhum texto de compra expõe", () => {
    for (const p of CATALOGO.produtos) if (p.compra) expect(expoe(p.compra), `${p.id}: ${p.compra}`).toBe(false);
  });

  it("a referência bate com a instrução do produto (mesma marca no texto)", () => {
    const marca: Record<string, RegExp> = { protetor: /Anasol/, "sabonete-rosto": /GL-01/, "hidratante-corpo": /Wever/, aparador: /QP1924/, "perfume-noite": /Khamrah/ };
    for (const [id, re] of Object.entries(marca)) {
      const p = CATALOGO.produtos.find((x) => x.id === id)!;
      const i = CATALOGO.instrucoes[p.instrucao!];
      expect(p.compra, id).toMatch(re);
      expect([...i.passos, i.praQueServe].join(" "), id).toMatch(re);
    }
  });
});
