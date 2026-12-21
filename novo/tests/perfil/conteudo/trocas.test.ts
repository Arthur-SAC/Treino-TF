import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { refeicaoDoDia, totaisDoDia } from "@/catalogo/cardapio";
import { grupoDoIngrediente, trocasDoIngrediente } from "@/catalogo/trocas";
import type { Momento } from "@/catalogo/tipos";
import { somarDias } from "@/rotina/data";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL } from "@perfil";
import { KCAL_DIA_POR_FASE, PROTEINA_G } from "@/perfil/objetivo/metas";
import { TROCAS_COMIDA } from "@/perfil/conteudo/trocas";
import { buscar } from "@/lista/busca";

// As listas de troca dela (lote 5): porções pela TACO, e nenhuma troca oferecida tira o dia do objetivo.

const SEGUNDA = "2026-12-21"; // 16 semanas cobrem A e B e duas voltas do rodízio
const DATAS = Array.from({ length: 16 * 7 }, (_, n) => somarDias(SEGUNDA, n));
const MOMENTOS: Momento[] = ["cafe", "almoco", "lanche", "jantar", "sobremesa"];

// kcal e proteína por 100 g cru dos produtos do cardápio, como em tests/perfil/lista.test.ts (a mesma tabela que
// confere as receitas): a porção do alimento que é produto sai da mesma conta da receita.
const DAS_RECEITAS: Record<string, [number, number]> = {
  arroz: [358, 7.2], flocao: [351, 7.2], mandioca: [151, 1.1], macarrao: [371, 10], frango: [119, 21.5], acem: [137, 19.4],
  feijao: [329, 20], banana: [98, 1.3], laranja: [37, 1.0], maca: [56, 0.3], cenoura: [34, 1.3],
};

