import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { gravarEstado, lerEstado } from "@/dados/estado";
import { marcar } from "@/dados/marcacoes";
import { semearPartida } from "@/dados/medicoes";
import { criarSessao, concluirSessao } from "@/dados/sessoes";
import { CHAVE_INICIO_RAMPA } from "@/dados/sono";
import { lerConfigLembretes, salvarConfigLembrete } from "@/dados/lembretes";
import { adiar, pularPesagem } from "@/medir/situacao";
import { gerarArquivoDeBackup, lerArquivoDeBackup, resumirSubstituicao, restaurarBackup } from "@/medir/backup";
import { carregarEstado } from "@/nativo/estado";
import { PADRAO_LEMBRETES, TIPOS_LEMBRETE, type ConfigLembrete } from "@/nativo/tipos";

// E6, Task 23: a tabela `lembretes` (banco v5), a configuração mesclada sobre o padrão, o retrato do estado que o
// planejador recebe e a ida e volta no backup. Ids e horários do exemplo, nunca os dela.

const falhar = vi.hoisted(() => ({ medir: false }));
vi.mock("@/medir/situacao", async (original) => {
  const m = await original<typeof import("@/medir/situacao")>();
  return { ...m, proximaMedicao: (hoje: string) => (falhar.medir ? Promise.reject(new Error("banco")) : m.proximaMedicao(hoje)) };
});

const P = PERFIL.lembretes!;

beforeEach(async () => {
  falhar.medir = false;
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** O relógio parado no instante dado (as datas de hoje/da noite/de medir saem do mesmo instante). */
function em(d: Date): Date {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(d);
  return d;
}

describe("configuração dos lembretes (tabela v5)", () => {
  it("o banco está na versão 5 ou depois, com a tabela lembretes", () => {
    expect(db.verno).toBeGreaterThanOrEqual(5);
    expect(db.tables.map((t) => t.name)).toContain("lembretes");
  });

  it("tabela vazia: lerConfigLembretes devolve PADRAO_LEMBRETES", async () => {
    expect(await lerConfigLembretes()).toEqual(PADRAO_LEMBRETES);
  });

  it("o padrão mesclado não traz hora: a hora só existe quando ela ajusta (o perfil guarda a do padrão e a da sexta)", () => {
    for (const t of TIPOS_LEMBRETE) {
      expect(PADRAO_LEMBRETES.porTipo[t].hora).toBeUndefined();
      expect(PADRAO_LEMBRETES.porTipo[t].ligado).toBe(P.padrao.porTipo[t].ligado);
      expect(PADRAO_LEMBRETES.porTipo[t].intervaloMin).toBe(P.padrao.porTipo[t].intervaloMin);
    }
    expect(PADRAO_LEMBRETES.geral).toBe(P.padrao.geral);
  });

  it("salvar 'pausa' com intervalo 60 muda só a pausa", async () => {
    await salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 60 });
    const cfg = await lerConfigLembretes();
    expect(cfg.porTipo.pausa).toEqual({ ligado: true, intervaloMin: 60 });
    expect({ ...cfg, porTipo: { ...cfg.porTipo, pausa: PADRAO_LEMBRETES.porTipo.pausa } }).toEqual(PADRAO_LEMBRETES);
  });

  it("hora ajustada fica na config; hora apagada (\"\") volta ao padrão (indefinida), mesmo igual à do padrão", async () => {
    await salvarConfigLembrete({ id: "treino", ligado: true, hora: P.padrao.porTipo.treino.hora });
    expect((await lerConfigLembretes()).porTipo.treino.hora).toBe(P.padrao.porTipo.treino.hora);
    await salvarConfigLembrete({ id: "treino", ligado: true, hora: "" });
    expect((await lerConfigLembretes()).porTipo.treino).toEqual({ ligado: true });
    expect(await db.lembretes.get("treino")).toEqual({ id: "treino", ligado: true, hora: "" });
  });

  it("intervalo apagado volta ao do padrão; 'geral' desliga tudo", async () => {
    await salvarConfigLembrete({ id: "beber", ligado: true });
    expect((await lerConfigLembretes()).porTipo.beber).toEqual({ ligado: true, intervaloMin: P.padrao.porTipo.beber.intervaloMin });
    await salvarConfigLembrete({ id: "geral", ligado: false });
    expect((await lerConfigLembretes()).geral).toBe(false);
  });

  it("salvar recusa a forma que o backup recusaria, e não grava", async () => {
    const tortas = [
      { id: "lida", ligado: true },
      { id: "pausa", ligado: "sim" },
      { id: "manha", ligado: true, hora: "6h" },
      { id: "pausa", ligado: true, intervaloMin: Number.NaN },
    ] as unknown as ConfigLembrete[];
    for (const c of tortas) await expect(salvarConfigLembrete(c)).rejects.toThrow();
    expect(await db.lembretes.count()).toBe(0);
  });

  it("linha torta já no banco não entra na mesclagem", async () => {
    await db.lembretes.bulkPut([
      { id: "lida", ligado: true } as never,
      { id: "manha", ligado: "não" } as never,
      { id: "medir", ligado: false, hora: "99:99" } as never,
    ]);
    expect(await lerConfigLembretes()).toEqual(PADRAO_LEMBRETES);
  });
});

