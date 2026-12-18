import { beforeEach, describe, expect, it } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import Dexie from "dexie";
import { db } from "../../src/dados/banco";
import {
  concluirSessao,
  criarSessao,
  descartarSessao,
  gravarSerie,
  rascunhoDoTreino,
  reabrirSessao,
  trocarVarianteNaSessao,
  ultimaVez,
} from "../../src/dados/sessoes";
import {
  lerAcademia,
  lerVariantes,
  NOME_ACADEMIA,
  salvarAcademia,
  salvarVariante,
  useAcademia,
  useVariantes,
} from "../../src/dados/academia";
import type { Id } from "../../src/catalogo";

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

/** Grava uma série já feita (kg, reps e feitoEm). */
async function feita(sessaoId: number, prescricao: Id, ordem: number, exercicio: Id, kg: number, reps: number, em = 1) {
  await gravarSerie(sessaoId, prescricao, ordem, exercicio, { kg, reps, feitoEm: em });
}

describe("banco", () => {
  it("abre a versão 3 sem perder marcações gravadas na versão 1", async () => {
    db.close();
    await db.delete();
    const v1 = new Dexie("trein-novo");
    v1.version(1).stores({ marcacoes: "id, itemId, data", declaracoes: "criterioId, em", estado: "chave" });
    await v1.table("marcacoes").put({ id: "manha@2026-12-15", itemId: "manha", data: "2026-12-15" });
    await v1.table("estado").put({ chave: "faseAtual", valor: "etapa-um" });
    v1.close();

    await db.open();
    expect(db.verno).toBeGreaterThanOrEqual(3); // a v1 sobe até a versão atual (E5 = 4)
    expect(await db.marcacoes.get("manha@2026-12-15")).toEqual({ id: "manha@2026-12-15", itemId: "manha", data: "2026-12-15" });
    expect(await db.estado.get("faseAtual")).toEqual({ chave: "faseAtual", valor: "etapa-um" });
    expect(await db.sessoes.count()).toBe(0);
    expect(await db.series.count()).toBe(0);
  });
});

