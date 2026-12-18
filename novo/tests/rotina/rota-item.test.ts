import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { ItemRotina } from "@/catalogo/tipos";
import { rotaDoItem } from "@/rotina/rota-item";

const base = { nome: "x", resumo: "y", periodo: "cedo" as const, dias: [1], instrucao: "i", atributo: "prato" } satisfies Omit<ItemRotina, "id">;

describe("rotaDoItem", () => {
  it("treino vai pra sessão, medir pra /medir, o resto pro item", () => {
    const itemTreino: ItemRotina = { ...base, id: "treino-pernas-seg", alvo: { tipo: "treino", treino: "pernas-seg" } };
    const itemMedir: ItemRotina = { ...base, id: "medir", alvo: { tipo: "medir" } };
    const itemComum: ItemRotina = { ...base, id: "manha" };
    expect(rotaDoItem(itemTreino)).toBe("/treino/pernas-seg");
    expect(rotaDoItem(itemMedir)).toBe("/medir");
    expect(rotaDoItem(itemComum)).toBe("/item/manha");
  });

  it("todo item do catálogo com alvo treino aponta pra um treino que existe", () => {
    for (const i of CATALOGO.itens.filter((x) => x.alvo?.tipo === "treino")) {
      const id = rotaDoItem(i).replace("/treino/", "");
      expect(CATALOGO.treinos.some((t) => t.id === id)).toBe(true);
    }
  });
});
