import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../../src/dados/banco";
import { lerEstado } from "../../src/dados/estado";
import { iniciarSom, iniciarSomNoMaximo } from "../../src/dados/som";
import { SOM_PADRAO, definirPreferenciaSom, preferenciaSom } from "../../src/ui/som";

beforeEach(async () => {
  await Promise.all([db.marcacoes.clear(), db.declaracoes.clear(), db.estado.clear()]);
  localStorage.clear();
  vi.restoreAllMocks();
  definirPreferenciaSom({ ...SOM_PADRAO });
});

describe("iniciarSom", () => {
  it("migra {ligado:false, volume:0.3} do localStorage pro estado e apaga a chave antiga", async () => {
    localStorage.setItem("trein-novo:som", JSON.stringify({ ligado: false, volume: 0.3 }));
    await iniciarSom();
    expect(await lerEstado("som:ligado", true)).toBe(false);
    expect(await lerEstado("som:volume", 0.6)).toBe(0.3);
    expect(localStorage.getItem("trein-novo:som")).toBeNull();
    expect(preferenciaSom()).toEqual({ ligado: false, volume: 0.3 });
  });

  it("sem nada salvo deixa SOM_PADRAO", async () => {
    await iniciarSom();
    expect(preferenciaSom()).toEqual(SOM_PADRAO);
  });

  it("depois de iniciarSom, definirPreferenciaSom grava no estado e não no localStorage", async () => {
    await iniciarSom();
    definirPreferenciaSom({ ligado: false, volume: 0.2 });
    await vi.waitFor(async () => expect(await lerEstado("som:volume", 0.6)).toBe(0.2));
    expect(await lerEstado("som:ligado", true)).toBe(false);
    expect(localStorage.getItem("trein-novo:som")).toBeNull();
  });

  it("chave antiga malformada é apagada e fica o padrão", async () => {
    localStorage.setItem("trein-novo:som", "{quebrado");
    await iniciarSom();
    expect(localStorage.getItem("trein-novo:som")).toBeNull();
    expect(preferenciaSom()).toEqual(SOM_PADRAO);
    localStorage.setItem("trein-novo:som", JSON.stringify({ ligado: "sim", volume: 2 }));
    await iniciarSom();
    expect(localStorage.getItem("trein-novo:som")).toBeNull();
  });

  it("mudar a preferência grava ligado e volume juntos, numa gravação só", async () => {
    await iniciarSom();
    const bulk = vi.spyOn(db.estado, "bulkPut");
    const put = vi.spyOn(db.estado, "put");
    definirPreferenciaSom({ ligado: false, volume: 0.4 });
    await vi.waitFor(() => expect(bulk).toHaveBeenCalledTimes(1));
    expect(bulk.mock.calls[0][0]).toEqual([
      { chave: "som:ligado", valor: false },
      { chave: "som:volume", valor: 0.4 },
    ]);
    expect(put).not.toHaveBeenCalled();
  });

  it("com o banco falhando resolve e deixa SOM_PADRAO (A5)", async () => {
    vi.spyOn(db.estado, "get").mockRejectedValue(new Error("sem IndexedDB"));
    vi.spyOn(db.estado, "put").mockRejectedValue(new Error("sem IndexedDB"));
    vi.spyOn(db.estado, "bulkPut").mockRejectedValue(new Error("sem IndexedDB"));
    localStorage.setItem("trein-novo:som", JSON.stringify({ ligado: false, volume: 0.3 }));
    await expect(iniciarSom()).resolves.toBeUndefined();
    expect(localStorage.getItem("trein-novo:som")).not.toBeNull(); // gravação falhou: chave fica
  });

  it("banco travado (IndexedDB que nunca responde) não segura a abertura: resolve no teto", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(db.estado, "get").mockReturnValue(new Promise(() => {}) as never);
      let pronto = false;
      void iniciarSomNoMaximo(1500).then(() => {
        pronto = true;
      });
      await vi.advanceTimersByTimeAsync(1499);
      expect(pronto).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(pronto).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("com o banco respondendo, iniciarSomNoMaximo resolve sem esperar o teto e aplica a preferência", async () => {
    localStorage.setItem("trein-novo:som", JSON.stringify({ ligado: false, volume: 0.3 }));
    await iniciarSomNoMaximo(60_000);
    expect(preferenciaSom()).toEqual({ ligado: false, volume: 0.3 });
  });
});