describe("sessões e séries", () => {
  it("rascunho: séries gravadas voltam depois de fechar e reabrir o banco", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await gravarSerie(id, "elevacao-maquina", 0, "elevacao-barra", { kg: 42.5 });
    await gravarSerie(id, "elevacao-maquina", 0, "elevacao-barra", { reps: 10 });
    db.close();
    await db.open();
    const r = await rascunhoDoTreino("pernas-seg");
    expect(r!.sessao).toEqual(expect.objectContaining({ id, treino: "pernas-seg", data: "2026-12-16", academia: "norte", inicioEm: 1000 }));
    expect(r!.series).toEqual([
      expect.objectContaining({ prescricao: "elevacao-maquina", exercicio: "elevacao-barra", ordem: 0, kg: 42.5, reps: 10 }),
    ]);
  });

  it("rascunho de treino sem sessão é null; pega a mais recente de qualquer data", async () => {
    expect(await rascunhoDoTreino("pernas-seg")).toBeNull();
    await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
    const nova = await criarSessao("pernas-seg", "2026-12-16", "sul", 5000);
    await criarSessao("tronco-ter", "2026-12-17", "norte", 9000);
    expect((await rascunhoDoTreino("pernas-seg"))!.sessao.id).toBe(nova);
  });

  it("rascunho devolve as séries por prescrição e ordem", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await gravarSerie(id, "prensa", 1, "prensa", { kg: 80 });
    await gravarSerie(id, "elevacao-maquina", 1, "elevacao-maquina", { kg: 40 });
    await gravarSerie(id, "elevacao-maquina", 0, "elevacao-maquina", { kg: 40 });
    const s = (await rascunhoDoTreino("pernas-seg"))!.series;
    expect(s.map((x) => [x.prescricao, x.ordem])).toEqual([
      ["elevacao-maquina", 0],
      ["elevacao-maquina", 1],
      ["prensa", 1],
    ]);
  });

  it("linha nova começa com kg e reps nulos", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await gravarSerie(id, "prensa", 0, "prensa", {});
    expect(await db.series.toArray()).toEqual([expect.objectContaining({ kg: null, reps: null })]);
    expect((await db.series.toArray())[0]).not.toHaveProperty("feitoEm");
  });

  it("B12: duas gravações simultâneas na mesma linha → 1 linha com kg e reps", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await Promise.all([
      gravarSerie(id, "elevacao-maquina", 0, "elevacao-maquina", { kg: 42.5 }),
      gravarSerie(id, "elevacao-maquina", 0, "elevacao-maquina", { reps: 10 }),
    ]);
    const linhas = await db.series.toArray();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toEqual(expect.objectContaining({ kg: 42.5, reps: 10 }));
  });

  it("B12: troca e gravação simultâneas não duplicam a linha", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await gravarSerie(id, "elevacao-maquina", 0, "elevacao-maquina", { kg: 40 });
    await Promise.all([
      trocarVarianteNaSessao(id, "elevacao-maquina", "elevacao-barra"),
      gravarSerie(id, "elevacao-maquina", 0, "elevacao-barra", { reps: 10 }),
    ]);
    expect(await db.series.count()).toBe(1);
  });

  it("gravarSerie com feitoEm undefined desmarca", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await feita(id, "prensa", 0, "prensa", 80, 12, 2000);
    expect((await db.series.toArray())[0].feitoEm).toBe(2000);
    await gravarSerie(id, "prensa", 0, "prensa", { feitoEm: undefined });
    const [l] = await db.series.toArray();
    expect(l).not.toHaveProperty("feitoEm");
    expect(l).toEqual(expect.objectContaining({ kg: 80, reps: 12 }));
  });

  it("gravarSerie sem feitoEm nos campos não desmarca", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await feita(id, "prensa", 0, "prensa", 80, 12, 2000);
    await gravarSerie(id, "prensa", 0, "prensa", { kg: 85 });
    expect((await db.series.toArray())[0]).toEqual(expect.objectContaining({ kg: 85, reps: 12, feitoEm: 2000 }));
  });

  it("sessão concluída não é rascunho; reabrir volta a ser", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await concluirSessao(id, 3000);
    expect((await db.sessoes.get(id))!.fimEm).toBe(3000);
    expect(await rascunhoDoTreino("pernas-seg")).toBeNull();
    await reabrirSessao(id);
    expect(await db.sessoes.get(id)).not.toHaveProperty("fimEm");
    expect((await rascunhoDoTreino("pernas-seg"))!.sessao.id).toBe(id);
  });

  it("concluirSessao devolve true quando concluiu e false pra sessão que não existe (sem lançar)", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    expect(await concluirSessao(id, 3000)).toBe(true);
    expect(await concluirSessao(id + 99, 3000)).toBe(false);
  });

  it("descartarSessao apaga a sessão e as séries (e só as dela)", async () => {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    const outra = await criarSessao("tronco-ter", "2026-12-16", "norte", 1000);
    await feita(id, "prensa", 0, "prensa", 80, 12);
    await gravarSerie(id, "prensa", 1, "prensa", { kg: 80 });
    await feita(outra, "remada-polia", 0, "remada-polia", 30, 10);
    await descartarSessao(id);
    expect(await db.sessoes.get(id)).toBeUndefined();
    expect(await rascunhoDoTreino("pernas-seg")).toBeNull();
    expect(await db.series.toArray()).toEqual([expect.objectContaining({ sessaoId: outra })]);
  });
});

