import { CATALOGO, validarCatalogo, validarPerfil } from "@/catalogo";
import { PERFIL } from "@perfil";
import { ehRosa } from "./cores";
import { KCAL_DIA, PROTEINA_G } from "@/perfil/objetivo/metas";

// A Lista dela: áreas, murais e o cardápio de verdade (novo/src/perfil/conteudo/comida.ts, E6 Task 6).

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

  it("café e almoço todo dia; jantar todo dia menos a sexta; os dois lanches de segunda a sexta, como os itens", () => {
    const dias = (pred: (r: { id: string; momento: string }) => boolean) =>
      [...new Set(fundacao().refeicoes.filter(pred).flatMap((r) => r.dias))].sort();
    expect(dias((r) => r.momento === "cafe")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(dias((r) => r.momento === "almoco")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(dias((r) => r.momento === "jantar")).toEqual([0, 1, 2, 3, 4, 6]);
    expect(dias((r) => r.id === "lanche-pre")).toEqual(CATALOGO.itens.find((i) => i.id === "lanche-pre")!.dias);
    expect(dias((r) => r.id === "lanche" || r.id === "lanche-sexta")).toEqual(CATALOGO.itens.find((i) => i.id === "lanche")!.dias);
  });

  // Piso por dia (G15): a lista fechada que ela segue não pode comprar menos comida que o objetivo: entre 2.000 kcal e o
  // teto da Fundação (KCAL_DIA[1], 2.200, decisão dela), proteína dentro de PROTEINA_G. A sexta é isenta só do piso de
  // kcal: a noite é livre, ela come fora e essa refeição não entra na lista; o teto de kcal e a proteína valem nela.
  // Aqui conta o pior caso do rodízio (cada opção somada com o resto do dia); o teste da área conta a semana real.
  it("todo dia, em A e em B, fica entre 2.000 e KCAL_DIA[1] kcal com proteína dentro de PROTEINA_G (sexta isenta do piso de kcal)", () => {
    for (const variante of ["A", "B"] as const) {
      for (let dia = 0; dia <= 6; dia++) {
        const doDia = fundacao().refeicoes.filter((r) => r.dias.includes(dia) && (!r.fimDeSemana || r.fimDeSemana === variante));
        const fixas = doDia.filter((r) => r.receita);
        let kcal = 0;
        let prot = 0;
        for (const r of fixas) {
          kcal += r.porcoes * receita(r.receita!).kcalPorcao;
          prot += r.porcoes * receita(r.receita!).proteinaPorcao;
        }
        const rodizios = doDia.filter((r) => r.rodizio);
        const opcoes = rodizios.length === 0 ? [[]] : rodizios[0].rodizio!.map((_, k) => rodizios.map((r) => ({ r, id: r.rodizio![k] })));
        for (const escolha of opcoes) {
          let k = kcal;
          let p = prot;
          for (const { r, id } of escolha) {
            k += r.porcoes * receita(id).kcalPorcao;
            p += r.porcoes * receita(id).proteinaPorcao;
          }
          const quem = `dia ${dia}, ${variante}: ${k} kcal, ${p} g`;
          if (dia !== 5) expect(k, quem).toBeGreaterThanOrEqual(KCAL_DIA[0]);
          expect(k, quem).toBeLessThanOrEqual(KCAL_DIA[1]);
          expect(p, quem).toBeGreaterThanOrEqual(PROTEINA_G[0]);
          // Teto: passar dele é proteína comprada à toa, sem ganho que se veja (OBJETIVO §9).
          expect(p, quem).toBeLessThanOrEqual(PROTEINA_G[1]);
        }
      }
    }
  });

  it("nada de óleo de soja nem PTS (G16)", () => {
    for (const p of CATALOGO.produtos) expect(p.nome, p.id).not.toMatch(/óleo de soja|\bPTS\b/i);
  });

  it("azeite volta pra lista antes de acabar (o uso de uma semana inteira, com o domingo A)", () => {
    const semana = fundacao().refeicoes
      .filter((r) => r.receita && r.fimDeSemana !== "B")
      .reduce((t, r) => t + r.dias.length * r.porcoes * (receita(r.receita!).ingredientes.find((i) => i.produto === "azeite")?.gramas ?? 0), 0);
    expect(semana).toBeGreaterThan(0);
    expect(produto("azeite").duraDias! / 7).toBeLessThan(produto("azeite").embalagemG! / semana);
  });

  it("o adapaleno (gel da noite) só entra na compra com o N2 de Pele (Task 7: produto com nivelMin)", () => {
    expect(produto("adapaleno")).toMatchObject({ atributo: "pele", nivelMin: 2 });
  });

  // kcal e proteína por 100 g cru: tabela TACO (4ª ed.); o que ela não tem, do rótulo ou do IBGE (marcado).
  const TACO: Record<string, { kcal: number; prot: number }> = {
    frango: { kcal: 119, prot: 21.5 }, // peito sem pele, cru
    acem: { kcal: 137, prot: 19.4 }, // carne bovina, acém, moído, cru
    sardinha: { kcal: 285, prot: 15.9 }, // sardinha, conserva em óleo
    ovos: { kcal: 143, prot: 13 }, // inteiro, cru
    arroz: { kcal: 358, prot: 7.2 }, // tipo 1, cru
    feijao: { kcal: 329, prot: 20 }, // carioca, cru
    flocao: { kcal: 351, prot: 7.2 }, // farinha de milho
    cenoura: { kcal: 34, prot: 1.3 }, // crua
    tomate: { kcal: 15, prot: 1.1 }, // com semente, cru
    banana: { kcal: 98, prot: 1.3 }, // prata, crua
    laranja: { kcal: 37, prot: 1.0 }, // pera, crua
    azeite: { kcal: 884, prot: 0 }, // oliva, extra virgem
    whey: { kcal: 400, prot: 70 }, // rótulo: concentrado, ~70% de proteína (não está na TACO)
    "aveia-flocos": { kcal: 394, prot: 13.9 }, // aveia, flocos, crua
    "tortilha-trigo": { kcal: 300, prot: 8 }, // rótulo (não está na TACO)
    mussarela: { kcal: 330, prot: 22.6 }, // queijo mussarela
    amendoim: { kcal: 544, prot: 27.2 }, // grão, cru
    "pao-frances": { kcal: 300, prot: 8 }, // pão, trigo, francês
    mandioca: { kcal: 151, prot: 1.1 }, // crua
    macarrao: { kcal: 371, prot: 10 }, // trigo, cru
    "creme-leite": { kcal: 221, prot: 1.5 },
    "farinha-rosca": { kcal: 371, prot: 11.4 },
    "leite-condensado": { kcal: 313, prot: 7.7 },
    leite: { kcal: 60, prot: 3.2 }, // IBGE: leite de vaca integral (a TACO não traz o líquido)
    acucar: { kcal: 387, prot: 0.3 }, // refinado
    chocolate: { kcal: 475, prot: 4.9 }, // meio amargo
    maca: { kcal: 56, prot: 0.3 }, // fuji, com casca, crua
    mel: { kcal: 309, prot: 0 },
    creatina: { kcal: 0, prot: 0 }, // rótulo: monoidratada pura, sem kcal nem proteína contada
    "vitamina-d": { kcal: 0, prot: 0 }, // cápsula (contada em doses): sem kcal nem proteína contada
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
      // Revisão do lote 4 (2026-12-21): antes a tolerância era ±3%; agora o número digitado é o recálculo arredondado
      // (±1 kcal, ±0,5 g). Com ±3%, um dia de 150 g digitados podia ser 146 g de verdade.
      expect(Math.abs(r.kcalPorcao - kcal / r.porcoes), `${r.id} kcal`).toBeLessThanOrEqual(1);
      expect(Math.abs(r.proteinaPorcao - prot / r.porcoes), `${r.id} proteína`).toBeLessThanOrEqual(0.5);
    }
  });

  // O piso de proteína pelos ingredientes, não pelos números digitados: cada dia da Fundação (A e B, pior caso do
  // rodízio) recalculado pela tabela. Dia útil com folga de 3 g sobre o piso (revisão do lote 4: ter, qui e sex estavam
  // em 150 g exatos digitados, e a sexta dava 149,7 g recalculada).
  it("cada dia da Fundação, recalculado pelos ingredientes: proteína no piso (dia útil com 3 g de folga) e kcal no teto", () => {
    const real = (id: string) => {
      const r = receita(id);
      let kcal = 0;
      let prot = 0;
      for (const i of r.ingredientes) {
        kcal += (TACO[i.produto].kcal * i.gramas) / 100;
        prot += (TACO[i.produto].prot * i.gramas) / 100;
      }
      return { kcal: kcal / r.porcoes, prot: prot / r.porcoes };
    };
    const fora: string[] = [];
    for (const variante of ["A", "B"] as const) {
      for (let dia = 0; dia <= 6; dia++) {
        const doDia = fundacao().refeicoes.filter((r) => r.dias.includes(dia) && (!r.fimDeSemana || r.fimDeSemana === variante));
        const rodizios = doDia.filter((r) => r.rodizio);
        const opcoes = rodizios.length === 0 ? [[]] : rodizios[0].rodizio!.map((_, k) => rodizios.map((r) => r.rodizio![k]));
        for (const escolha of opcoes) {
          const ids = [...doDia.filter((r) => r.receita).map((r) => r.receita!), ...escolha];
          const k = ids.reduce((t, id) => t + real(id).kcal, 0);
          const p = ids.reduce((t, id) => t + real(id).prot, 0);
          const piso = PROTEINA_G[0] + (dia >= 1 && dia <= 5 ? 3 : 0);
          if (p < piso || p > PROTEINA_G[1] || k > KCAL_DIA[1] || (dia !== 5 && k < KCAL_DIA[0])) {
            fora.push(`dia ${dia} ${variante}: ${k.toFixed(0)} kcal, ${p.toFixed(1)} g (piso ${piso})`);
          }
        }
      }
    }
    expect(fora).toEqual([]);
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

  it("o mural de cores tem as 9 cores que funcionam em qualquer resultado (Task 10: + chocolate e verde-garrafa)", () => {
    const cores = CATALOGO.murais.find((m) => m.id === "mural-cores")!;
    expect(cores.pinos).toHaveLength(9);
    for (const p of cores.pinos) {
      expect(p.cores, p.id).toHaveLength(1);
      expect(p.nota?.trim(), p.id).toBeTruthy();
    }
  });
});
