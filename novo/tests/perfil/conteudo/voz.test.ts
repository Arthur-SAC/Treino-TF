import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { ItemRotina } from "@/catalogo/tipos";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { VOZ_HZ } from "@/perfil/objetivo/metas";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 21: a voz. O hormônio não muda a voz, é treino ([F2]: nada na Fundação, tudo da Construção em diante).
// Três itens curtos em casa (aquecer, cantarolar no tom com o medidor, ler em voz alta) e dois guias (ressonância e
// leveza; da leitura pra conversa). A faixa do medidor vem de VOZ_HZ por template.

const F = FATIAS.voz as { itens: ItemRotina[]; instrucoes: typeof CATALOGO.instrucoes };
const ITENS = ["voz-aquecimento", "voz-tom", "voz-leitura"];
const GUIAS = ["voz-ressonancia", "voz-conversa"];
const ids = (xs: { id: string }[] | undefined) => (xs ?? []).map((x) => x.id);
const idsDaArea = [...ITENS, ...GUIAS, "voz"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id);
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const FONTE = readFileSync(join(__dirname, "../../../src/perfil/conteudo/voz.ts"), "utf8");
const fase = (id: string) => CATALOGO.fases.find((f) => f.id === id)!;
const DEPOIS = ["construcao", "preparacao", "adaptacao", "forma", "manutencao"];

describe("voz (E6, Task 21)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("três itens de voz: nenhum na Fundação, os três em todas as fases a partir da Construção", () => {
    expect(ids(F.itens)).toEqual(ITENS);
    for (const id of ITENS) expect(fase("fundacao").itens, id).not.toContain(id);
    expect(fase("fundacao").itens.some((id) => item(id)?.atributo === "voz")).toBe(false);
    for (const f of DEPOIS) for (const id of ITENS) expect(fase(f).itens, `${f} ${id}`).toContain(id);
  });

  it("voz-tom abre o medidor (alvo tom); itens curtos, em casa, de segunda a quinta, sem sexta nem fim de semana", () => {
    expect(item("voz-tom")!.alvo?.tipo).toBe("tom");
    for (const id of ITENS) {
      const i = item(id)!;
      expect(i, id).toMatchObject({ atributo: "voz", instrucao: id, periodo: "depois-trabalho" });
      expect(i.dias.every((d) => d >= 1 && d <= 4), id).toBe(true);
      expect(texto(id), id).toMatch(/[Ee]m casa/);
    }
    // o N2 conta 3 vezes por semana: os itens diários ficam em 4 dias, com folga pra uma noite ruim
    expect(item("voz-tom")!.dias.length).toBeGreaterThan(3);
  });

  it("a faixa sai de VOZ_HZ pelo template: o fonte não tem 165 nem 220, e o texto do voz-tom tem a faixa", () => {
    expect(FONTE).not.toContain("165");
    expect(FONTE).not.toContain("220");
    expect(FONTE).toContain("VOZ_HZ");
    expect(texto("voz-tom")).toContain(`${VOZ_HZ[0]} a ${VOZ_HZ[1]} Hz`);
  });

  it("os passos do medidor usam os rótulos do botão e das classes do medidor", () => {
    for (const id of ["voz-tom", "voz-leitura"]) {
      expect(ins(id).passos.join(" "), id).toContain("Ligar microfone");
      expect(ins(id).passos.join(" "), id).toContain("Parar microfone");
      expect(ins(id).passos.join(" "), id).toContain("no alvo");
    }
  });

  it("rodada 1: canto à vontade em casa; o microfone para antes de gravar (o medidor desliga com o app no fundo); conversa ao vivo ou em chamada", () => {
    for (const id of ITENS) expect(ins(id).quanto, id).toContain("num canto onde você fique à vontade pra falar alto");
    const p = ins("voz-leitura").passos;
    const parar = p.findIndex((x) => x.includes("Parar microfone"));
    const gravar = p.findIndex((x) => x.startsWith("Grave no celular"));
    expect(parar).toBeGreaterThan(-1);
    expect(parar).toBeLessThan(gravar);
    expect(p.at(-1)).toMatch(/^Ouça a gravação/);
    expect(texto("voz-conversa")).toMatch(/ao vivo ou numa chamada/);
    expect(texto("voz-conversa")).not.toMatch(/alguém de casa|confiança em casa/);
  });

  it("o voz-n2 conta o Cantarolar (dias-feitos), não é declarado", () => {
    const n2 = CATALOGO.atributos.find((a) => a.id === "voz")!.niveis[1].criterios[0];
    expect(n2).toMatchObject({ id: "voz-n2", tipo: "calculado", regra: { tipo: "dias-feitos", item: "voz-tom" } });
  });

  it("o tom é só uma parte: ressonância, peso e entonação aparecem; seguro, sem falsete prolongado e com parar na dor", () => {
    const tudo = [...ITENS, ...GUIAS].map(texto).join(" ");
    expect(tudo).toMatch(/ressonância/i);
    expect(tudo).toMatch(/peso/i);
    expect(tudo).toMatch(/[Ee]ntonação/);
    expect(texto("voz-tom")).toMatch(/falsete/);
    for (const id of [...ITENS, ...GUIAS]) expect(ins(id).errosComuns.join(" "), id).toMatch(/pare na hora/);
    expect(texto("voz-aquecimento")).toMatch(/calor/);
  });

  it("recomenda a fonoaudiologia especializada (SUS ou clínica-escola), sem nomear lugar", () => {
    for (const id of ["voz-tom", "voz-conversa"]) {
      expect(texto(id), id).toMatch(/fonoaudióloga/);
      expect(texto(id), id).toMatch(/SUS/);
      expect(texto(id), id).toMatch(/clínica-escola/);
    }
  });

  it("os dois guias têm título e são do atributo voz; a área Movimento mostra a voz", () => {
    const voz = CATALOGO.atributos.find((a) => a.id === "voz")!;
    expect(voz.guias).toEqual(GUIAS);
    for (const g of GUIAS) expect(ins(g).titulo?.trim(), g).toBeTruthy();
    expect(CATALOGO.areas.find((a) => a.id === "movimento")!.atributos).toContain("voz");
  });

  it("toda instrução da voz marca a evidência como fraca", () => {
    for (const id of [...ITENS, ...GUIAS]) expect(ins(id).evidenciaFraca, id).toBe(true);
  });

  it("nenhum rótulo visível da área expõe", () => {
    for (const r of rotulosDaFatia(F)) expect(expoe(r.texto), r.id).toBe(false);
    expect(rotulosDaFatia(F).length).toBeGreaterThanOrEqual(ITENS.length * 2 + GUIAS.length);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