describe("ultimaVez", () => {
  it("devolve as séries feitas da última sessão concluída, na ordem", async () => {
    const s1 = await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
    await feita(s1, "elevacao-maquina", 0, "elevacao-barra", 40, 10);
    await feita(s1, "elevacao-maquina", 1, "elevacao-barra", 40, 10);
    await feita(s1, "elevacao-maquina", 2, "elevacao-barra", 40, 9);
    await concluirSessao(s1, 2000);
    const s2 = await criarSessao("pernas-seg", "2026-12-16", "norte", 5000);
    await feita(s2, "elevacao-maquina", 1, "elevacao-barra", 45, 9);
    await feita(s2, "elevacao-maquina", 0, "elevacao-barra", 45, 10);
    await concluirSessao(s2, 6000);
    expect(await ultimaVez("elevacao-barra")).toEqual([{ kg: 45, reps: 10 }, { kg: 45, reps: 9 }]);
  });

  it("ignora rascunho e séries não feitas", async () => {
    const s1 = await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
    await feita(s1, "prensa", 0, "prensa", 80, 12);
    await gravarSerie(s1, "prensa", 1, "prensa", { kg: 80, reps: 12 }); // digitada, não feita
    await concluirSessao(s1, 2000);
    const s2 = await criarSessao("pernas-seg", "2026-12-16", "norte", 5000);
    await feita(s2, "prensa", 0, "prensa", 100, 12); // rascunho
    expect(await ultimaVez("prensa")).toEqual([{ kg: 80, reps: 12 }]);
  });

  it("sessão concluída depois, mas sem série feita do exercício, não conta", async () => {
    const s1 = await criarSessao("pernas-seg", "2026-12-14", "norte", 1000);
    await feita(s1, "prensa", 0, "prensa", 80, 12);
    await concluirSessao(s1, 2000);
    const s2 = await criarSessao("pernas-seg", "2026-12-16", "norte", 5000);
    await gravarSerie(s2, "prensa", 0, "prensa", { kg: 90 });
    await feita(s2, "abertura", 0, "abertura", 50, 15);
    await concluirSessao(s2, 6000);
    expect(await ultimaVez("prensa")).toEqual([{ kg: 80, reps: 12 }]);
  });

  it("de exercício nunca feito é null", async () => {
    expect(await ultimaVez("prensa")).toBeNull();
  });

  it("é por exercício: séries de elevacao-maquina não aparecem em ultimaVez('elevacao-barra')", async () => {
    const s = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await feita(s, "elevacao-maquina", 0, "elevacao-maquina", 60, 10);
    await concluirSessao(s, 2000);
    expect(await ultimaVez("elevacao-barra")).toBeNull();
    expect(await ultimaVez("elevacao-maquina")).toEqual([{ kg: 60, reps: 10 }]);
  });
});

describe("trocarVarianteNaSessao", () => {
  async function meioDoBloco() {
    const id = await criarSessao("pernas-seg", "2026-12-16", "norte", 1000);
    await feita(id, "elevacao-maquina", 0, "elevacao-maquina", 60, 10);
    await feita(id, "elevacao-maquina", 1, "elevacao-maquina", 60, 9);
    await gravarSerie(id, "elevacao-maquina", 2, "elevacao-maquina", { kg: 60 });
    await gravarSerie(id, "elevacao-maquina", 3, "elevacao-maquina", { kg: 60, reps: 8 });
    await feita(id, "prensa", 0, "prensa", 80, 12);
    return id;
  }

  it("no meio: 2 feitas na máquina ficam na máquina; as 2 pendentes passam pra 'elevacao-barra' com kg/reps nulos", async () => {
    const id = await meioDoBloco();
    await trocarVarianteNaSessao(id, "elevacao-maquina", "elevacao-barra");
    const s = (await rascunhoDoTreino("pernas-seg"))!.series.filter((x) => x.prescricao === "elevacao-maquina");
    expect(s.map((x) => [x.ordem, x.exercicio, x.kg, x.reps])).toEqual([
      [0, "elevacao-maquina", 60, 10],
      [1, "elevacao-maquina", 60, 9],
      [2, "elevacao-barra", null, null],
      [3, "elevacao-barra", null, null],
    ]);
    const prensa = (await db.series.toArray()).find((x) => x.prescricao === "prensa")!;
    expect(prensa).toEqual(expect.objectContaining({ exercicio: "prensa", kg: 80, reps: 12 }));
  });

  it("devolve as linhas antigas, e regravá-las desfaz a troca", async () => {
    const id = await meioDoBloco();
    const antes = (await db.series.toArray()).filter((x) => x.prescricao === "elevacao-maquina");
    const antigas = await trocarVarianteNaSessao(id, "elevacao-maquina", "elevacao-barra");
    expect(antigas.map((x) => [x.ordem, x.exercicio, x.kg, x.reps])).toEqual([
      [2, "elevacao-maquina", 60, null],
      [3, "elevacao-maquina", 60, 8],
    ]);
    for (const l of antigas) await gravarSerie(l.sessaoId, l.prescricao, l.ordem, l.exercicio, { kg: l.kg, reps: l.reps, feitoEm: l.feitoEm });
    const depois = (await db.series.toArray()).filter((x) => x.prescricao === "elevacao-maquina");
    expect(depois).toEqual(antes);
  });

  it("sessão com troca no meio: ultimaVez('elevacao-maquina') traz as 2 da máquina e ultimaVez('elevacao-barra') as da barra", async () => {
    const id = await meioDoBloco();
    await trocarVarianteNaSessao(id, "elevacao-maquina", "elevacao-barra");
    await feita(id, "elevacao-maquina", 2, "elevacao-barra", 40, 10);
    await feita(id, "elevacao-maquina", 3, "elevacao-barra", 40, 9);
    db.close();
    await db.open();
    await concluirSessao(id, 9000);
    expect(await ultimaVez("elevacao-maquina")).toEqual([{ kg: 60, reps: 10 }, { kg: 60, reps: 9 }]);
    expect(await ultimaVez("elevacao-barra")).toEqual([{ kg: 40, reps: 10 }, { kg: 40, reps: 9 }]);
  });
});

