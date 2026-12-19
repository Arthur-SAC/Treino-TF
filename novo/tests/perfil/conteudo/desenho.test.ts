import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { METAS_NIVEL } from "@/perfil/objetivo/metas";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 16: o desenho. Uma lição dos cursos do Brush Rush por semana, no sábado (dia sem trabalho, antes da tarde
// da mesa ou do fim de semana B), ligada à identidade visual do Conteúdo. O item é cobrado porque o desenho-n2 conta
// ele (opcional não conta hábito); o peso sai do texto: uma semana sem energia, 15 min de rabisco também marca.

const F = FATIAS.desenho;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "desenho"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};

describe("desenho (E6, Task 16)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("item desenho: sábado, meio do dia, na fatia do desenho e em todas as fases", () => {
    expect(ids(F.itens)).toEqual(["desenho"]);
    expect(item("desenho")).toMatchObject({ periodo: "no-trabalho", dias: [6], atributo: "desenho", instrucao: "desenho" });
    expect(item("desenho").variante).toBeUndefined(); // vale no A e no B
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("desenho");
  });

  it("o desenho-n2 conta o item (por isso ele não é opcional), com o limiar de METAS_NIVEL", () => {
    expect(item("desenho").opcional).toBeUndefined();
    const c = CATALOGO.atributos.find((a) => a.id === "desenho")!.niveis[1].criterios[0];
    expect(c).toMatchObject({ id: "desenho-n2", regra: { tipo: "dias-feitos", item: "desenho", ...METAS_NIVEL.desenho } });
  });

  it("uma lição do Brush Rush, ligada à identidade visual do conteúdo, sem cobrança de perfeição", () => {
    const t = texto("desenho");
    expect(t).toMatch(/Brush Rush/);
    expect(t).toMatch(/identidade visual/);
    expect(t).toMatch(/de memória/); // refazer sem o vídeo
    expect(ins("desenho").adaptar.maisFacil).toMatch(/marca/); // semana sem energia ainda conta
    expect(item("desenho").resumo).toMatch(/lição/);
  });

  it("nenhum rótulo visível expõe", () => {
    for (const r of F.itens.flatMap((i) => [i.nome, i.resumo])) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
