import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 17: o RPG. A preparação no tempo parado do expediente (seg–qui, opcional: tempo parado nem sempre existe)
// e a mesa do fim de semana A (opcional: mesa cancelada não é falha dela), com dois guias: as mesas (o que comer
// aponta pros itens da comida, que já existem, sem duplicar) e o sistema próprio a duas (N2; o nome da noiva nunca
// entra). Sem mexer no A/B: a âncora SEMANA_A_PADRAO fica onde está.

const F = FATIAS.rpg;
const GUIAS = ["rpg-mesas", "rpg-sistemas"];
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "rpg"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id)!;
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const fundacao = () => CATALOGO.fases.find((f) => f.id === "fundacao")!;

describe("RPG (E6, Task 17)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("preparo de seg a qui no trabalho, opcional; mesa no sábado A, opcional, abrindo o guia das mesas", () => {
    expect(ids(F.itens)).toEqual(["rpg-preparo", "mesa-rpg"]);
    expect(item("rpg-preparo")).toMatchObject({ periodo: "no-trabalho", dias: [1, 2, 3, 4], atributo: "rpg", instrucao: "rpg-preparo", opcional: true });
    expect(item("mesa-rpg")).toMatchObject({ periodo: "depois-trabalho", dias: [6], variante: "A", atributo: "rpg", instrucao: "rpg-mesas", opcional: true });
    for (const f of CATALOGO.fases) for (const id of ids(F.itens)) expect(f.itens, `${f.id} ${id}`).toContain(id);
  });

  it("o atributo tem os dois guias, com título", () => {
    expect(atributo("rpg").guias).toEqual(GUIAS);
    for (const g of GUIAS) expect(ins(g).titulo?.trim(), g).toBeTruthy();
  });

  it("o guia das mesas aponta pros itens de comida do sábado A pelo nome, sem repetir grama nem criar lanche novo", () => {
    const t = texto("rpg-mesas");
    for (const id of ["lanche-mesa", "jantar-fds"]) expect(t, id).toContain(item(id).nome);
    expect(t).not.toMatch(/\d+\s*g\b/);
    expect(F.itens.some((i) => i.atributo !== "rpg")).toBe(false);
    expect(t).toMatch(/prédio/);
    expect(t).toMatch(/amig/);
  });

  it("o sistema próprio é a duas, com a noiva, sem nome; termina em jogo (rpg-n2)", () => {
    const t = texto("rpg-sistemas");
    expect(t).toMatch(/noiva/);
    expect(t).toMatch(/test/);
    expect(ins("rpg-sistemas").praVoces?.trim()).toBeTruthy();
    expect(atributo("rpg").niveis[1].criterios[0]).toMatchObject({ id: "rpg-n2", descricao: "Sistema próprio em jogo" });
  });

  it("Hábitos tem sono, leitura e RPG; Planos tem desenho, conteúdo e finanças; Hábitos, Movimento e Planos sem estado vazio", () => {
    const h = CATALOGO.areas.find((a) => a.id === "habitos")!;
    expect(h.atributos).toEqual(["sono", "leitura", "rpg"]);
    const planos = CATALOGO.areas.find((a) => a.id === "planos")!;
    expect(planos).toMatchObject({ nome: "Planos", atributos: ["desenho", "conteudo", "financas"], secoes: ["rotina", "guias"] });
    for (const area of ["habitos", "movimento", "planos"]) {
      const a = CATALOGO.areas.find((x) => x.id === area)!;
      expect(a.atributos.length, area).toBeGreaterThan(0);
      for (const at of a.atributos) {
        const temItem = fundacao().itens.some((id) => item(id)?.atributo === at);
        expect(temItem || (atributo(at).guias?.length ?? 0) > 0, `${area} ${at}`).toBe(true);
      }
      const itensDaArea = fundacao().itens.filter((id) => a.atributos.includes(item(id)?.atributo));
      expect(itensDaArea.length, area).toBeGreaterThan(0);
    }
  });

  it("nenhum rótulo visível expõe", () => {
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) expect(expoe(r) || /noiva|juntas/i.test(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
