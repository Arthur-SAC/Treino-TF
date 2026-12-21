import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { db } from "../../src/dados/banco";
import {
  desmarcarComprado, gastoCuidadoNoMes, marcarComprado, marcarPulado, primeirasCompras, ultimasCompras, useCompradosDaSemana,
  usePuladosDaSemana,
} from "../../src/dados/compras";
import { CATALOGO } from "@/catalogo";
import { comprasDaSemana } from "@/lista/compras";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL } from "@perfil";

// Ids inventados (nada do conteúdo dela): "lentilha" é comida, "creme-x" e "oleo-y" são cuidado.
beforeEach(async () => {
  cleanup();
  vi.useRealTimers();
  db.close();
  await db.delete();
  await db.open();
});

describe("comprados", () => {
  it("marcar duas vezes grava um registro só, com a data de hoje e o valor", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 10));
    await marcarComprado("creme-x", "2026-W51", 35);
    await marcarComprado("creme-x", "2026-W51", 35);
    vi.useRealTimers();
    expect(await db.comprados.count()).toBe(1);
    expect(await db.comprados.get("creme-x@2026-W51")).toEqual({
      id: "creme-x@2026-W51", produto: "creme-x", semana: "2026-W51", em: "2026-12-18", valor: 35,
    });
  });

  it("desmarcar devolve a reposição ao estado anterior", async () => {
    await marcarComprado("creme-x", "2026-W45", 35);
    await marcarComprado("creme-x", "2026-W51", 35);
    await desmarcarComprado("creme-x", "2026-W51");
    expect(await ultimasCompras()).toEqual({ "creme-x": "2026-W45" });
  });

  it("desmarcar o que não existe não lança", async () =>
    await expect(desmarcarComprado("creme-x", "2026-W51")).resolves.toBeUndefined());

  it("ultimasCompras traz a maior semana por produto, atravessando o ano", async () => {
    await marcarComprado("creme-x", "2026-W53", 35);
    await marcarComprado("creme-x", "2027-W02", 35);
    await marcarComprado("creme-x", "2026-W10", 35);
    await marcarComprado("lentilha", "2026-W51", 12);
    expect(await ultimasCompras()).toEqual({ "creme-x": "2027-W02", lentilha: "2026-W51" });
  });

  it("gasto do mês conta pela segunda-feira da semana", async () => {
    await marcarComprado("creme-x", "2026-W53", 35); // segunda 28/12
    expect(await gastoCuidadoNoMes("2026-12", () => true)).toBe(35);
    expect(await gastoCuidadoNoMes("2027-01", () => true)).toBe(0);
  });

  it("gasto do mês soma só o que é cuidado", async () => {
    await marcarComprado("creme-x", "2026-W50", 35);
    await marcarComprado("oleo-y", "2026-W51", 12.5);
    await marcarComprado("lentilha", "2026-W51", 9);
    expect(await gastoCuidadoNoMes("2026-12", (p) => p !== "lentilha")).toBe(47.5);
  });
});

describe("useCompradosDaSemana", () => {
  it("undefined enquanto carrega, depois os produtos da semana pedida, e reage a marcar e desmarcar", async () => {
    await marcarComprado("lentilha", "2026-W50", 9);
    const { result } = renderHook(() => useCompradosDaSemana("2026-W51"));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeDefined());
    expect(result.current!.size).toBe(0);
    await act(async () => {
      await marcarComprado("creme-x", "2026-W51", 35);
    });
    await waitFor(() => expect([...result.current!]).toEqual(["creme-x"]));
    await act(async () => {
      await desmarcarComprado("creme-x", "2026-W51");
    });
    await waitFor(() => expect(result.current!.size).toBe(0));
  });

  it("na virada da semana não mostra os comprados da anterior: volta a carregar", async () => {
    await marcarComprado("creme-x", "2026-W51", 35);
    const { result, rerender } = renderHook(({ s }) => useCompradosDaSemana(s), { initialProps: { s: "2026-W51" } });
    await waitFor(() => expect(result.current?.has("creme-x")).toBe(true));
    rerender({ s: "2026-W52" });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeDefined());
    expect(result.current!.size).toBe(0);
  });

  it("a identidade só muda quando o conteúdo muda", async () => {
    await marcarComprado("creme-x", "2026-W51", 35);
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useCompradosDaSemana("2026-W51");
    });
    await waitFor(() => expect(result.current?.has("creme-x")).toBe(true));
    const antes = result.current;
    const rendersAntes = renders;
    // Regrava o mesmo registro da semana observada com outro valor e outra data: o liveQuery reexecuta (a
    // consulta devolve um objeto novo e o hook renderiza de novo), mas o conjunto de produtos é o mesmo.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 19, 10));
    await act(async () => {
      await marcarComprado("creme-x", "2026-W51", 40);
    });
    vi.useRealTimers();
    expect(await db.comprados.get("creme-x@2026-W51")).toMatchObject({ valor: 40, em: "2026-12-19" });
    await waitFor(() => expect(renders).toBeGreaterThan(rendersAntes));
    expect(result.current).toBe(antes);
  });
});

