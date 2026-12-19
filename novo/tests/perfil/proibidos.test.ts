import { describe, expect, it } from "vitest";
import type { Fatia } from "@/catalogo/juntar";
import { rotulosDaFatia } from "./proibidos";

// Task 26: a guarda de dado pessoal varre todo rótulo visível da fatia, também o nome do atributo, dos níveis, dos
// critérios e o nome e o resumo da área (antes, só itens, produtos e títulos de instrução).
describe("rotulosDaFatia", () => {
  it("devolve cada rótulo visível com o id de onde veio", () => {
    const f = {
      itens: [{ id: "i", nome: "Item", resumo: "resumo do item" }],
      produtos: [{ id: "p", nome: "Produto" }],
      instrucoes: { g: { titulo: "Guia" } },
      atributos: [{ id: "a", nome: "Atributo", niveis: [{ numero: 2, nome: "Nível dois", criterios: [{ id: "c", descricao: "Critério" }] }] }],
      areas: [{ id: "ar", nome: "Área", resumo: "resumo da área" }],
      fases: [{ id: "f", nome: "Fase", descricao: "Descrição da fase", criteriosSaida: [] }],
    } as unknown as Fatia;
    expect(rotulosDaFatia(f)).toEqual(
      expect.arrayContaining([
        { id: "item:i.nome", texto: "Item" },
        { id: "atributo:a.nome", texto: "Atributo" },
        { id: "atributo:a.nivel2", texto: "Nível dois" },
        { id: "criterio:c", texto: "Critério" },
        { id: "area:ar.nome", texto: "Área" },
        { id: "area:ar.resumo", texto: "resumo da área" },
        { id: "fase:f.nome", texto: "Fase" },
      ]),
    );
  });
});
