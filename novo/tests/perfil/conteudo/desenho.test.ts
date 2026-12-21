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

  // Decisão 10 da conferência (2026-12-21): trilha de arte e jogos (ilustração, animação, modelagem, game design),
  // começando pelo Brush Rush. Criar jogos faz parte dela. Sem prometer emprego.
  it("trilha de arte e jogos: o atributo vira \"Arte e jogos\", com um nível por etapa na ordem dela", () => {
    const a = CATALOGO.atributos.find((x) => x.id === "desenho")!; // o id fica: é chave das marcações e do nível aceito
    expect(a.nome).toBe("Arte e jogos");
    expect(a.niveis.map((n) => n.criterios.map((c) => c.id))).toEqual([
      [], ["desenho-n2"], ["desenho-n3-ilustracao"], ["desenho-n4-animacao"], ["desenho-n5-modelagem"], ["desenho-n6-jogo"],
    ]);
    const nomes = a.niveis.slice(2).map((n) => n.criterios[0].descricao).join(" | ");
    expect(nomes).toMatch(/Ilustração.*Animação.*Modelagem.*jogo/s);
    for (const n of a.niveis.slice(2)) expect(n.criterios[0].tipo, n.criterios[0].id).toBe("declarado");
    expect(a.guias).toEqual(["trilha-arte-jogos"]);
  });

  it("guia da trilha: a ordem, o que fecha cada etapa, o primeiro passo concreto, o primeiro jogo pequeno, sem prometer emprego", () => {
    const t = texto("trilha-arte-jogos");
    for (const etapa of ["Brush Rush", "ilustração", "animação", "modelagem", "game design"]) expect(t, etapa).toMatch(new RegExp(etapa, "i"));
    expect(ins("trilha-arte-jogos").passos[0]).toMatch(/^Primeiro passo/);
    expect(t).toMatch(/jogo de uma tela/i);
    // revisão do lote 4: nada de game jam de fim de semana; jam curta ou mini-jogo de 1 semana, opcional; sem pressa
    expect(t).not.toMatch(/game jam de fim de semana/i);
    expect(t).toMatch(/jam curta.*mini-jogo de 1 semana, opcional/);
    expect(ins("trilha-arte-jogos").quanto).toMatch(/Cada etapa leva meses, e não há pressa/);
    expect(t).toMatch(/gratuit/); // ferramentas sem custo: a verba não paga software
    expect(t).not.toMatch(/emprego garantido|vai conseguir (um )?emprego|vai viver d/i);
    expect(t).toMatch(/emprego/); // diz, com essas palavras, que a trilha não promete emprego
    // cabe no sábado de sempre: a mesma lição da semana, nada a mais na noite
    expect(ins("trilha-arte-jogos").quanto).toMatch(/sábado/);
    expect(texto("desenho")).toMatch(/etapa/);
  });

  it("nenhum rótulo visível expõe", () => {
    for (const r of F.itens.flatMap((i) => [i.nome, i.resumo])) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
