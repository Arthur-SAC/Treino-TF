import { CATALOGO, validarCatalogo, validarPerfil } from "@/catalogo";
import { PERFIL } from "@perfil";
import { ehRosa } from "./cores";

// O conteúdo provisório da Lista dela (novo/src/perfil/conteudo/lista.ts). Provisório até a E6.

const fundacao = () => CATALOGO.cardapios.find((c) => c.fase === "fundacao")!;
const receita = (id: string) => CATALOGO.receitas.find((r) => r.id === id)!;
const produto = (id: string) => CATALOGO.produtos.find((p) => p.id === id)!;

describe("lista dela", () => {
  it("o catálogo com a Lista e o perfil passam no validador", () => {
    expect(validarCatalogo(CATALOGO)).toEqual([]);
    expect(validarPerfil(PERFIL)).toEqual([]);
  });

  it("o atributo de comida é o dela", () => expect(PERFIL.atributoComida).toBe("comida"));

  it("toda área tem nome, ao menos uma seção, e a de comida tem cardápio", () => {
    expect(CATALOGO.areas.length).toBeGreaterThan(0);
    for (const a of CATALOGO.areas) {
      expect(a.nome.trim(), a.id).not.toBe("");
      expect(a.secoes.length, a.id).toBeGreaterThan(0);
    }
    const comida = CATALOGO.areas.find((a) => a.atributos.includes(PERFIL.atributoComida))!;
    expect(comida.secoes).toContain("cardapio");
    expect(comida.secoes).toContain("receitas");
  });

  it("a Fundação tem cardápio e nenhum jantar na sexta", () => {
    const card = fundacao();
    expect(card.refeicoes.filter((r) => r.momento === "jantar").some((r) => r.dias.includes(5))).toBe(false);
  });

  it("nenhum dia tem dois jantares, em nenhuma variante do fim de semana (F19a)", () => {
    const jantares = fundacao().refeicoes.filter((r) => r.momento === "jantar");
    for (const variante of ["A", "B"] as const) {
      for (let dia = 0; dia <= 6; dia++) {
        const doDia = jantares.filter((r) => r.dias.includes(dia) && (!r.fimDeSemana || r.fimDeSemana === variante));
        expect(doDia.length, `dia ${dia}, ${variante}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it("sábado A é a marmita do RPG e sábado B é a pizza; domingo a quinta têm jantar", () => {
    const sabado = (v: "A" | "B") =>
      fundacao().refeicoes.find((r) => r.momento === "jantar" && r.dias.includes(6) && r.fimDeSemana === v)!;
    expect(sabado("A").receita).toBe("marmita-frango");
    expect(sabado("B").rodizio).toEqual(["pizza-frigideira"]);
    const jantar = fundacao().refeicoes.find((r) => r.id === "jantar")!;
    expect(jantar.dias).toEqual([0, 1, 2, 3, 4]);
  });

  it("café e almoço todo dia; lanche de segunda a sexta, como o item da rotina (F19b, correção 1)", () => {
    const dias = (momento: string) => [...new Set(fundacao().refeicoes.filter((r) => r.momento === momento).flatMap((r) => r.dias))].sort();
    expect(dias("cafe")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(dias("almoco")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(dias("lanche")).toEqual([1, 2, 3, 4, 5]);
    expect(dias("lanche")).toEqual(CATALOGO.itens.find((i) => i.id === "lanche")!.dias);
  });

  // Piso por dia: a lista fechada que ela segue não pode comprar menos comida que o objetivo (2.000–2.400 kcal, proteína
  // ≥ 150 g). A sexta é isenta só do piso de kcal: a noite é livre, ela come fora e essa refeição não entra na lista.
  // Fechar 2.000 sem jantar pediria duas marmitas no almoço, e com a refeição de fora o dia passaria do teto. A
  // proteína da sexta fecha com o lanche em dobro, e o teto de kcal vale nela também.
  it("todo dia, em A e em B, fica entre 2.000 e 2.400 kcal com proteína ≥ 150 g (sexta isenta do piso de kcal)", () => {
    for (const variante of ["A", "B"] as const) {
      for (let dia = 0; dia <= 6; dia++) {
        const doDia = fundacao().refeicoes.filter((r) => r.dias.includes(dia) && (!r.fimDeSemana || r.fimDeSemana === variante));
        let kcal = 0;
        let prot = 0;
        for (const r of doDia) {
          for (const id of r.receita ? [r.receita] : r.rodizio!) {
            kcal += r.porcoes * receita(id).kcalPorcao;
            prot += r.porcoes * receita(id).proteinaPorcao;
          }
        }
        const quem = `dia ${dia}, ${variante}: ${kcal} kcal, ${prot} g`;
        if (dia !== 5) expect(kcal, quem).toBeGreaterThanOrEqual(2000);
        expect(kcal, quem).toBeLessThanOrEqual(2400);
        expect(prot, quem).toBeGreaterThanOrEqual(150);
      }
    }
  });

  it("sem whey, sem iogurte e sem proteína de soja", () => {
    for (const p of CATALOGO.produtos) expect(p.nome, p.id).not.toMatch(/whey|iogurte|soja|\bPTS\b/i);
  });

  it("azeite que acaba em 8 semanas (F20)", () => expect(produto("azeite").duraDias).toBe(56));

  // kcal e proteína por 100 g cru, tabela TACO (aproximada). As receitas declaram o que sai das gramas cruas.
  const TACO: Record<string, { kcal: number; prot: number }> = {
    frango: { kcal: 119, prot: 21.5 }, // peito sem pele, cru
    arroz: { kcal: 358, prot: 7.2 }, // tipo 1, cru
    feijao: { kcal: 329, prot: 20 }, // carioca, cru
    azeite: { kcal: 884, prot: 0 },
    flocao: { kcal: 351, prot: 7.2 }, // farinha de milho flocada
    ovos: { kcal: 143, prot: 13 }, // inteiro, cru
    tomate: { kcal: 15, prot: 1.1 },
    mussarela: { kcal: 330, prot: 22.6 },
  };

  it("kcal e proteína de cada receita saem das gramas cruas (±3%)", () => {
    for (const r of CATALOGO.receitas) {
      let kcal = 0;
      let prot = 0;
      for (const i of r.ingredientes) {
        const t = TACO[i.produto];
        expect(t, `${r.id}: ${i.produto} sem valor na tabela do teste`).toBeDefined();
        kcal += (t.kcal * i.gramas) / 100;
        prot += (t.prot * i.gramas) / 100;
      }
      expect(Math.abs(r.kcalPorcao - kcal / r.porcoes) / (kcal / r.porcoes), `${r.id} kcal`).toBeLessThanOrEqual(0.03);
      expect(Math.abs(r.proteinaPorcao - prot / r.porcoes) / (prot / r.porcoes), `${r.id} proteína`).toBeLessThanOrEqual(0.03);
    }
  });

  it("toda cor de pino é #RRGGBB e nenhuma é rosa (F34)", () => {
    for (const m of CATALOGO.murais) {
      for (const p of m.pinos) {
        for (const c of p.cores ?? []) {
          expect(c, p.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
          expect(ehRosa(c), `${p.id} ${c}`).toBe(false);
        }
      }
    }
  });

  it("o mural de cores tem as 7 cores que funcionam em qualquer resultado", () => {
    const cores = CATALOGO.murais.find((m) => m.id === "mural-cores")!;
    expect(cores.pinos).toHaveLength(7);
    for (const p of cores.pinos) {
      expect(p.cores, p.id).toHaveLength(1);
      expect(p.nota?.trim(), p.id).toBeTruthy();
    }
  });
});