describe("carregarEstado", () => {
  it("adiada: proximoMedir.data é a do adiamento", async () => {
    await adiar("2026-12-23", "2026-12-23");
    expect((await carregarEstado(em(new Date(2026, 11, 23, 10, 0)))).proximoMedir).toEqual({ tipo: "pesagem", data: "2026-12-24" });
  });

  it("pesagem pulada: proximoMedir é a próxima medição", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await pularPesagem("2026-12-23");
    expect((await carregarEstado(em(new Date(2026, 11, 24, 10, 0)))).proximoMedir).toEqual({ tipo: "pesagem", data: "2026-12-30" });
  });

  it("às 03:00 o dia de medir ainda é o anterior (hojeDeMedir); às 05:00 já é o novo", async () => {
    await adiar("2026-12-23", "2026-12-23"); // adiada até 24
    // 03:00 do dia 24: ainda é o dia 23 de medir, antes do fim do adiamento → a data do adiamento.
    expect((await carregarEstado(em(new Date(2026, 11, 24, 3, 0)))).proximoMedir).toEqual({ tipo: "pesagem", data: "2026-12-24" });
    // 05:00 do dia 24: o adiamento acabou, o ciclo do dia 23 está pendente.
    expect((await carregarEstado(em(new Date(2026, 11, 24, 5, 0)))).proximoMedir).toEqual({ tipo: "pesagem", data: "2026-12-23" });
  });

  it("com o banco falhando no medir, proximoMedir é null (sem lembrete de medir, nunca um palpite)", async () => {
    falhar.medir = true;
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await carregarEstado(em(new Date(2026, 11, 23, 10, 0)))).proximoMedir).toBeNull();
    expect(erro).toHaveBeenCalled();
  });

  it("feitos de hoje e da noite: 00:30 ainda é a noite anterior", async () => {
    await marcar("alongar-cedo", "2026-12-17");
    await marcar("tela-desligada", "2026-12-16");
    const e = await carregarEstado(em(new Date(2026, 11, 17, 0, 30)));
    expect([...e.feitosHoje]).toEqual(["alongar-cedo"]);
    expect([...e.feitosNaNoite]).toEqual(["tela-desligada"]);
  });

  it("fase atual do estado (padrão do perfil) e treino só com sessão concluída hoje", async () => {
    const agora = em(new Date(2026, 11, 16, 18, 0));
    expect((await carregarEstado(agora)).faseAtual).toBe(PERFIL.faseInicial);
    await gravarEstado("faseAtual", "etapa-quatro");
    const id = await criarSessao("treino-x", "2026-12-16", PERFIL.academias.padrao, agora.getTime());
    let e = await carregarEstado(agora);
    expect(e.faseAtual).toBe("etapa-quatro");
    expect(e.treinouHoje).toBe(false); // rascunho não conta
    await concluirSessao(id, agora.getTime());
    e = await carregarEstado(agora);
    expect(e.treinouHoje).toBe(true);
    expect((await carregarEstado(em(new Date(2026, 11, 17, 18, 0)))).treinouHoje).toBe(false);
  });

  it("a rampa vem de lerRampaDoSono e nunca é gravada aqui", async () => {
    // A noite já no banco sem passar por `marcar` (que começaria a rampa): só o que o carregarEstado faz conta aqui.
    const luz = PERFIL.sono!.itemLuz;
    await db.marcacoes.put({ id: `${luz}@2026-12-15`, itemId: luz, data: "2026-12-15" });
    const e = await carregarEstado(em(new Date(2026, 11, 16, 10, 0)));
    expect(e.rampa).toEqual({ inicio: null, noites: ["2026-12-15"] });
    expect(await lerEstado(CHAVE_INICIO_RAMPA, "ausente")).toBe("ausente");
  });
});