describe("desmarcar e repor, ponta a ponta (catálogo de exemplo)", () => {
  const fase = PERFIL.faseInicial;
  const pede = async (semana: string) =>
    comprasDaSemana(CATALOGO, fase, semana, { ancora: ANCORA_PADRAO, ultimaCompra: await ultimasCompras() }).some((i) => i.produto === "locao");

  it("marcar um produto com duraDias e desmarcar devolve o pedido na W51 e na W52", async () => {
    const locao = CATALOGO.produtos.find((p) => p.id === "locao")!;
    expect(locao.duraDias).toBeGreaterThan(7); // dura mais que uma semana: comprado na W51, a W52 não pede
    expect(await pede("2026-W51")).toBe(true);
    await marcarComprado("locao", "2026-W51", locao.precoRef);
    expect(await pede("2026-W51")).toBe(true); // a semana em que comprou continua mostrando (pra desmarcar)
    expect(await pede("2026-W52")).toBe(false);
    await desmarcarComprado("locao", "2026-W51");
    expect(await ultimasCompras()).toEqual({});
    expect(await pede("2026-W51")).toBe(true);
    expect(await pede("2026-W52")).toBe(true);
  });
});

describe("banco", () => {
  it("o banco está na versão 4 ou depois e as tabelas da E2–E5 continuam lá", () => {
    // G38: versões novas (E6 = 5) só acrescentam; este teste é da E5 e não fixa a última.
    expect(db.verno).toBeGreaterThanOrEqual(4);
    expect(db.tables.map((t) => t.name)).toEqual(
      expect.arrayContaining(["comprados", "declaracoes", "estado", "fotos", "imagensMural", "marcacoes", "medicoes", "series", "sessoes"]),
    );
  });
});

// Fila de compra (correção do objetivo, 2026-12-21): "não quero" grava o produto como pulado na semana. Conta como
// comprado pra fila (libera os seguintes no mês que vem), não custa nada na verba e desfaz como um check.
describe("pular um produto da fila", () => {
  // Rodada final (2026-12-21): o pulado saiu das últimas compras. Contado ali, a reposição (`duraDias`) escondia o
  // produto como se tivesse sido comprado (o perfume de dia sumia por 4 meses).
  it("pulado entra só nas primeiras compras (a fila), com valor 0 e marcado como pulado; nas últimas, não", async () => {
    await marcarPulado("creme-x", "2026-W48");
    expect(await db.comprados.get("creme-x@2026-W48")).toMatchObject({ produto: "creme-x", semana: "2026-W48", valor: 0, pulado: true });
    expect(await ultimasCompras()).toEqual({});
    expect(await primeirasCompras()).toEqual({ "creme-x": "2026-W48" });
    expect(await gastoCuidadoNoMes("2026-11", () => true)).toBe(0);
  });

  it("comprado e depois pulado: a última compra é a de verdade, e a reposição corre dela", async () => {
    await marcarComprado("locao", "2026-W40", 20);
    await marcarPulado("locao", "2026-W48");
    expect(await ultimasCompras()).toEqual({ locao: "2026-W40" });
    expect(await primeirasCompras()).toEqual({ locao: "2026-W40" });
  });

  it("pular um produto com reposição não o esconde: na semana seguinte ele volta à Compras", async () => {
    const compras = async (semana: string) =>
      comprasDaSemana(CATALOGO, "etapa-um", semana, { ancora: ANCORA_PADRAO, ultimaCompra: await ultimasCompras(), primeiraCompra: await primeirasCompras() }).map((i) => i.produto);
    expect(CATALOGO.produtos.find((p) => p.id === "locao")!.duraDias).toBeGreaterThan(7);
    await marcarPulado("locao", "2026-W48");
    expect(await compras("2026-W48")).toContain("locao"); // na semana do pulo, a linha fica (pulada)
    expect(await compras("2026-W49")).toContain("locao");
  });

  it("primeiras compras: a semana mais antiga de cada produto", async () => {
    await marcarComprado("creme-x", "2026-W51", 35);
    await marcarComprado("creme-x", "2026-W45", 35);
    expect(await primeirasCompras()).toEqual({ "creme-x": "2026-W45" });
  });

  it("na Compras de exemplo, pular libera o seguinte da fila no mês seguinte; desfazer volta a travar", async () => {
    const c = structuredClone(CATALOGO);
    c.produtos.find((p) => p.id === "esfoliante")!.depoisDe = ["locao"];
    const compras = async (semana: string) =>
      comprasDaSemana(c, "etapa-um", semana, { ancora: ANCORA_PADRAO, ultimaCompra: await ultimasCompras(), primeiraCompra: await primeirasCompras() }).map((i) => i.produto);
    expect(await compras("2026-W51")).not.toContain("esfoliante");
    await marcarPulado("locao", "2026-W48");
    expect(await compras("2026-W51")).toContain("esfoliante");
    await desmarcarComprado("locao", "2026-W48");
    expect(await compras("2026-W51")).not.toContain("esfoliante");
  });

  it("usePuladosDaSemana: só os pulados da semana", async () => {
    await marcarPulado("creme-x", "2026-W51");
    await marcarComprado("oleo-y", "2026-W51", 20);
    await marcarPulado("creme-x", "2026-W50");
    const { result } = renderHook(() => usePuladosDaSemana("2026-W51"));
    await waitFor(() => expect(result.current && [...result.current]).toEqual(["creme-x"]));
  });
});

