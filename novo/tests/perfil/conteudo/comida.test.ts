import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { totaisDoDia } from "@/catalogo/cardapio";
import { validarPerfil } from "@/catalogo/validar";
import { diaSemana, somarDias } from "@/rotina/data";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { AGUA_ML_DIA, CREATINA_G, KCAL_DIA, KCAL_DIA_POR_FASE, PROTEINA_G, VITAMINA_D_UI_SEMANA, VOZ_MIN_DIA } from "@/perfil/objetivo/metas";
import { comprasDaSemana } from "@/lista/compras";
import { pesoCru, pesoDePesar } from "@/telas/lista/Receita";
import { custoDaComida } from "./comida-custo";

// E6, Task 6: a área de comida (cardápio de todas as fases, 8 pratos, 4 sobremesas, produtos de mercado, água e os
// dois lanches do dia de treino). O piso por dia da Fundação mora em tests/perfil/lista.test.ts.

const F = FATIAS.comida;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [
  ...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos), ...ids(F.receitas),
];
const cardapio = (fase: string) => CATALOGO.cardapios.find((k) => k.fase === fase)!;
const itemDe = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const SEGUNDA = "2026-12-21"; // 2026-W52; 16 semanas cobrem duas voltas do rodízio (anda a cada 2 semanas, 4 pratos)
const DATAS = Array.from({ length: 16 * 7 }, (_, n) => somarDias(SEGUNDA, n));

