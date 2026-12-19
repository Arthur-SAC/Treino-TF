import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";

// A fatia de /ajustes (E6, Task 24): o guia do "Não perturbe" com o Treino de exceção (instrução de tela).

const ID = "i-nao-perturbe";
const fatia = FATIAS.ajustes;
const guia = () => CATALOGO.instrucoes[ID];

describe("conteúdo de /ajustes", () => {
  it("a fatia traz só o guia do Não perturbe, e o perfil aponta pra ele", () => {
    expect(Object.keys(fatia.instrucoes ?? {})).toEqual([ID]);
    expect(PERFIL.instrucoesDeTela?.naoPerturbe).toBe(ID);
  });

  it("sem erro da área no perfil inteiro (inclusive órfã)", () => {
    expect(validarPerfil(PERFIL).filter((e) => e.includes(`"${ID}"`))).toEqual([]);
  });

  it("os 8 campos preenchidos, passos curtos, sem vídeo", () => {
    const g = guia();
    for (const campo of [g.praQueServe, g.quanto, g.ajusteAparelho, g.praRenderMais, g.comoSaberSeEstaCerto, g.adaptar.maisFacil, g.adaptar.maisDificil]) {
      expect(campo?.trim()).toBeTruthy();
    }
    expect(g.passos.length).toBeGreaterThanOrEqual(5);
    expect(g.errosComuns.length).toBeGreaterThan(0);
    for (const p of g.passos) expect(p.length, p).toBeLessThanOrEqual(200);
    expect(g.video).toBeUndefined();
  });

  it("o Treino entra como exceção e o teste é pelo botão da própria tela", () => {
    const g = guia();
    const passos = g.passos.join(" ");
    expect(passos).toMatch(/'Adicionar apps'.*'Treino'/);
    expect(passos).toMatch(/'Lembretes'/);
    expect(passos).toMatch(/'Permitir notificações'/);
    expect(g.comoSaberSeEstaCerto).toMatch(/'Testar em 10 s'/);
  });

  it("franco: não promete tocar no silencioso nem no vibrar", () => {
    const g = guia();
    expect(g.praQueServe).toMatch(/não deixa nenhuma notificação de app tocar com o celular no silencioso ou no vibrar/);
    // Prioridade alta não toca mais alto: sem exceção por app, o guia diz que os outros apps também tocam.
    expect(g.adaptar.maisFacil).not.toMatch(/prioridade/);
    expect(g.adaptar.maisFacil).toMatch(/os outros apps também vão tocar/);
    expect(g.errosComuns.join(" ")).toMatch(/vibrar ou no silencioso/);
  });
});
