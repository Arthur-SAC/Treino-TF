import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { rotaDoItem } from "@/rotina/rota-item";
import { montarBlocos } from "@/treino/linhas";
import { PERFIL } from "@perfil";

// O catálogo dela: cobertura que os testes do motor (com o exemplo) não dão a ela.
describe("treinos do catálogo dela", () => {
  it("todo bloco tem pelo menos 2 opções em cada academia", () => {
    for (const t of CATALOGO.treinos) for (const a of PERFIL.academias.ids)
      for (const b of montarBlocos(t, CATALOGO, a, {}, [], {})) expect(b.opcoes.length, `${t.id}/${b.prescricao.exercicio}/${a}`).toBeGreaterThanOrEqual(2);
  });
  it("todo item com alvo treino aponta pra um treino que existe", () => {
    for (const i of CATALOGO.itens.filter((x) => x.alvo?.tipo === "treino")) {
      const id = rotaDoItem(i).replace("/treino/", "");
      expect(CATALOGO.treinos.some((t) => t.id === id), i.id).toBe(true);
    }
  });
});
