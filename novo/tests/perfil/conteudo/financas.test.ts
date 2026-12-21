import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL, RESERVA_EMERGENCIA_MESES } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 19: as finanças. O método, nunca os números dela (G19, repo público): nenhuma renda, parcela, empréstimo
// ou dívida dela no fonte, no texto nem neste teste. A lista dos termos proibidos vem de REVISAO_PROIBIDOS, nunca
// escrita no repo. Franco e sem culpa; comida nunca entra em corte.

const F = FATIAS.financas;
const GUIAS = ["plano-contas", "reserva-emergencia", "morar-junto", "reserva-grande"];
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

  // Antes: N4 = "Reserva pros itens grandes", que também pagava o que passava das verbas. Decisão dela (2026-12-21,
  // respostas 12 e 19): a reserva de emergência vem antes de laser e cirurgias; depois morar junto; depois os itens grandes.
  it("níveis: N3 plano, N4 emergência (meses da meta), N5 morar junto, N6 itens grandes; nenhum título diz dívida", () => {
    expect(atributo().niveis.map((n) => n.criterios.map((c) => c.descricao))).toEqual([
      [], [expect.any(String)], ["Plano das contas"],
      [`Reserva de emergência: ${RESERVA_EMERGENCIA_MESES} meses do custo essencial`],
      ["Plano de morar junto pronto"], ["Reserva pros itens grandes"],
    ]);
    // ids novos onde o sentido mudou: uma declaração antiga do "financas-n4" (itens grandes) não vale pra emergência
    expect(atributo().niveis.slice(3).map((n) => n.criterios[0].id)).toEqual(["financas-n4-emergencia", "financas-n5-morar-junto", "financas-n6-itens-grandes"]);
    expect(atributo().niveis.flatMap((n) => n.criterios.map((c) => c.id))).not.toContain("financas-n4");
    expect(atributo().guias).toEqual(GUIAS);
    expect(ins("plano-contas").titulo).toBe("Plano das contas");
    expect(ins("reserva-emergencia").titulo).toBe("Reserva de emergência");
    expect(ins("morar-junto").titulo).toBe("Plano de morar junto");
    expect(ins("reserva-grande").titulo).toBe("Reserva dos itens grandes");
    const rotulos = [
      ...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? ""),
      ...atributo().niveis.flatMap((n) => n.criterios.map((c) => c.descricao)),
    ];
    for (const r of rotulos) {
      expect(r, r).not.toMatch(/d[íi]vida/i);
      expect(expoe(r), r).toBe(false);
    }
  });

  it("a meta da emergência é 3 meses e mora em metas.ts", () => {
    expect(RESERVA_EMERGENCIA_MESES).toBe(3);
  });

  it("emergência: ensina a calcular o custo essencial (comida, transporte, contas), pede o valor dela fora do app, vem antes do laser", () => {
    const t = texto("reserva-emergencia");
    for (const p of [/custo essencial/, /comida/, /transporte/, /contas/, /fora do app/, /antes do laser/]) expect(t).toMatch(p);
    expect(t).toContain(`${RESERVA_EMERGENCIA_MESES} meses`);
    // repo público: o motivo é "imprevisto", nunca a situação de casa dela
    expect(t).not.toMatch(/mudança|sair de casa|família/i);
  });

  it("nenhuma reserva paga o que passa da verba (antes: 'a Reserva paga o que passa', como o aparador)", () => {
    const t = tudo();
    expect(t).not.toMatch(/pague a diferença com a Reserva|Reserva também paga/);
    expect(texto("reserva-grande")).toMatch(/Reserva não paga verba/);
    expect(texto("reserva-emergencia")).toMatch(/passou da verba/);
    expect(texto("reserva-grande")).toContain(CATALOGO.produtos.find((p) => p.id === "aparador")!.nome.toLowerCase());
  });

  it("morar junto: custo do mês e de entrar, divisão com ela, filtros (pet), quando procurar; depois da emergência", () => {
    const t = texto("morar-junto");
    for (const p of [/aluguel/, /condomínio/, /caução/, /mudança/, /divisão/, /cachorro/, /emergência/, /procurar/]) expect(t).toMatch(p);
    expect(ins("morar-junto").praVoces).toBeTruthy();
  });

  it("o plano paga primeiro o de juros mais alto, com o rotativo e o cheque especial no topo", () => {
    const t = texto("plano-contas");
    expect(t).toMatch(/juros mais alto/);
    expect(t).toMatch(/rotativo/);
    expect(t).toMatch(/cheque especial/);
    expect(t).toMatch(/Superendividamento/);
  });

  it("a Reserva dos itens grandes: laser, consultas, congelamento (se decidir) e cirurgia; depois da emergência", () => {
    const t = texto("reserva-grande");
    for (const p of [/laser/, /congelamento/, /consultas/, /cirurgia/, /emergência/]) expect(t).toMatch(p);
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