describe("comida dela (E6, Task 6)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("toda fase com item de refeição tem cardápio, e toda fase com cardápio tem faixa de kcal em metas", () => {
    for (const f of CATALOGO.fases) {
      const comRefeicao = f.itens.some((id) => itemDe(id)?.alvo?.tipo === "refeicao");
      if (comRefeicao) expect(cardapio(f.id), f.id).toBeDefined();
      if (cardapio(f.id)) expect(KCAL_DIA_POR_FASE[f.id as keyof typeof KCAL_DIA_POR_FASE], f.id).toBeDefined();
    }
    expect(KCAL_DIA_POR_FASE.fundacao).toBe(KCAL_DIA);
  });

  it("16 semanas de cada fase, em A e em B: kcal na faixa da fase (sexta só o teto) e proteína em PROTEINA_G todo dia", () => {
    const fora: string[] = [];
    for (const f of CATALOGO.cardapios) {
      const [min, max] = KCAL_DIA_POR_FASE[f.fase as keyof typeof KCAL_DIA_POR_FASE];
      for (const data of DATAS) {
        const { kcal, proteina } = totaisDoDia(CATALOGO, f.fase, data, ANCORA_PADRAO);
        const sexta = diaSemana(data) === 5;
        if ((!sexta && kcal < min) || kcal > max || proteina < PROTEINA_G[0] || proteina > PROTEINA_G[1]) {
          fora.push(`${f.fase} ${data}: ${kcal} kcal, ${proteina} g`);
        }
      }
    }
    expect(fora).toEqual([]);
  });

  it("sexta: sem jantar, e a proteína fecha nas refeições do dia", () => {
    for (const data of DATAS.filter((d) => diaSemana(d) === 5)) {
      const t = totaisDoDia(CATALOGO, "fundacao", data, ANCORA_PADRAO);
      expect(t.livre).toBe(true);
      expect(t.proteina, data).toBeGreaterThanOrEqual(PROTEINA_G[0]);
    }
    expect(cardapio("fundacao").refeicoes.some((r) => r.momento === "jantar" && r.dias.includes(5))).toBe(false);
  });

  it("rodízio B: 8 pratos distintos nos jantares e 4 sobremesas, todos a dois (porcoesCasal)", () => {
    const b = cardapio("fundacao").refeicoes.filter((r) => r.fimDeSemana === "B");
    const jantares = b.filter((r) => r.momento === "jantar");
    expect(new Set(jantares.flatMap((r) => r.rodizio ?? [])).size).toBe(8);
    expect(jantares.map((r) => r.dias)).toEqual([[6], [0]]);
    const sobremesa = b.filter((r) => r.momento === "sobremesa");
    expect(sobremesa).toHaveLength(1);
    expect(sobremesa[0].rodizio).toHaveLength(4);
    for (const r of [...jantares, ...sobremesa]) {
      expect(r.porcoes, r.id).toBe(1);
      expect(r.porcoesCasal, r.id).toBe(1);
      for (const id of r.rodizio!) expect(CATALOGO.receitas.find((x) => x.id === id)!.porcoes, id).toBe(r.porcoes + r.porcoesCasal!);
    }
  });

  it("nenhum dia tem dois jantares, nem nos itens nem no cardápio, em A e em B (G25)", () => {
    for (const v of ["A", "B"] as const) {
      for (let dia = 0; dia <= 6; dia++) {
        const vale = (x: { dias: number[]; variante?: string; fimDeSemana?: string }) =>
          x.dias.includes(dia) && (x.variante ?? x.fimDeSemana ?? v) === v;
        const itens = CATALOGO.itens.filter((i) => i.alvo?.tipo === "refeicao" && i.alvo.momento === "jantar" && vale(i));
        expect(itens.length, `itens, dia ${dia} ${v}`).toBe(dia === 5 ? 0 : 1);
        for (const k of CATALOGO.cardapios) {
          const refeicoes = k.refeicoes.filter((r) => r.momento === "jantar" && vale(r));
          expect(refeicoes.length, `${k.fase}, dia ${dia} ${v}`).toBe(dia === 5 ? 0 : 1);
        }
      }
    }
  });

  it("fim de semana A tem o lanche da mesa no sábado; B, o rodízio no sábado e no domingo", () => {
    const k = cardapio("fundacao").refeicoes;
    expect(k.find((r) => r.fimDeSemana === "A" && r.momento === "lanche")?.dias).toEqual([6]);
    expect(k.filter((r) => r.fimDeSemana === "B" && r.momento === "jantar").every((r) => r.rodizio)).toBe(true);
    expect(itemDe("lanche-mesa").variante).toBe("A");
    expect(itemDe("cozinhar")).toMatchObject({ variante: "B", dias: [0, 6], alvo: { tipo: "refeicao", momento: "jantar" } });
  });

  // Decisão dela, 2026-12-21: o lanche antes do treino é no carro, cuscuz + banana (vergonha de comer no fim do
  // expediente). Antes: pão com banana, no período do trabalho, com "não no estacionamento".
  it("lanche antes do treino de segunda a sexta (item e refeição), no carro, cuscuz + banana; lanche de proteína depois", () => {
    expect(itemDe("lanche-pre")).toMatchObject({
      dias: [1, 2, 3, 4, 5], periodo: "depois-trabalho", alvo: { tipo: "refeicao", momento: "lanche" },
    });
    expect(itemDe("lanche-pre").resumo).toMatch(/carro/);
    const pre = cardapio("fundacao").refeicoes.find((r) => r.id === "lanche-pre")!;
    expect(pre.dias).toEqual([1, 2, 3, 4, 5]);
    const receita = CATALOGO.receitas.find((x) => x.id === pre.receita)!;
    expect(receita.id).toBe("cuscuz-banana");
    // Sem fogo na hora: o cuscuz pronto do lote e a banana inteira.
    expect(receita.ingredientes.map((i) => i.produto).sort()).toEqual(["banana", "flocao"]);
    const ins = CATALOGO.instrucoes["lanche-pre"];
    const texto = JSON.stringify(ins);
    expect(texto).toMatch(/carro/);
    expect(texto).not.toMatch(/estacionamento|pão/i);
    expect(ins.quanto).toMatch(/carro/);
    for (const dia of [1, 2, 3, 4, 5]) {
      const pos = cardapio("fundacao").refeicoes.filter((r) => r.momento === "lanche" && r.dias.includes(dia) && r.id !== "lanche-pre");
      expect(pos.length, `dia ${dia}`).toBe(1);
      expect(CATALOGO.receitas.find((x) => x.id === pos[0].receita)!.proteinaPorcao, `dia ${dia}`).toBeGreaterThanOrEqual(25);
    }
  });

  // OBJETIVO §9 (2026-12-10): "no final de semana um café mais elaborado", dentro do teto. Antes, o domingo e o sábado A
  // repetiam o cuscuz dos dias úteis e o sábado B só somava frango.
  it("café de fim de semana caprichado: nunca o dos dias úteis, e sábado e domingo diferentes, em toda fase, em A e em B", () => {
    for (const k of CATALOGO.cardapios) {
      const cafeDe = (dia: number, v: "A" | "B") =>
        k.refeicoes.filter((r) => r.momento === "cafe" && r.dias.includes(dia) && (r.fimDeSemana ?? v) === v).map((r) => r.receita);
      const util = cafeDe(1, "A");
      for (const v of ["A", "B"] as const) {
        const [sab, dom] = [cafeDe(6, v), cafeDe(0, v)];
        expect([sab.length, dom.length], `${k.fase} ${v}`).toEqual([1, 1]);
        expect(sab[0], `${k.fase} sábado ${v}`).not.toBe(util[0]);
        expect(dom[0], `${k.fase} domingo ${v}`).not.toBe(util[0]);
        expect(sab[0], `${k.fase} ${v}`).not.toBe(dom[0]);
      }
    }
    // a panqueca e o cuscuz recheado: sem óleo, na frigideira antiaderente ou na cuscuzeira
    const passos = (id: string) => CATALOGO.receitas.find((r) => r.id === id)!.passos.join(" ");
    expect(passos("cafe-panqueca")).toMatch(/antiaderente, sem óleo/);
    expect(passos("cafe-cuscuz-queijo")).toMatch(/cuscuzeira/);
    // a instrução do café avisa que o fim de semana tem o café caprichado
    expect(CATALOGO.instrucoes.cafe.passos.join(" ")).toMatch(/sábado e no domingo/);
  });

  it("água: item de todo dia com a meta de metas.ts, e os lembretes de água e lanche ligados e apontando pros itens", () => {
    const agua = itemDe("agua-do-dia");
    expect(agua.dias).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(agua.resumo).toContain(`${AGUA_ML_DIA / 1000} litros`);
    expect(CATALOGO.instrucoes["agua-do-dia"].quanto).toContain(`${AGUA_ML_DIA / 1000} litros`);
    const L = PERFIL.lembretes!;
    expect(L.itens).toMatchObject({ beber: "agua-do-dia", lanchar: "lanche-pre" });
    expect(L.padrao.porTipo.beber.ligado && L.padrao.porTipo.lanchar.ligado).toBe(true);
    expect(L.padrao.porTipo.lanchar.hora).toMatch(/^\d\d:\d\d$/);
    expect(L.horaPorDia?.lanchar?.[5]).toMatch(/^\d\d:\d\d$/);
    // O lanche é no carro: o lembrete nunca toca no expediente (a pausa acaba na saída) e vem antes do lembrete do treino.
    const seg = { lanche: L.padrao.porTipo.lanchar.hora!, saida: L.pausa.fim, treino: L.padrao.porTipo.treino.hora! };
    const sex = { lanche: L.horaPorDia!.lanchar![5]!, saida: L.pausa.fimPorDia![5]!, treino: L.horaPorDia!.treino![5]! };
    for (const [dia, h] of Object.entries({ seg, sex })) {
      expect(h.lanche >= h.saida, `${dia}: lanche ${h.lanche} antes da saída ${h.saida}`).toBe(true);
      expect(h.lanche < h.treino, `${dia}: lanche ${h.lanche} depois do treino ${h.treino}`).toBe(true);
    }
    // seg–qui: lanche → voz no carro parado (até VOZ_MIN_DIA[1] min, uns 10 min pro lanche) → treino (revisão do lote 4).
    // Na sexta não tem voz.
    const min = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
    expect(min(seg.treino) - min(seg.lanche)).toBeGreaterThanOrEqual(10 + VOZ_MIN_DIA[1]);
    expect(CATALOGO.itens.filter((i) => i.atributo === "voz").every((i) => !i.dias.includes(5))).toBe(true);
    // Janela da água no fim de semana (sem expediente): decidida aqui, até o fim da tarde.
    expect(L.pausa.fimPorDia?.[0]).toBe(L.pausa.fimPorDia?.[6]);
  });

  it("clima quente: marmita na bolsa térmica, lanche da rua que aguenta o calor e água a mais no treino", () => {
    expect(JSON.stringify(CATALOGO.instrucoes.marmita)).toMatch(/bolsa térmica/);
    expect(CATALOGO.instrucoes["lanche-pre"].praRenderMais).toMatch(/calor/);
    expect(CATALOGO.instrucoes["agua-do-dia"].quanto).toMatch(/treino/);
    // O wrap de frango não aguenta a tarde fora da geladeira (acima de 32 °C, 1 hora): bolsa térmica com gelo.
    expect(CATALOGO.instrucoes["lanche-mesa"].praRenderMais).toMatch(/bolsa térmica com o gelo/);
    // Task 26: a receita também diz, no passo de sair (quem abre só a receita na Lista não perde o gelo).
    expect(CATALOGO.receitas.find((r) => r.id === "lanche-mesa")!.passos.at(-1)).toMatch(/bolsa térmica com o gelo/);
  });

  // Comida pronta aguenta uns 3 dias na geladeira no calor: o lote do domingo vai até quarta; quinta e sexta saem de um
  // segundo preparo ou do congelador. Nenhum texto manda cozinhar a semana inteira de uma vez e guardar na geladeira.
  it("comida pronta no calor: o preparo do domingo vale até quarta (regra dos 3 dias) em todo texto de comida", () => {
    const cafe = CATALOGO.instrucoes.cafe.praRenderMais;
    expect(cafe).toMatch(/domingo.*quarta/);
    expect(cafe).toMatch(/quarta à noite pra quinta e sexta/);
    expect(cafe).toMatch(/3 dias/);
    expect(CATALOGO.instrucoes.marmita.praRenderMais).toMatch(/congele as de quinta e sexta.*3 dias/);
    const textos = [
      ...Object.keys(F.instrucoes).map((id) => JSON.stringify(CATALOGO.instrucoes[id])),
      ...F.receitas.map((r) => JSON.stringify(r.passos)),
    ];
    for (const t of textos) expect(t).not.toMatch(/(da semana|semana inteira|semana toda)[^"]*de uma vez[^"]*geladeira/i);
    // o frango de sexta e de sábado: o preparo do domingo separa e congela as porções; quem usa descongela na véspera
    expect(CATALOGO.instrucoes.marmita.passos.join(" ")).toMatch(/domingo.*porções do wrap de sexta e do sábado.*congele/);
    expect(CATALOGO.instrucoes.lanche.passos.join(" ")).toMatch(/sexta.*porção congelada no domingo.*véspera/);
    expect(CATALOGO.instrucoes["lanche-mesa"].passos.join(" ")).toMatch(/porção congelada no domingo.*véspera/);
    for (const id of ["cafe-frango", "lanche-sexta", "lanche-mesa"]) {
      const passos = CATALOGO.receitas.find((r) => r.id === id)!.passos.join(" ");
      expect(passos, id).toMatch(/porção congelada no domingo.*véspera/);
      expect(passos, id).not.toMatch(/frango (desfiado )?pronto/);
    }
  });

  // Os fatores de peso pronto são de tabela: na primeira vez que cozinha, ela pesa cru e pronto e compara. O texto sai do
  // fator do produto (nunca escrito à mão), no preparo do lote (marmita) e do cuscuz (café).
  it("calibrar o peso pronto: no fim do preparo do lote e do cuscuz, com o fator de cada produto; o feijão pelo grão escorrido", () => {
    const fator = (id: string) => CATALOGO.produtos.find((p) => p.id === id)!.pronto!.fator.toString().replace(".", ",");
    const casos: [string, string[], number][] = [["cafe", ["flocao"], 2], ["marmita", ["arroz", "frango", "acem"], 3]];
    for (const [id, produtos, n] of casos) {
      const passos = CATALOGO.instrucoes[id].passos;
      const k = passos.length - n; // os passos de calibrar são os últimos (não são lidos todo dia como o primeiro)
      expect(passos[0], id).not.toMatch(/primeira vez/i);
      expect(passos[k], id).toMatch(/^Na primeira vez: pese o cru antes de cozinhar e a panela pronta depois \(descontando o peso da panela\)/);
      expect(passos[k + 1], id).toMatch(/cru vezes este número/);
      expect(passos[k + 1], id).toMatch(/precisa de ajuste/);
      for (const p of produtos) expect(passos[k + 1], `${id} ${p}`).toContain(` ${fator(p)}`);
    }
    // o fator do feijão é do grão escorrido: escorrer a panela toda, pesar o grão e devolver o caldo
    const feijao = CATALOGO.instrucoes.marmita.passos.at(-1)!;
    expect(feijao).toMatch(/escorra a panela toda numa peneira.*pese só o grão escorrido.*devolva o caldo/);
    expect(feijao).toContain(`cru vezes ${fator("feijao")}`);
  });

  it("creatina: item de todo dia com a dose de metas.ts, no café (entra na compra) e com o aviso da água na balança", () => {
    expect(itemDe("creatina").dias).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(itemDe("creatina").resumo).toContain(`${CREATINA_G} g`);
    const cafes = new Set(CATALOGO.cardapios.flatMap((k) => k.refeicoes.filter((r) => r.momento === "cafe").flatMap((r) => r.rodizio ?? [r.receita!])));
    expect([...cafes].sort()).toEqual(["cafe-cuscuz", "cafe-cuscuz-queijo", "cafe-frango", "cafe-panqueca"]);
    for (const id of cafes) {
      expect(CATALOGO.receitas.find((r) => r.id === id)!.ingredientes, id).toContainEqual({ produto: "creatina", gramas: CREATINA_G });
    }
    expect(CATALOGO.instrucoes.creatina.comoSaberSeEstaCerto).toMatch(/água/);
  });

  // OBJETIVO §9: vitamina D no núcleo (todas as fases, nunca tranca). D3 1x/semana, sem exame (decisão dela).
  it("vitamina D: item de domingo em toda fase, no almoço de domingo em cápsula, na compra como comida (fora da verba)", () => {
    expect(itemDe("vitamina-d")).toMatchObject({ dias: [0], atributo: PERFIL.atributoComida, instrucao: "vitamina-d" });
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("vitamina-d");
    const ui = VITAMINA_D_UI_SEMANA.toLocaleString("pt-BR");
    const ins = CATALOGO.instrucoes["vitamina-d"];
    expect(ins.quanto).toContain(`${ui} UI`);
    expect(ins.quanto).toMatch(/1 vez por semana/);
    expect(ins.praQueServe).toMatch(/[Ss]ol forte não garante/);
    expect(ins.errosComuns.join(" ")).toMatch(/todo dia/);
    expect(ins.errosComuns.join(" ")).toMatch(/duas/);
    const p = CATALOGO.produtos.find((x) => x.id === "vitamina-d")!;
    expect(p).toMatchObject({ atributo: PERFIL.atributoComida, lugar: "farmacia", dose: { singular: "cápsula" } });
    expect(p.nome).toContain(`${ui} UI`);
    // caixa com 8, 1 por semana (2026-12-22: a de 30 cápsulas custa R$ 80–128; a de 8, ~R$ 26)
    expect(p.duraDias).toBe(8 * 7);
    expect(p.unidade).toBe("caixa 8 cápsulas");
    expect(p.precoRef).toBeGreaterThanOrEqual(20);
    expect(p.precoRef).toBeLessThanOrEqual(35);
    // no almoço de domingo (refeição com gordura), 1 cápsula; no sábado, não
    for (const f of CATALOGO.cardapios) {
      const domingo = f.refeicoes.filter((r) => r.momento === "almoco" && r.dias.includes(0)).map((r) => CATALOGO.receitas.find((x) => x.id === r.receita)!);
      expect(domingo.flatMap((r) => r.ingredientes), f.fase).toContainEqual({ produto: "vitamina-d", gramas: 1 });
      expect(domingo.flatMap((r) => r.ingredientes).some((i) => i.produto === "azeite"), f.fase).toBe(true);
      const sabado = f.refeicoes.filter((r) => r.momento === "almoco" && r.dias.includes(6)).map((r) => CATALOGO.receitas.find((x) => x.id === r.receita)!);
      expect(sabado.flatMap((r) => r.ingredientes).some((i) => i.produto === "vitamina-d"), f.fase).toBe(false);
    }
    // o almoço de domingo é o almoço de frango com a cápsula a mais (mesma conta)
    const sab = CATALOGO.receitas.find((r) => r.id === "almoco-casa")!;
    const dom = CATALOGO.receitas.find((r) => r.id === "almoco-domingo")!;
    expect(dom.ingredientes).toEqual([...sab.ingredientes, { produto: "vitamina-d", gramas: 1 }]);
    expect(dom.passos.slice(0, -1)).toEqual(sab.passos);
    expect([dom.kcalPorcao, dom.proteinaPorcao]).toEqual([sab.kcalPorcao, sab.proteinaPorcao]);
    // a tela conta cápsula, nunca gramas
    expect(pesoDePesar("vitamina-d", 1)).toBe("1\u00a0cápsula");
    expect(pesoCru("vitamina-d", 1)).toBe("1\u00a0cápsula");
    // a compra: 1 caixa na primeira semana; depois só quando a reposição vence (8 semanas)
    const ctx = { ancora: ANCORA_PADRAO, ultimaCompra: {} };
    expect(comprasDaSemana(CATALOGO, "fundacao", "2026-W52", ctx).find((i) => i.produto === "vitamina-d")).toMatchObject({ tipo: "alimento", lugar: "farmacia" });
    const comprada = { ...ctx, ultimaCompra: { "vitamina-d": "2026-W52" } };
    expect(comprasDaSemana(CATALOGO, "fundacao", "2027-W05", comprada).find((i) => i.produto === "vitamina-d")).toBeUndefined();
    expect(comprasDaSemana(CATALOGO, "fundacao", "2027-W08", comprada).find((i) => i.produto === "vitamina-d")).toBeDefined();
  });

  it("todo produto que muda no preparo tem o peso pronto; os que não mudam, não", () => {
    const MUDA = ["frango", "acem", "arroz", "feijao", "flocao", "cenoura", "mandioca", "macarrao", "amendoim"];
    for (const p of F.produtos) expect(p.pronto !== undefined, p.id).toBe(MUDA.includes(p.id));
    for (const r of F.receitas) for (const i of r.ingredientes) expect(i.gramas, `${r.id}: ${i.produto}`).toBeGreaterThan(0);
  });

  it("um produto por ingrediente, todos de mercado (whey e creatina online, vitamina D na farmácia), comida fora da verba; nada de soja, PTS nem iogurte", () => {
    const usados = new Set(F.receitas.flatMap((r) => r.ingredientes.map((i) => i.produto)));
    expect([...usados].sort()).toEqual(ids(F.produtos).sort());
    for (const p of F.produtos) {
      expect(p.atributo, p.id).toBe(PERFIL.atributoComida);
      expect(p.lugar, p.id).toBe(["whey", "creatina"].includes(p.id) ? "online" : p.id === "vitamina-d" ? "farmacia" : "mercado");
      expect(p.nome, p.id).not.toMatch(/óleo de soja|\bPTS\b|soja|iogurte/i);
    }
  });

  it("o custo sai da Compras (informado na revisão, não testado contra número)", () => {
    const s = custoDaComida("fundacao", "2026-W52", 4);
    expect(s).toHaveLength(4);
    for (const x of s) expect(x.total, x.semana).toBeGreaterThan(0);
    expect(s.some((x) => x.whey > 0)).toBe(true);
  });
});
