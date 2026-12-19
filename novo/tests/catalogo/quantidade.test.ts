import { quantidadeEmDoses } from "@/catalogo/quantidade";

// Produto contado em doses (cápsula): a tela mostra "1 cápsula", nunca gramas.
describe("quantidadeEmDoses", () => {
  const capsula = { dose: { singular: "cápsula", plural: "cápsulas" } };

  it("produto sem dose: null (a tela mostra gramas)", () => {
    expect(quantidadeEmDoses({}, 30)).toBeNull();
    expect(quantidadeEmDoses(undefined, 30)).toBeNull();
  });

  it("uma, várias e o número com espaço inquebrável", () => {
    expect(quantidadeEmDoses(capsula, 1)).toBe("1 cápsula");
    expect(quantidadeEmDoses(capsula, 2)).toBe("2 cápsulas");
    expect(quantidadeEmDoses(capsula, 4.0000001)).toBe("4 cápsulas");
  });
});