describe("listas de troca dela", () => {
  it("os grupos que o cardápio usa: carboidrato, carne, feijão, fruta e legume", () => {
    expect(CATALOGO.trocas?.map((g) => g.id)).toEqual(["carboidrato", "carne", "feijao", "fruta", "legume"]);
  });

  it("o alimento que é produto do cardápio tem a mesma tabela que confere as receitas", () => {
    for (const g of TROCAS_COMIDA) {
      for (const a of g.alimentos) {
        if (a.produto === undefined) continue;
        const [kcal, prot] = DAS_RECEITAS[a.produto];
        expect(a.kcal, `${g.id}: ${a.produto}`).toBeCloseTo((kcal * a.gramas) / 100, 0);
        expect(a.proteina, `${g.id}: ${a.produto}`).toBeCloseTo((prot * a.gramas) / 100, 0);
      }
    }
  });

  // Os alimentos que só existem na troca, conferidos contra a TACO (4ª ed., por 100 g cru) escrita aqui, à parte da
  // tabela do código: kcal, proteína e carboidrato da porção (±1%), e a equivalência com a porção do grupo.
  const TACO_FORA: Record<string, [kcal: number, proteina: number, carboidrato: number]> = {
    "Batata-doce": [118, 1.3, 28.2],
    Inhame: [97, 2.1, 23.2],
    "Coxa de frango sem pele": [120, 17.8, 0],
    "Músculo bovino": [142, 21.6, 0],
    "Feijão preto": [324, 21.3, 58.8],
    "Feijão-de-corda": [339, 20.2, 61.2],
    Mamão: [45, 0.8, 11.6],
    Manga: [72, 0.4, 19.4],
    Abacaxi: [48, 0.9, 12.3],
    Melancia: [33, 0.9, 8.1],
    "Jerimum (abóbora)": [39, 1.7, 8.4],
    Chuchu: [17, 0.7, 4.1],
  };
  it("os alimentos de fora do cardápio batem com a TACO e com a porção do grupo", () => {
    const vistos: string[] = [];
    for (const g of TROCAS_COMIDA) {
      for (const a of g.alimentos) {
        if (a.produto !== undefined) continue;
        const t = TACO_FORA[a.nome!];
        expect(t, `${a.nome} sem valor no teste`).toBeDefined();
        vistos.push(a.nome!);
        const [kcal, prot, carb] = t.map((v) => (v * a.gramas) / 100);
        expect(Math.abs(a.kcal - kcal), `${a.nome} kcal`).toBeLessThanOrEqual(Math.max(0.1, kcal * 0.01));
        expect(Math.abs(a.proteina - prot), `${a.nome} proteína`).toBeLessThanOrEqual(Math.max(0.1, prot * 0.01));
        expect(Math.abs(a.carboidrato - carb), `${a.nome} carboidrato`).toBeLessThanOrEqual(Math.max(0.1, carb * 0.01));
        const macro = g.macro === "proteina" ? prot : carb;
        expect(Math.abs(kcal - g.porcao.kcal) / g.porcao.kcal, `${a.nome} vs porção (kcal)`).toBeLessThanOrEqual(g.tolerancia.kcal);
        expect(Math.abs(macro - g.porcao.macro) / g.porcao.macro, `${a.nome} vs porção (macro)`).toBeLessThanOrEqual(g.tolerancia.macro);
      }
    }
    expect(vistos.sort()).toEqual(Object.keys(TACO_FORA).sort());
  });

  it("nada de óleo, PTS, iogurte nem soja; ovos, sardinha e azeite ficam fora (não têm troca equivalente)", () => {
    for (const g of TROCAS_COMIDA) {
      for (const a of g.alimentos) {
        expect(a.nome ?? a.produto, g.id).not.toMatch(/óleo|\bPTS\b|iogurte|soja/i);
        expect(a.produto ?? "", g.id).not.toMatch(/^(ovos|sardinha|azeite)$/);
      }
    }
  });

  it("toda fase com cardápio tem teto de kcal pras trocas, e o piso é o de PROTEINA_G", () => {
    expect(PERFIL.metas.trocas?.proteinaMin).toBe(PROTEINA_G[0]);
    for (const k of CATALOGO.cardapios) {
      expect(PERFIL.metas.trocas?.kcalMax[k.fase], k.fase).toBe(KCAL_DIA_POR_FASE[k.fase as keyof typeof KCAL_DIA_POR_FASE][1]);
    }
  });

  // O coração do lote: pra cada fase, cada dia de 16 semanas (A e B, rodízio inteiro), cada refeição, cada ingrediente
  // de grupo e cada troca possível do grupo: a troca oferecida mantém o dia com proteína ≥ 150 g e kcal ≤ o teto da
  // fase (a conta refeita aqui, pela porção do grupo); a que quebraria não é oferecida.
  it("toda troca oferecida mantém o dia no objetivo; a que quebraria não aparece", () => {
    const oferecidas = new Set<string>();
    let cortadas = 0;
    for (const k of CATALOGO.cardapios) {
      const teto = KCAL_DIA_POR_FASE[k.fase as keyof typeof KCAL_DIA_POR_FASE][1];
      for (const data of DATAS) {
        const dia = totaisDoDia(CATALOGO, k.fase, data, ANCORA_PADRAO);
        for (const momento of MOMENTOS) {
          for (const { receita, porcoes } of refeicaoDoDia(CATALOGO, k.fase, data, momento, ANCORA_PADRAO).receitas) {
            for (const ing of receita.ingredientes) {
              const achado = grupoDoIngrediente(CATALOGO, receita.id, ing.produto);
              const opcoes = trocasDoIngrediente(CATALOGO, PERFIL.metas.trocas, k.fase, dia, receita, ing.produto, porcoes);
              if (!achado) {
                expect(opcoes, `${receita.id}: ${ing.produto}`).toEqual([]);
                continue;
              }
              const porcoesDoGrupo = (ing.gramas * porcoes) / receita.porcoes / achado.alimento.gramas;
              for (const alvo of achado.grupo.alimentos) {
                if (alvo === achado.alimento) continue;
                const kcal = dia.kcal + porcoesDoGrupo * (alvo.kcal - achado.alimento.kcal);
                const prot = dia.proteina + porcoesDoGrupo * (alvo.proteina - achado.alimento.proteina);
                // Pelo delta: o lado que já estava fora não esconde a troca que não o piora.
                const dK = kcal - dia.kcal;
                const dP = prot - dia.proteina;
                const cabe = (kcal <= teto || dK <= 0) && (prot >= PROTEINA_G[0] || dP >= 0);
                const oferecida = opcoes.some((o) => o.alimento === alvo);
                const quem = `${k.fase} ${data} ${receita.id}: ${ing.produto} → ${alvo.produto ?? alvo.nome} (${Math.round(kcal)} kcal, ${prot.toFixed(1)} g)`;
                expect(oferecida, quem).toBe(cabe);
                if (oferecida) {
                  // O dia da Fundação e o das outras fases já estão dentro: toda troca oferecida também fica.
                  expect(kcal, quem).toBeLessThanOrEqual(teto);
                  expect(prot, quem).toBeGreaterThanOrEqual(PROTEINA_G[0]);
                  oferecidas.add(`${achado.grupo.id}:${alvo.produto ?? alvo.nome}`);
                } else cortadas++;
              }
            }
          }
        }
      }
    }
    // Todo alimento de fora do cardápio aparece como troca em algum lugar, e todo grupo troca: a lista não é enfeite.
    for (const g of TROCAS_COMIDA) {
      for (const a of g.alimentos) if (a.produto === undefined) expect(oferecidas, `${g.id}: ${a.nome}`).toContain(`${g.id}:${a.nome}`);
      expect([...oferecidas].some((o) => o.startsWith(`${g.id}:`)), g.id).toBe(true);
    }
    expect(cortadas).toBeGreaterThan(0); // o filtro existe de verdade (ex.: frango → acém nos dias perto do teto)
  });

  // Documenta o limite da consulta: cada troca é conferida sozinha, e duas no mesmo dia somam (a tela diz isso). Na
  // segunda da Fundação, macaxeira no café e no almoço: cada uma passa sozinha; juntas, a proteína cai as duas quedas.
  it("duas trocas de carboidrato no mesmo dia somam o efeito de cada uma", () => {
    const data = "2026-12-21";
    const dia = totaisDoDia(CATALOGO, "fundacao", data, ANCORA_PADRAO);
    const troca = (momento: Momento, produto: string) => {
      const { receita, porcoes } = refeicaoDoDia(CATALOGO, "fundacao", data, momento, ANCORA_PADRAO).receitas[0];
      return trocasDoIngrediente(CATALOGO, PERFIL.metas.trocas, "fundacao", dia, receita, produto, porcoes).find((o) => o.alimento.produto === "mandioca")!;
    };
    const cafe = troca("cafe", "flocao");
    const almoco = troca("almoco", "arroz");
    expect(cafe.proteinaDia).toBeGreaterThanOrEqual(PROTEINA_G[0]);
    expect(almoco.proteinaDia).toBeGreaterThanOrEqual(PROTEINA_G[0]);
    const juntas = dia.proteina + (cafe.proteinaDia - dia.proteina) + (almoco.proteinaDia - dia.proteina);
    expect(juntas).toBeLessThan(Math.min(cafe.proteinaDia, almoco.proteinaDia)); // cai mais que qualquer uma sozinha
    expect(dia.proteina - juntas).toBeGreaterThan(4); // ~4,3 g: o número que a tela não mostra somado
  });

  it("o prato montado não troca (a massa e o recheio são o prato)", () => {
    expect(grupoDoIngrediente(CATALOGO, "pizza-frigideira", "flocao")).toBeUndefined();
    expect(grupoDoIngrediente(CATALOGO, "cafe-frango", "frango")).toBeUndefined();
    expect(grupoDoIngrediente(CATALOGO, "marmita-frango", "frango")?.grupo.id).toBe("carne");
  });

  it("a busca acha a lista pelo alimento", () => {
    expect(buscar(CATALOGO, "inhame", "fundacao").map((r) => `${r.tipo}:${r.id}`)).toContain("troca:carboidrato");
    expect(buscar(CATALOGO, "feijao de corda", "fundacao").map((r) => `${r.tipo}:${r.id}`)).toContain("troca:feijao");
  });
});
