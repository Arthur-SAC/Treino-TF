import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { validarPerfil } from "@/catalogo";
import { planejar } from "@/nativo/planejar";
import { TEXTO_TESTE } from "@/nativo/textos";
import { PADRAO_LEMBRETES, TIPOS_LEMBRETE, TIPOS_SEM_ITEM, type EstadoLembretes, type TipoLembrete } from "@/nativo/tipos";

// E6, Task 22: os lembretes dela (G7). Os horários e os itens ficam no perfil; o motor só lê.

const L = PERFIL.lembretes!;

/**
 * Tipos que ainda não têm item no catálogo dela e por isso ficam desligados. A Task 22 nasceu com a água e o lanche
 * antes do treino aqui; a Task 6 criou os dois itens ("agua-do-dia" e "lanche-pre") e esvaziou a lista. Publicar exige
 * esta lista vazia: `PUBLICAR=1 npm run test:novo` (ver o contrato).
 */
const AINDA_SEM_ITEM: readonly TipoLembrete[] = [];

describe("lembretes dela", () => {
  it("passam no validarPerfil (itens existentes, horas HH:MM, janela com início antes do fim)", () => {
    expect(validarPerfil(PERFIL).filter((e) => e.includes("lembretes"))).toEqual([]);
  });

  it("cada lembrete abre o seu item: manhã, pausa, PC e leitura separados (G7)", () => {
    expect(L.itens).toMatchObject({
      manha: "mobilidade-quadril", pausa: "como-sentar", pc: "pc-desligado", ler: "leitura", beber: "agua-do-dia", lanchar: "lanche-pre",
    });
    expect(L.padrao.porTipo.pc.ligado && L.padrao.porTipo.ler.ligado).toBe(true);
  });

  it("todo tipo fora de AINDA_SEM_ITEM está ligado e, se abre item, aponta pra um item que existe", () => {
    expect(L.padrao.geral).toBe(true);
    for (const t of TIPOS_LEMBRETE.filter((x) => !AINDA_SEM_ITEM.includes(x))) {
      expect({ t, ligado: L.padrao.porTipo[t].ligado }).toEqual({ t, ligado: true });
      if (TIPOS_SEM_ITEM.includes(t)) continue;
      const id = L.itens[t];
      expect({ t, existe: PERFIL.catalogo.itens.some((i) => i.id === id) }).toEqual({ t, existe: true });
    }
  });

  it("os de AINDA_SEM_ITEM continuam sem item e desligados (quem cria o item tira o tipo da lista)", () => {
    for (const t of AINDA_SEM_ITEM) expect({ t, item: L.itens[t], ligado: L.padrao.porTipo[t].ligado }).toEqual({ t, item: undefined, ligado: false });
  });

  it.skipIf(!process.env.PUBLICAR)("publicar: nenhum lembrete fica sem item (água e lanche ligados)", () => {
    expect(AINDA_SEM_ITEM).toEqual([]);
  });

  it("uma semana de cada fase: todo título e corpo passa no expoe dela", () => {
    const textos: string[] = [];
    for (const fase of PERFIL.catalogo.fases) {
      for (const tipo of ["pesagem", "completo"] as const) {
        const estado: EstadoLembretes = {
          faseAtual: fase.id, feitosHoje: new Set(), feitosNaNoite: new Set(), treinouHoje: false,
          rampa: { inicio: null, noites: [] }, proximoMedir: { tipo, data: "2026-12-16" },
        };
        for (const l of planejar(new Date(2026, 11, 14, 0, 0), PADRAO_LEMBRETES, estado, PERFIL.catalogo)) textos.push(l.titulo, l.corpo);
      }
    }
    expect(textos.length).toBeGreaterThan(100);
    expect(textos.filter((t) => PERFIL.expoe(t))).toEqual([]);
  });

  // Revisão da E6 (decisão dela, 2026-12-19).
  it("pausa e água num aviso só de segunda a sexta; no fim de semana a água sozinha; nada às 06:00 no sábado e no domingo", () => {
    const estado: EstadoLembretes = {
      faseAtual: "fundacao", feitosHoje: new Set(), feitosNaNoite: new Set(), treinouHoje: false,
      rampa: { inicio: null, noites: [] }, proximoMedir: null,
    };
    // segunda, 14/12/2026, 00:00: a janela cobre a semana inteira, sábado 19 e domingo 20 incluídos
    const ls = planejar(new Date(2026, 11, 14, 0, 0), PADRAO_LEMBRETES, estado, PERFIL.catalogo);
    const tipo = (n: number) => ls.filter((l) => Math.floor(l.id / 1e8) === n);
    const diaSemana = (l: { quando: Date }) => l.quando.getDay();
    const [manha, pausa, beber] = [tipo(1), tipo(2), tipo(7)];
    expect(manha.map(diaSemana).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(manha.every((l) => l.quando.getHours() === 6 && l.quando.getMinutes() === 0)).toBe(true);
    expect(beber.length).toBeGreaterThan(0);
    expect(beber.every((l) => [0, 6].includes(diaSemana(l)))).toBe(true);
    expect(new Set(pausa.map(diaSemana))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(pausa.every((l) => l.corpo.endsWith("Beba uns goles de água"))).toBe(true);
    // pausa desligada: a água volta a tocar sozinha no dia útil
    const semPausa = { ...PADRAO_LEMBRETES, porTipo: { ...PADRAO_LEMBRETES.porTipo, pausa: { ...PADRAO_LEMBRETES.porTipo.pausa, ligado: false } } };
    const sozinha = planejar(new Date(2026, 11, 14, 0, 0), semPausa, estado, PERFIL.catalogo).filter((l) => Math.floor(l.id / 1e8) === 7);
    expect(new Set(sozinha.map(diaSemana))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]));
  });

  it("o texto do 'Testar' (Task 23) passa no expoe dela", () => {
    expect([TEXTO_TESTE.titulo, TEXTO_TESTE.corpo].filter((t) => PERFIL.expoe(t))).toEqual([]);
  });
});
