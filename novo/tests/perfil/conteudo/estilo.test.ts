import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL, VERBA_CUIDADO_MES } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";

// E6, Task 10: cores e estilo (os 3 testes de cor, a paleta, os degraus, o tamanho pela medida do quadril, a peça da
// semana e as peças que só entram com a paleta confirmada). Rosa nunca; nenhum rótulo expõe.

const F = FATIAS.estilo;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos)];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};
const TESTES = ["teste-branco-creme", "teste-tijolo-vinho", "teste-aluminio-cobre"];
const EVITAR = /\brosa\b|lavanda|pastel/i;

describe("cores e estilo dela (E6, Task 10)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("os 3 testes existem como guias de estilo: luz da janela, sem maquiagem, o tom que acende a pele, nunca luz amarela", () => {
    const atr = CATALOGO.atributos.find((a) => a.id === "estilo")!;
    expect(atr.guias).toEqual([...TESTES, "paleta", "estilo-degraus", "estilo-medidas"]);
    for (const g of atr.guias!) expect(ins(g).titulo?.trim(), g).toBeTruthy();
    for (const t of TESTES) {
      expect(texto(t), t).toMatch(/janela/);
      expect(texto(t), t).toMatch(/sem maquiagem/);
      expect(ins(t).comoSaberSeEstaCerto, t).toMatch(/acende/);
      expect(ins(t).errosComuns.some((e) => /luz amarela/.test(e)), t).toBe(true);
    }
  });

  it("paleta: rosa, lavanda e pastel só no 'evitar' (errosComuns), nunca nos passos nem em outro campo", () => {
    const p = ins("paleta");
    for (const passo of p.passos) expect(passo, passo).not.toMatch(EVITAR);
    const fora = [p.titulo ?? "", p.praQueServe, p.quanto, p.praRenderMais, p.comoSaberSeEstaCerto, p.adaptar.maisFacil, p.adaptar.maisDificil];
    for (const t of fora) expect(t, t).not.toMatch(EVITAR);
    const evitar = p.errosComuns.join(" ");
    expect(evitar).toMatch(/\brosa\b/i);
    expect(evitar).toMatch(/lavanda/i);
    expect(evitar).toMatch(/pastel/i);
    // as 9 de qualquer resultado e as do resultado quente
    for (const cor of ["preto-café", "chocolate", "vinho", "vermelho verdadeiro", "verde-floresta", "verde-garrafa", "azul-petróleo", "marinho", "berinjela"]) {
      expect(p.passos.join(" "), cor).toMatch(new RegExp(cor, "i"));
    }
    for (const cor of ["tijolo", "ferrugem", "terracota", "mostarda escura", "oliva", "creme"]) expect(p.passos.join(" "), cor).toMatch(new RegExp(cor, "i"));
  });

  it("nenhum outro texto da área recomenda rosa (só como o que evitar, em errosComuns)", () => {
    for (const [id, i] of Object.entries(F.instrucoes)) {
      const semEvitar = [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
      expect(semEvitar, id).not.toMatch(/\brosa\b/i);
    }
  });

  it("degraus: a verba vem da constante, vermelho sim, cozy, artista e geek, tecido que respira no calor", () => {
    const t = texto("estilo-degraus");
    expect(t).toContain(`R$ ${VERBA_CUIDADO_MES}`);
    expect(t).toMatch(/vermelho/i);
    expect(t).toMatch(/cozy/i);
    expect(t).toMatch(/artista/i);
    expect(t).toMatch(/geek/i);
    expect(t).toMatch(/respira/);
    expect(texto("estilo-medidas")).toMatch(/medida do quadril/);
    expect(texto("estilo-medidas")).toMatch(/XG/);
  });

  it("peça da semana: sábado depois do trabalho, em toda fase", () => {
    expect(item("estilo-semana")).toMatchObject({
      nome: "Peça da semana", resumo: "Olhar a lista e escolher 1 peça", periodo: "depois-trabalho", dias: [6], atributo: "estilo",
    });
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("estilo-semana");
  });

  it("produtos neutros: nenhum expõe, nenhum tem marca; a roupa de casa leva o nome real só na instrução; todos esperam a paleta", () => {
    expect(F.produtos.length).toBeGreaterThan(0);
    for (const p of F.produtos) {
      expect(expoe(p.nome), p.nome).toBe(false);
      expect(p.atributo, p.id).toBe("estilo");
      expect(p.nivelMin, p.id).toBe(2);
      expect(p.precoRef, p.id).toBeLessThan(VERBA_CUIDADO_MES / 2);
      expect(p.instrucao, p.id).toBeDefined();
      expect(expoe(ins(p.instrucao!).titulo ?? ""), p.id).toBe(false);
    }
    const casa = F.produtos.find((p) => p.nome === "Roupa de casa")!;
    expect(casa).toBeDefined();
    expect(texto(casa.instrucao!)).toMatch(/calcinha/i);
    expect(texto(casa.instrucao!)).toMatch(/medida do quadril/);
    expect(F.produtos.some((p) => p.nome === "Peça de roupa")).toBe(true);
    // roupa em clima quente: tecido que respira em toda peça
    for (const p of F.produtos) expect(texto(p.instrucao!), p.id).toMatch(/algodão|linho|viscose/);
  });

  it("a área Estilo mostra os guias e tem produto na seção Produtos; o mural tem as 9 cores de qualquer resultado", () => {
    const area = CATALOGO.areas.find((a) => a.id === "estilo")!;
    expect(area.secoes).toEqual(expect.arrayContaining(["guias", "produtos", "mural"]));
    expect(CATALOGO.produtos.some((p) => area.atributos.includes(p.atributo))).toBe(true);
    const cores = CATALOGO.murais.find((m) => m.id === "mural-cores")!;
    expect(cores.pinos.map((p) => p.titulo)).toEqual(expect.arrayContaining(["Chocolate", "Verde-garrafa"]));
  });
});
