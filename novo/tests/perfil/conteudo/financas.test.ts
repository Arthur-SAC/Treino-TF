import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 19: as finanças. O método, nunca os números dela (G19, repo público): nenhuma renda, parcela, empréstimo
// ou dívida dela no fonte, no texto nem neste teste. A lista dos termos proibidos vem de REVISAO_PROIBIDOS, nunca
// escrita no repo. Franco e sem culpa; comida nunca entra em corte.

const F = FATIAS.financas;
const GUIAS = ["plano-contas", "reserva-grande"];
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "financas"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = () => CATALOGO.atributos.find((a) => a.id === "financas")!;
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const FONTES = [join(__dirname, "../../../src/perfil/conteudo/financas.ts"), __filename].map((f) => readFileSync(f, "utf8"));
const tudo = () => Object.keys(F.instrucoes).map(texto).join("\n");

describe("finanças (E6, Task 19)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("gastos: antes de dormir, todo dia, cobrado (financas-n2 conta ele), 2 min, em todas as fases", () => {
    expect(ids(F.itens)).toEqual(["gastos"]);
    expect(item("gastos")).toMatchObject({ periodo: "antes-dormir", dias: [0, 1, 2, 3, 4, 5, 6], atributo: "financas", instrucao: "gastos" });
    expect(item("gastos").opcional).toBeUndefined();
    expect(item("gastos").resumo).toMatch(/2 min/);
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("gastos");
  });

  it("N3 é o Plano das contas e N4 a Reserva; os guias têm título e nenhum título diz dívida", () => {
    expect(atributo().niveis.map((n) => n.criterios.map((c) => c.descricao))).toEqual([[], [expect.any(String)], ["Plano das contas"], ["Reserva pros itens grandes"]]);
    expect(atributo().guias).toEqual(GUIAS);
    expect(ins("plano-contas").titulo).toBe("Plano das contas");
    expect(ins("reserva-grande").titulo).toBe("Reserva");
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) {
      expect(r, r).not.toMatch(/d[íi]vida/i);
      expect(expoe(r), r).toBe(false);
    }
  });

  it("o plano paga primeiro o de juros mais alto, com o rotativo e o cheque especial no topo", () => {
    const t = texto("plano-contas");
    expect(t).toMatch(/juros mais alto/);
    expect(t).toMatch(/rotativo/);
    expect(t).toMatch(/cheque especial/);
    expect(t).toMatch(/Superendividamento/);
  });

  it("a Reserva: laser, consultas e cirurgia; paga o que passa da verba (como o aparador)", () => {
    const t = texto("reserva-grande");
    for (const p of [/laser/, /congelamento/, /consultas/, /cirurgia/, /Passa R\$/]) expect(t).toMatch(p);
    expect(t).toContain(CATALOGO.produtos.find((p) => p.id === "aparador")!.nome.toLowerCase());
  });

  it("comida nunca entra em corte; nada de culpa", () => {
    const t = tudo();
    expect(t).toMatch(/[Cc]omida não entra em corte/);
    expect(t).not.toMatch(/(corte|cortar|reduza|reduzir|diminua|diminuir)\s+(a |na |o |no )?(comida|mercado|cardápio)/i);
    expect(t).not.toMatch(/irresponsável|vergonha|preguiç/i);
  });

  it("sem número de dinheiro escrito à mão no fonte nem neste teste (G19): só a verba, pelo template", () => {
    for (const f of FONTES) expect(f).not.toMatch(/R\$\s?\d/);
    expect(tudo()).not.toMatch(/R\$\s?\d/);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS no fonte, nos rótulos nem no texto da área (G19)", () => {
    for (const t of [...FONTES, ...rotulosDaFatia(F).map((r) => r.texto), tudo()]) expect(quantosProibidos(t), "termo proibido presente").toBe(0);
  });

  // A cidade não é escrita aqui: este fonte entra na varredura de REVISAO_PROIBIDOS acima, que traz os nomes dela.
});
