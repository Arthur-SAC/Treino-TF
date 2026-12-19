import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 20: a área de consultas (o telefonema de segunda e os 4 guias do que vem antes de começar). Rótulo visível
// neutro; o porquê fica no texto, que só abre com a tela. Nenhum dado que diga onde ela se trata (G19): sem nome de
// serviço, cidade, DDD nem telefone. A lista dos nomes proibidos vem de REVISAO_PROIBIDOS, nunca escrita no repo.

const F = FATIAS.consultas;
const GUIAS = ["por-que-agora", "seis-meses-antes", "laser-antes", "o-que-confirmar"];
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "consultas"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const atributo = () => CATALOGO.atributos.find((a) => a.id === "consultas")!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const FONTES = [
  join(__dirname, "../../../src/perfil/conteudo/consultas.ts"),
  __filename,
].map((f) => readFileSync(f, "utf8"));

describe("consultas dela (E6, Task 20)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("o atributo se chama Consultas e tem os 4 guias, todos com título", () => {
    expect(atributo().nome).toBe("Consultas");
    expect(atributo().guias).toEqual(GUIAS);
    for (const g of GUIAS) expect(ins(g).titulo?.trim(), g).toBeTruthy();
  });

  it("telefonema na segunda, no trabalho, opcional (fora da conta do dia), da Fundação até o primeiro ano (Adaptação)", () => {
    expect(ids(F.itens)).toEqual(["consultas-passo"]);
    expect(item("consultas-passo")).toMatchObject({
      nome: "Telefonema", resumo: "Próximo passo das consultas", periodo: "no-trabalho", dias: [1], atributo: "consultas", instrucao: "consultas-passo", opcional: true,
    });
    const com = CATALOGO.fases.filter((f) => f.itens.includes("consultas-passo")).map((f) => f.id);
    expect(com).toEqual(["fundacao", "construcao", "preparacao", "adaptacao"]);
  });

  it("nenhum rótulo visível da área expõe (item, resumo, títulos, atributo e níveis)", () => {
    const rotulos = [
      ...F.itens.flatMap((i) => [i.nome, i.resumo]),
      ...Object.values(F.instrucoes).map((i) => i.titulo ?? ""),
      atributo().nome,
      ...atributo().niveis.flatMap((n) => [n.nome, ...n.criterios.map((c) => c.descricao)]),
    ];
    for (const r of rotulos) expect(expoe(r) || /noiva|juntas/i.test(r), r).toBe(false);
  });

  it("o roteiro da ligação: hospital universitário da região, o ambulatório pelo nome do serviço e pra onde encaminham", () => {
    const t = texto("consultas-passo");
    expect(t).toMatch(/hospital universitário da sua região/);
    expect(t).toMatch(/doc do objetivo/);
    expect(t).toMatch(/ambulatório de saúde integral da pessoa trans/);
    expect(t).toMatch(/pra onde vocês encaminham/i);
    expect(t).toMatch(/Secretaria de Saúde/);
  });

  it("nenhum telefone no fonte da área nem no teste (G19)", () => {
    for (const f of FONTES) expect(f).not.toMatch(/\(?\d{2}\)?\s?\d{4,5}-?\d{4}/);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS no fonte, nos rótulos nem no texto da área (G19)", () => {
    for (const t of [...FONTES, ...rotulosDaFatia(F).map((r) => r.texto), ...Object.keys(F.instrucoes).map(texto)]) expect(quantosProibidos(t), "termo proibido presente").toBe(0);
  });

  it("por-que-agora cita a 2.427/2025, o ano de acompanhamento e a data dela sem idade (repo público)", () => {
    const t = texto("por-que-agora");
    expect(t).toContain("2.427/2025");
    expect(t).toMatch(/1 ano de acompanhamento/);
    expect(t).toMatch(/fila/);
    expect(t).toMatch(/pelo menos 1 ano antes da data que você decidiu/);
    expect(t).not.toMatch(/até os \d|\d{2} no máximo|~\d{2}/);
  });

  it("seis-meses-antes: congelamento com a referência de 2021 e o pedido de orçamento, exames e a conversa (praVoces)", () => {
    const t = texto("seis-meses-antes");
    expect(t).toMatch(/2021/);
    expect(t).toMatch(/R\$ 3 mil/);
    expect(t).toMatch(/R\$ 100 por mês/);
    expect(t).toMatch(/orçamento/);
    expect(t).toMatch(/hemograma/);
    expect(ins("seis-meses-antes").praVoces?.trim()).toBeTruthy();
  });

  it("laser-antes aponta pro guia do laser no rosto sem copiar os passos dele", () => {
    expect(texto("laser-antes")).toContain(ins("laser-rosto").titulo!);
    const deles = new Set(ins("laser-rosto").passos);
    for (const p of ins("laser-antes").passos) expect(deles.has(p), p).toBe(false);
  });
});