describe("lembretes no backup", () => {
  it("lembretes vão e voltam no backup sem deixadas, com o rótulo 'Lembretes' (inclusive hora \"\")", async () => {
    await salvarConfigLembrete({ id: "geral", ligado: true });
    await salvarConfigLembrete({ id: "pausa", ligado: true, intervaloMin: 60 });
    await salvarConfigLembrete({ id: "treino", ligado: true, hora: "" });
    await salvarConfigLembrete({ id: "manha", ligado: false, hora: "07:10" });
    const antes = await db.lembretes.toArray();
    const { blob, deixadas } = await gerarArquivoDeBackup("2026-12-20", "segredo1");
    expect(deixadas).toEqual([]);
    db.close();
    await db.delete();
    await db.open();
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    const resumo = await resumirSubstituicao(c);
    expect(resumo.linhas).toContainEqual({ tabela: "lembretes", rotulo: "Lembretes", noBackup: 4, aqui: 0, descartadas: 0 });
    await restaurarBackup(c);
    expect(await db.lembretes.toArray()).toEqual(antes);
    expect((await lerConfigLembretes()).porTipo.manha).toEqual({ ligado: false, hora: "07:10" });
  });

  it("LINHA_VALIDA de lembretes aceita 'geral' e todo TIPOS_LEMBRETE importado, recusa outro id (G6)", async () => {
    for (const id of ["geral", ...TIPOS_LEMBRETE] as const) await db.lembretes.put({ id, ligado: true });
    await db.lembretes.bulkPut([
      { id: "lida", ligado: true } as never,
      { id: "pausa-extra", ligado: true } as never,
    ]);
    const { blob, deixadas } = await gerarArquivoDeBackup("2026-12-20", "segredo1");
    expect(deixadas).toEqual([{ tabela: "lembretes", rotulo: "Lembretes", n: 2 }]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect((c.tabelas.lembretes as { id: string }[]).map((l) => l.id).sort()).toEqual(["geral", ...TIPOS_LEMBRETE].sort());
  });

  it("forma torta (ligado não booleano, hora fora de HH:MM, intervalo não numérico) fica fora do arquivo", async () => {
    await db.lembretes.bulkPut([
      { id: "manha", ligado: "sim" } as never,
      { id: "medir", ligado: true, hora: "6:10" } as never,
      { id: "pausa", ligado: true, intervaloMin: "60" } as never,
    ]);
    const { deixadas } = await gerarArquivoDeBackup("2026-12-20", "segredo1");
    expect(deixadas).toEqual([{ tabela: "lembretes", rotulo: "Lembretes", n: 3 }]);
  });
});
