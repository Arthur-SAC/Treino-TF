import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 18: criar conteúdo e jogos. Identidade visual (domingo, até 1 h; o N2 é ela pronta), gravar (domingo) e
// postar (sexta, antes da noite livre) aparecem como opcionais: são sonho dela fora do trabalho e
// a cobrança atrapalharia o prazer. O guia do gameplay é o N4. Rosto e voz (decisão dela, 2026-12-21); nada que mostre a casa.

const F = FATIAS.conteudo;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "conteudo"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = () => CATALOGO.atributos.find((a) => a.id === "conteudo")!;
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};

describe("conteúdo e jogos (E6, Task 18)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("identidade visual e gravar no domingo, postar na sexta à tarde, os três opcionais; todas as fases", () => {
    expect(ids(F.itens)).toEqual(["identidade-visual", "gravar", "postar"]);
    expect(item("identidade-visual")).toMatchObject({ periodo: "no-trabalho", dias: [0], atributo: "conteudo" });
    expect(item("identidade-visual").opcional).toBe(true);
    expect(item("gravar")).toMatchObject({ periodo: "no-trabalho", dias: [0], atributo: "conteudo", opcional: true });
    expect(item("postar")).toMatchObject({ periodo: "depois-trabalho", dias: [5], atributo: "conteudo", opcional: true });
    for (const f of CATALOGO.fases) for (const id of ids(F.itens)) expect(f.itens, `${f.id} ${id}`).toContain(id);
  });

  it("até 1 h na identidade visual, ligada ao desenho; rosto e voz dela, a casa fora", () => {
    const t = texto("identidade-visual");
    expect(ins("identidade-visual").quanto).toMatch(/1 h/);
    expect(t).toMatch(/desenho/);
    expect(t).toMatch(/rosto e a sua voz/);
    expect(t).toMatch(/fundo neutro/);
    // antes o app sugeria avatar pra esconder o rosto; ela decidiu mostrar
    for (const id of Object.keys(F.instrucoes)) {
      expect(texto(id), id).not.toMatch(/avatar/);
      expect(texto(id), id).not.toMatch(/sem mostrar o rosto/);
    }
    expect(texto("gravar")).toMatch(/rosto e voz/);
  });

  it("postar antes da noite livre e números uma vez por semana", () => {
    expect(texto("postar")).toMatch(/noite livre/);
    expect(texto("postar")).toMatch(/uma vez por semana/);
    expect(texto("postar")).toMatch(/localização/);
  });

  it("o guia do gameplay tem título e é do atributo", () => {
    expect(atributo().guias).toEqual(["gameplay"]);
    expect(ins("gameplay").titulo?.trim()).toBeTruthy();
    expect(texto("gameplay")).toMatch(/OBS/);
  });

  it("nenhum rótulo visível expõe", () => {
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });

  // Rodada final (2026-12-21): nome de canal neutro e o canal não fala da vida pessoal dela até ela decidir.
  it("identidade visual: nome neutro e nada da vida pessoal no canal, sem palavra que exponha", () => {
    const erro = ins("identidade-visual").errosComuns.find((e) => /nome neutro/.test(e));
    expect(erro).toMatch(/até você decidir/);
    expect(expoe(texto("identidade-visual"))).toBe(false);
  });
});
