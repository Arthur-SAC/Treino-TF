import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { SONO_RAMPA } from "@/perfil/objetivo/metas";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 15: a leitura de antes de dormir. No papel e com luz baixa (decisão dela), só nas vésperas de dia útil
// (domingo a quinta): o lembrete da leitura toca logo depois do PC, e a leitura ocupa o tempo entre o PC desligado e a
// luz apagada (SONO_RAMPA.leituraMin). Sexta e sábado a noite é livre.

const F = FATIAS.leitura;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "leitura"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const FONTE = readFileSync(join(__dirname, "../../../src/perfil/conteudo/leitura.ts"), "utf8");
const VESPERAS = [0, 1, 2, 3, 4];

describe("leitura (E6, Task 15)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("item leitura: antes de dormir, só nas vésperas de dia útil, cobrado (o leitura-n2 conta ele), em todas as fases", () => {
    expect(ids(F.itens)).toEqual(["leitura"]);
    expect(item("leitura")).toMatchObject({ periodo: "antes-dormir", dias: VESPERAS, atributo: "leitura", instrucao: "leitura" });
    expect(item("leitura").opcional).toBeUndefined();
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("leitura");
    // o lembrete "ler" continua abrindo o item
    expect(PERFIL.lembretes?.itens.ler).toBe("leitura");
  });

  it("o item não promete minutos: o lembrete toca depois do PC e a leitura vai até a luz apagada (polimento final, P3)", () => {
    expect(item("leitura").resumo).toBe("no papel, luz baixa, até a luz apagada");
    expect(item("leitura").resumo).not.toMatch(/\d+ min/);
    expect(ins("leitura").quanto).not.toMatch(/\d+ min/);
    expect(ins("leitura").quanto).toContain("até a luz apagada");
    expect(ins("leitura").quanto).toContain("O lembrete toca logo depois do PC");
    expect(FONTE).not.toContain("leituraMin");
  });

  it("no papel, luz baixa, antes de dormir; tela fora; liga com o PC desligado e a luz apagada", () => {
    const t = texto("leitura");
    expect(t).toMatch(/papel/);
    expect(t).toMatch(/luz baixa/);
    expect(t).toMatch(/celular|tablet/);
    expect(t).toMatch(/domingo a quinta/);
    expect(t).toMatch(/[Ss]exta e sábado.*livre/);
    expect(t).toContain(item("pc-desligado").nome);
    expect(t).toContain(item("luz-apagada").nome);
  });

  it("os níveis: leitura-n2 conta o item; leitura-n3 declarado com o template", () => {
    const at = CATALOGO.atributos.find((a) => a.id === "leitura")!;
    const [n2, n3] = at.niveis.slice(1).map((n) => n.criterios[0]);
    expect(n2).toMatchObject({ id: "leitura-n2", tipo: "calculado", regra: { tipo: "dias-feitos", item: "leitura" } });
    expect(n3).toMatchObject({ id: "leitura-n3", tipo: "declarado" });
    expect(n3.descricao).toBe(`${SONO_RAMPA.leituraMin} min antes de dormir virou rotina`);
  });

  it("a área Hábitos tem a leitura", () => {
    expect(CATALOGO.areas.find((a) => a.id === "habitos")!.atributos).toContain("leitura");
  });

  it("nenhum rótulo visível da área expõe", () => {
    for (const r of F.itens.flatMap((i) => [i.nome, i.resumo])) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
