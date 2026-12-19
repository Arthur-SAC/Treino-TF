import { beforeEach, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "@/dados/banco";
import { gravarEstado, gravarEstadoSeAusente, lerEstado } from "@/dados/estado";
import { lerDatasMarcadas, marcar } from "@/dados/marcacoes";
import { CHAVE_INICIO_RAMPA, garantirInicioRampa, lerRampaDoSono } from "@/dados/sono";

// E6, Tasks 11c/14c (revisão): a rampa do sono lida e gravada só por dados/, a mesma leitura pro bloco e pro
// planejador da Task 23.
const LUZ = PERFIL.sono!.itemLuz;

beforeEach(async () => {
  await Promise.all([db.estado.clear(), db.marcacoes.clear()]);
});

describe("gravarEstadoSeAusente", () => {
  it("grava só quando não há registro e devolve se gravou", async () => {
    expect(await gravarEstadoSeAusente("x", 1)).toBe(true);
    expect(await gravarEstadoSeAusente("x", 2)).toBe(false);
    expect(await lerEstado("x", 0)).toBe(1);
  });

  it("com `valido`, um valor que não passa conta como ausente", async () => {
    await gravarEstado("x", "lixo");
    expect(await gravarEstadoSeAusente("x", 5, (v) => typeof v === "number")).toBe(true);
    expect(await lerEstado("x", 0)).toBe(5);
    expect(await gravarEstadoSeAusente("x", 6, (v) => typeof v === "number")).toBe(false);
    expect(await lerEstado("x", 0)).toBe(5);
  });
});

describe("lerDatasMarcadas", () => {
  it("as datas em que o item foi marcado, só desse item", async () => {
    await marcar(LUZ, "2026-12-14");
    await marcar(LUZ, "2026-12-15");
    await marcar("manha", "2026-12-16");
    expect([...(await lerDatasMarcadas(LUZ))].sort()).toEqual(["2026-12-14", "2026-12-15"]);
  });
});

describe("rampa do sono", () => {
  it("nunca aberto: início ausente e o planejador lê sem gravar", async () => {
    // A noite já no banco sem passar por `marcar` (um backup restaurado, por exemplo).
    await db.marcacoes.put({ id: `${LUZ}@2026-12-14`, itemId: LUZ, data: "2026-12-14" });
    expect(await lerRampaDoSono()).toEqual({ inicio: null, noites: ["2026-12-14"] });
    expect(await lerEstado<unknown>(CHAVE_INICIO_RAMPA, null)).toBeNull();
  });

  it("marcar o item de luz pela primeira vez começa a rampa (mesmo sem abrir o bloco), e não troca depois", async () => {
    await marcar("manha", "2026-12-13");
    expect((await lerRampaDoSono()).inicio).toBeNull();
    await marcar(LUZ, "2026-12-14");
    expect((await lerRampaDoSono()).inicio).toBe("2026-12-14");
    await marcar(LUZ, "2026-12-15");
    expect((await lerRampaDoSono()).inicio).toBe("2026-12-14");
  });

  it("garantirInicioRampa grava uma vez e não troca depois", async () => {
    await garantirInicioRampa("2026-12-14");
    await garantirInicioRampa("2026-12-20");
    expect((await lerRampaDoSono()).inicio).toBe("2026-12-14");
  });

  it("início gravado inválido é lido como ausente e regravado na próxima abertura", async () => {
    for (const lixo of ["ontem", "2026-12-1", 20261214, null]) {
      await gravarEstado(CHAVE_INICIO_RAMPA, lixo);
      expect((await lerRampaDoSono()).inicio).toBeNull();
      await garantirInicioRampa("2026-12-16");
      expect((await lerRampaDoSono()).inicio).toBe("2026-12-16");
    }
  });
});
