import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { METAS_NIVEL, SONO_RAMPA } from "@/perfil/objetivo/metas";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 14: o conteúdo do sono. A rampa (código da Task 14c) leva a hora de deitar do início ao alvo de SONO_RAMPA,
// semana a semana; o horário de cada noite vem do bloco, nunca do texto. PC desligado e luz apagada só nas vésperas de
// dia útil (domingo a quinta): sexta e sábado a noite é livre.

const F = FATIAS.sono;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "sono"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id)!;
const criterios = () => CATALOGO.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios));
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const VESPERAS = [0, 1, 2, 3, 4];
const GUIAS = ["sono-rampa", "sono-noite"];

describe("sono (E6, Task 14)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("PERFIL.sono.itemLuz é a luz apagada", () => {
    expect(PERFIL.sono?.itemLuz).toBe("luz-apagada");
  });

  it("pc-desligado e luz-apagada: antes de dormir, só nas vésperas de dia útil, com o bloco da rampa, na fatia do sono", () => {
    for (const id of ["pc-desligado", "luz-apagada"]) {
      expect(item(id), id).toMatchObject({ periodo: "antes-dormir", dias: VESPERAS, atributo: "sono", alvo: { tipo: "sono" } });
      expect(ids(F.itens), id).toContain(id);
      for (const f of CATALOGO.fases) expect(f.itens, `${f.id} ${id}`).toContain(id);
    }
  });

  it("nenhum texto de instrução do sono crava horário: a hora vem do bloco", () => {
    for (const id of Object.keys(F.instrucoes)) expect(texto(id), id).not.toMatch(/\d\d:\d\d/);
    for (const i of F.itens) expect(`${i.nome} ${i.resumo}`, i.id).not.toMatch(/\d{1,2}[:h]\d*/);
  });

  it("a rampa no texto sai de SONO_RAMPA: passo, noites pra avançar e minutos de leitura", () => {
    const rampa = texto("sono-rampa");
    expect(rampa).toContain(`${SONO_RAMPA.passoMin} min`);
    expect(rampa).toContain(`${SONO_RAMPA.diasPraAvancar} noites`);
    expect(rampa).toContain(`${SONO_RAMPA.leituraMin} min`);
    expect(texto("pc-desligado")).toContain(`${SONO_RAMPA.leituraMin} min`);
    // sexta livre: o conteúdo diz que a rampa é de domingo a quinta
    expect(rampa).toMatch(/domingo a quinta/);
    expect(rampa).toMatch(/[Ss]exta e (o )?sábado.*livre/);
    // rodada 1: só conta noite apagada na hora do bloco; atraso maior que um passo não marca
    expect(rampa).toMatch(/na hora do bloco/);
    expect(ins("luz-apagada").adaptar.maisFacil).toContain(`até ${SONO_RAMPA.passoMin} min: apague e marque`);
    expect(ins("luz-apagada").adaptar.maisFacil).toMatch(/sem marcar/);
  });

  it("higiene do sono pela evidência: luz, tela, cafeína e calor (quarto fresco, ventilador)", () => {
    const t = [texto("sono-noite"), texto("pc-desligado"), texto("luz-apagada")].join(" ");
    for (const tema of [/luz baixa/, /celular|tela/, /cafeína/, /ventilador/, /fresc/]) expect(t).toMatch(tema);
  });

  it("os critérios sono-n* são calculados: dias-feitos de luz-apagada, com o limiar de METAS_NIVEL (G35)", () => {
    const sono = criterios().filter((c) => c.id.startsWith("sono-n"));
    expect(sono.map((c) => c.id)).toEqual(["sono-n2", "sono-n3", "sono-n4"]);
    sono.forEach((c, i) => {
      const meta = METAS_NIVEL.sonoNoites[i];
      expect(c).toMatchObject({ tipo: "calculado", regra: { tipo: "dias-feitos", item: "luz-apagada", dias: meta.dias, janelaDias: meta.janelaDias } });
      // sem "por 4 semanas" literal: as semanas saem da janela
      expect(c.descricao).toContain(`${meta.janelaDias / 7} semanas`);
    });
  });

  it("guias do sono com título; a área Hábitos tem o sono e a seção de guias", () => {
    expect(atributo("sono").guias).toEqual(GUIAS);
    for (const id of GUIAS) expect(ins(id)?.titulo?.trim(), id).toBeTruthy();
    const h = CATALOGO.areas.find((a) => a.id === "habitos")!;
    expect(h.atributos).toContain("sono");
    expect(h.secoes).toEqual(expect.arrayContaining(["rotina", "guias"]));
  });

  it("nenhum rótulo visível da área expõe", () => {
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