describe("academia e variantes", () => {
  it("NOME_ACADEMIA tem o nome visível", () => {
    expect(NOME_ACADEMIA).toEqual({ norte: "Norte", sul: "Sul" });
  });

  it("academia: padrão norte, salva sul e lê sul", async () => {
    expect(await lerAcademia()).toBe("norte");
    await salvarAcademia("sul");
    expect(await db.estado.get("academia")).toEqual({ chave: "academia", valor: "sul" });
    expect(await lerAcademia()).toBe("sul");
  });

  it("valor guardado inválido cai em norte", async () => {
    await db.estado.put({ chave: "academia", valor: "outra" });
    expect(await lerAcademia()).toBe("norte");
    await db.estado.put({ chave: "academia", valor: 3 });
    expect(await lerAcademia()).toBe("norte");
  });

  it("variante: escolha gravada na norte não vale na sul; escolher a preferida apaga a chave", async () => {
    await salvarVariante("norte", "elevacao-maquina", "elevacao-chao");
    expect(await db.estado.get("variante:norte:elevacao-maquina")).toEqual({
      chave: "variante:norte:elevacao-maquina",
      valor: "elevacao-chao",
    });
    expect(await lerVariantes("norte")).toEqual({ "elevacao-maquina": "elevacao-chao" });
    expect(await lerVariantes("sul")).toEqual({});
    await salvarVariante("norte", "elevacao-maquina", "elevacao-maquina");
    expect(await db.estado.get("variante:norte:elevacao-maquina")).toBeUndefined();
    expect(await lerVariantes("norte")).toEqual({});
  });

  it("lerVariantes ignora valor que não é texto", async () => {
    await db.estado.put({ chave: "variante:norte:prensa", valor: 7 });
    expect(await lerVariantes("norte")).toEqual({});
  });

  it("useAcademia: undefined enquanto carrega, depois o valor, e reage a salvarAcademia", async () => {
    const { result } = renderHook(() => useAcademia());
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe("norte"));
    await act(async () => {
      await salvarAcademia("sul");
    });
    await waitFor(() => expect(result.current).toBe("sul"));
  });

  it("useVariantes: undefined enquanto carrega e ao trocar de academia, depois as da academia certa", async () => {
    await salvarVariante("norte", "prensa", "prensa-sentada");
    await salvarVariante("sul", "abertura", "abertura-polia");
    const { result, rerender } = renderHook(({ a }) => useVariantes(a), {
      initialProps: { a: "norte" as "norte" | "sul" | undefined },
    });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toEqual({ "prensa": "prensa-sentada" }));
    rerender({ a: "sul" });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toEqual({ abertura: "abertura-polia" }));
    await act(async () => {
      await salvarVariante("sul", "prensa", "agachamento-halter");
    });
    await waitFor(() => expect(result.current).toEqual({ abertura: "abertura-polia", "prensa": "agachamento-halter" }));
    rerender({ a: undefined });
    expect(result.current).toBeUndefined();
  });
});
