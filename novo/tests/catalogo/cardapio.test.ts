import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { gramasNaPanela, refeicaoDoDia, totaisDoDia } from "@/catalogo/cardapio";
import type { Catalogo, Receita } from "@/catalogo/tipos";
import { semanaISO, somarDias } from "@/rotina/data";
import { ANCORA_PADRAO, varianteFimDeSemana } from "@/rotina/fim-de-semana";

// Datas de leitura: 2026-12-14 é segunda; 18 é sexta; 19 e 20 são o sábado e o domingo da semana A do padrão.
const SEGUNDA = "2026-12-14";
const SEXTA = "2026-12-18";
const SABADO = "2026-12-19";
const DOMINGO = "2026-12-20";
const FASE = "etapa-quatro"; // a fase do exemplo com cardápio completo

const receita = (id: string): Receita => ({
  id, nome: `Prato ${id}`, porcoes: 1, ingredientes: [{ produto: "aveia", gramas: 50 }], passos: ["Faça."], kcalPorcao: 400, proteinaPorcao: 30,
});

/**
 * O exemplo com um fim de semana montado como o da E5: jantar A num prato fixo por dia; jantar B em rodízio de 8
 * pratos, o sábado com 1, 3, 5, 7 e o domingo com 2, 4, 6, 8.
 */
function comRodizio(): Catalogo {
  const c = structuredClone(PERFIL.catalogo);
  const pratos = Array.from({ length: 8 }, (_, i) => receita(`b${i + 1}`));
  c.receitas.push(receita("a-sab"), receita("a-dom"), ...pratos);
  const k = c.cardapios.find((x) => x.fase === FASE)!;
  k.refeicoes = k.refeicoes.filter((r) => r.momento !== "jantar");
  k.refeicoes.push(
    { id: "jantar-util", momento: "jantar", dias: [1, 2, 3, 4], porcoes: 1, receita: "sopa-lentilha" },
    { id: "jantar-a-sab", momento: "jantar", dias: [6], porcoes: 1, receita: "a-sab", fimDeSemana: "A" },
    { id: "jantar-a-dom", momento: "jantar", dias: [0], porcoes: 1, receita: "a-dom", fimDeSemana: "A" },
    { id: "jantar-b-sab", momento: "jantar", dias: [6], porcoes: 1, rodizio: ["b1", "b3", "b5", "b7"], fimDeSemana: "B" },
    { id: "jantar-b-dom", momento: "jantar", dias: [0], porcoes: 1, rodizio: ["b2", "b4", "b6", "b8"], fimDeSemana: "B" },
  );
  return c;
}

const ids = (r: ReturnType<typeof refeicaoDoDia>) => r.receitas.map((x) => x.receita.id);

