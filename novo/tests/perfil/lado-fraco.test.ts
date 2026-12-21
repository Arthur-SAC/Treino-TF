import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { EXERCICIOS_INFERIOR, LADO_FRACO_EXTRA, LADO_FRACO_PASSO } from "@/perfil/conteudo/exercicios-inferior";

// OBJETIVO §5 (auditoria de 2026-12-21): o glúteo esquerdo é o menor e a perna esquerda, a "mais lenta". Nos exercícios
// de uma perna o esquerdo vai primeiro e dita as repetições; nos de glúteo, quando a diferença for visível, uma série a
// mais só dele. A ponte de uma perna do aquecimento é outra coisa: só o lado direito (ladoExtra), e fica como está.

const ins = (id: string) => CATALOGO.instrucoes[EXERCICIOS_INFERIOR.find((e) => e.id === id)!.instrucao];
const deUmaPerna = EXERCICIOS_INFERIOR.filter((e) => ins(e.id).passos.some((p) => /Termine um lado/.test(p)));

describe("lado esquerdo primeiro nos exercícios de uma perna", () => {
  it("são os seis de uma perna da parte de baixo", () => {
    expect(deUmaPerna.map((e) => e.id).sort()).toEqual(
      ["abducao-polia", "aducao-polia", "agachamento-bulgaro", "coice-caneleira", "coice-polia", "extensao-caneleira"].sort(),
    );
  });

  it("todo exercício de uma perna manda começar pelo esquerdo, logo depois do 'termine um lado e troque'", () => {
    expect(LADO_FRACO_PASSO).toMatch(/esquerdo, o mais fraco/);
    expect(LADO_FRACO_PASSO).toMatch(/nem uma a mais/);
    for (const e of deUmaPerna) {
      const passos = ins(e.id).passos;
      const troca = passos.findIndex((p) => /Termine um lado/.test(p));
      expect(passos[troca + 1], e.id).toBe(LADO_FRACO_PASSO);
    }
  });

  it("nos de glúteo, a série a mais só do esquerdo enquanto a diferença for visível; nos outros, não", () => {
    for (const e of deUmaPerna) {
      const extra = ins(e.id).praRenderMais.includes(LADO_FRACO_EXTRA);
      expect(extra, e.id).toBe(e.grupo === "gluteo" || e.grupo === "gluteo-medio" || e.id === "agachamento-bulgaro");
    }
    expect(LADO_FRACO_EXTRA).toMatch(/visivelmente menor/);
  });

  it("a ponte de uma perna do aquecimento continua só do lado direito", () => {
    expect(ins("ponte-unilateral").passos.join(" ")).not.toContain(LADO_FRACO_PASSO);
  });
});