describe("refeicaoDoDia", () => {
  it("filtra a semana pelo dia e pelo momento, com as porções dela", () => {
    const c = PERFIL.catalogo;
    expect(refeicaoDoDia(c, FASE, SEGUNDA, "cafe", ANCORA_PADRAO)).toEqual({
      receitas: [{ receita: c.receitas.find((r) => r.id === "panqueca-aveia"), porcoes: 1 }],
      livre: false,
    });
    expect(ids(refeicaoDoDia(c, FASE, SEGUNDA, "almoco", ANCORA_PADRAO))).toEqual(["sopa-lentilha"]);
    // Momento sem refeição no dia: nada, e não é noite livre.
    expect(refeicaoDoDia(c, FASE, SEGUNDA, "lanche", ANCORA_PADRAO)).toEqual({ receitas: [], livre: false });
    // Fase sem cardápio: nada.
    expect(refeicaoDoDia(c, "etapa-dois", SEGUNDA, "almoco", ANCORA_PADRAO).receitas).toEqual([]);
  });

  it("sábado e domingo do mesmo fim de semana usam a mesma variante", () => {
    const c = comRodizio();
    expect(varianteFimDeSemana(semanaISO(SABADO), ANCORA_PADRAO)).toBe("A");
    expect(ids(refeicaoDoDia(c, FASE, SABADO, "jantar", ANCORA_PADRAO))).toEqual(["a-sab"]);
    expect(ids(refeicaoDoDia(c, FASE, DOMINGO, "jantar", ANCORA_PADRAO))).toEqual(["a-dom"]);
    // Trocado pra B nesta semana: os dois dias viram B juntos (a semana ISO vai de segunda a domingo).
    const trocado = { ...ANCORA_PADRAO, trocas: { [semanaISO(SABADO)]: "B" as const } };
    expect(ids(refeicaoDoDia(c, FASE, SABADO, "jantar", trocado))).toEqual(["b1"]);
    expect(ids(refeicaoDoDia(c, FASE, DOMINGO, "jantar", trocado))).toEqual(["b2"]);
  });

  it("sexta: jantar livre", () => {
    const c = PERFIL.catalogo;
    expect(refeicaoDoDia(c, FASE, SEXTA, "jantar", ANCORA_PADRAO)).toEqual({ receitas: [], livre: true });
    // Só o jantar da sexta: o almoço da sexta continua com prato, e o jantar de outro dia não é livre.
    expect(refeicaoDoDia(c, FASE, SEXTA, "almoco", ANCORA_PADRAO).livre).toBe(false);
    expect(ids(refeicaoDoDia(c, FASE, SEXTA, "almoco", ANCORA_PADRAO))).toEqual(["sopa-lentilha"]);
    expect(refeicaoDoDia(c, FASE, SEGUNDA, "jantar", ANCORA_PADRAO).livre).toBe(false);
  });

  it("rodízio passa pelos 8 pratos em 4 fins de semana B, sem repetir", () => {
    const c = comRodizio();
    const sabadosB: string[] = [];
    for (let s = SABADO; sabadosB.length < 4; s = somarDias(s, 7)) {
      if (varianteFimDeSemana(semanaISO(s), ANCORA_PADRAO) === "B") sabadosB.push(s);
    }
    const pratos = sabadosB.flatMap((sab) => [
      ...ids(refeicaoDoDia(c, FASE, sab, "jantar", ANCORA_PADRAO)),
      ...ids(refeicaoDoDia(c, FASE, somarDias(sab, 1), "jantar", ANCORA_PADRAO)),
    ]);
    expect(pratos).toHaveLength(8);
    expect(new Set(pratos).size).toBe(8);
    expect([...pratos].sort()).toEqual(["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"]);
  });
});

describe("totaisDoDia", () => {
  it("soma kcal e proteína de todas as refeições do dia pelas porções dela", () => {
    // Exemplo: panqueca 230/8, sopa 330/21; segunda = café + almoço + jantar.
    expect(totaisDoDia(PERFIL.catalogo, FASE, SEGUNDA, ANCORA_PADRAO)).toEqual({ kcal: 230 + 330 + 330, proteina: 8 + 21 + 21, livre: false });
  });

  it("sexta: o jantar é livre e não entra na conta", () => {
    expect(totaisDoDia(PERFIL.catalogo, FASE, SEXTA, ANCORA_PADRAO)).toEqual({ kcal: 230 + 330, proteina: 8 + 21, livre: true });
  });
});

// Task 26: "na panela" tem um sentido só em toda tela de comida: o cru que vai pra panela pra fazer a refeição. A
// receita inteira quando ela come até as porções da receita; mais, quando come mais porções do que a receita rende.
describe("gramasNaPanela", () => {
  it("a receita inteira quando ela come até as porções que a receita rende", () => {
    expect(gramasNaPanela(160, 2, 1)).toBe(160);
    expect(gramasNaPanela(160, 2, 2)).toBe(160);
  });
  it("a panela cresce quando ela come mais porções do que a receita rende (no prato nunca passa da panela)", () => {
    expect(gramasNaPanela(100, 1, 2)).toBe(200);
    expect(gramasNaPanela(160, 2, 3)).toBe(240);
  });
  it("conta as porções da casa: a panela é a mesma que a compra paga (dela + da casa)", () => {
    expect(gramasNaPanela(160, 2, 1, 1)).toBe(160);
    expect(gramasNaPanela(100, 1, 2, 1)).toBe(300);
    expect(gramasNaPanela(160, 2, 2, 2)).toBe(320);
  });
  it("refeicaoDoDia traz as porções da casa só quando a refeição tem (o jantar B a dois do exemplo)", () => {
    const sabadoB = "2026-12-26";
    expect(varianteFimDeSemana(semanaISO(sabadoB), ANCORA_PADRAO)).toBe("B");
    const [jantar] = refeicaoDoDia(PERFIL.catalogo, "etapa-um", sabadoB, "jantar", ANCORA_PADRAO).receitas;
    expect(jantar).toMatchObject({ porcoes: 2, casal: 1 });
    const [almoco] = refeicaoDoDia(PERFIL.catalogo, FASE, SEGUNDA, "almoco", ANCORA_PADRAO).receitas;
    expect(almoco).not.toHaveProperty("casal");
  });
});
