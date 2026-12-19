import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// E6, Task 23: o adaptador web. No Chrome do Android `new Notification()` lança TypeError (Review Focus 1): o
// lembrete web só usa `registration.showNotification`, e nada aqui derruba o app. O SW (sw-lembretes.js) abre ou
// foca a rota sob o escopo do próprio registro, nunca uma base fixa (G36).

vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false } }));

import { db } from "@/dados/banco";
import { salvarConfigLembrete } from "@/dados/lembretes";
import { dispararWeb, JANELA_MAX_WEB_MS, JANELA_WEB_MS, janelaDoTick } from "@/nativo/web";
import { verificarWeb } from "@/nativo/useLembretes";
import type { Lembrete } from "@/nativo/tipos";

const AGORA = new Date(2026, 11, 16, 10, 0, 30);
const L = (id: number, quando: Date, rota = "/item/x"): Lembrete => ({ id, quando, titulo: `T${id}`, corpo: `C${id}`, rota, dia: "2026-12-16" });
const seg = (s: number) => new Date(AGORA.getTime() + s * 1000);

function registro(falha?: "sincrono" | "assincrono") {
  return {
    showNotification: vi.fn((_t: string, _o?: NotificationOptions): Promise<void> => {
      if (falha === "sincrono") throw new TypeError("sem permissão");
      return falha === "assincrono" ? Promise.reject(new TypeError("sem permissão")) : Promise.resolve();
    }),
  };
}

class NotificacaoQueLanca {
  static permission: NotificationPermission = "granted";
  constructor() {
    throw new TypeError("Failed to construct 'Notification': Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.");
  }
}

beforeEach(() => vi.stubGlobal("Notification", NotificacaoQueLanca));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("dispararWeb", () => {
  it("dispararWeb usa reg.showNotification, nunca new Notification", () => {
    const reg = registro();
    const ids = dispararWeb([L(1, seg(-10), "/medir")], AGORA, new Set(), reg);
    expect(ids).toEqual([1]);
    expect(reg.showNotification).toHaveBeenCalledWith("T1", {
      body: "C1", icon: `${import.meta.env.BASE_URL}icons/icone-192.png`, tag: "1", data: { rota: "/medir" },
    });
  });

  it("dispararWeb não repete id já disparado e ignora vencidos há mais de 60 s", () => {
    const reg = registro();
    const lista = [L(1, seg(-10)), L(2, seg(-61)), L(3, seg(-59)), L(4, seg(5))];
    expect(dispararWeb(lista, AGORA, new Set([3]), reg)).toEqual([1]);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
  });

  it("dispararWeb sem registration não lança e devolve []", () => {
    expect(dispararWeb([L(1, seg(-10))], AGORA, new Set(), null)).toEqual([]);
  });

  it("showNotification que lança ou rejeita não derruba e não conta como disparado", async () => {
    expect(dispararWeb([L(1, seg(-10))], AGORA, new Set(), registro("sincrono"))).toEqual([]);
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(dispararWeb([L(2, seg(-10))], AGORA, new Set(), registro("assincrono"))).toEqual([2]);
    await new Promise((r) => setTimeout(r, 0));
    expect(erro).toHaveBeenCalled();
  });
});

describe("janelaDoTick (M3: o tick atrasado olha até o tick anterior)", () => {
  const T = AGORA.getTime();
  it("sem tick anterior, o minuto de sempre", () => expect(janelaDoTick(T, null)).toBe(JANELA_WEB_MS));
  it("com tick anterior, olha até ele (o navegador atrasou o intervalo)", () => {
    expect(janelaDoTick(T, T - 3 * 60_000)).toBe(3 * 60_000);
  });
  it("nunca menos que o minuto (relógio que volta, tick adiantado) nem mais que o teto", () => {
    expect(janelaDoTick(T, T - 10_000)).toBe(JANELA_WEB_MS);
    expect(janelaDoTick(T, T + 60_000)).toBe(JANELA_WEB_MS);
    expect(janelaDoTick(T, T - 2 * 3_600_000)).toBe(JANELA_MAX_WEB_MS);
  });
  it("dispararWeb com janela maior pega o que venceu entre os dois ticks", () => {
    const reg = registro();
    const lista = [L(1, seg(-4 * 60)), L(2, seg(-6 * 60))];
    expect(dispararWeb(lista, AGORA, new Set(), reg, 5 * 60_000)).toEqual([1]);
  });
});

describe("verificarWeb (o tick de 60 s)", () => {
  beforeEach(async () => {
    await Promise.all([db.lembretes.clear(), db.marcacoes.clear(), db.estado.clear()]);
  });

  it("com permissão e o geral ligado, dispara o que venceu no último minuto pelo registro do SW", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // A manhã do exemplo toca 06:40; o tick das 06:40:20 pega.
    vi.setSystemTime(new Date(2026, 11, 16, 6, 40, 20));
    const reg = registro();
    const ja = new Set<number>();
    const ids = await verificarWeb(reg, ja);
    expect(ids).toHaveLength(1);
    expect(reg.showNotification).toHaveBeenCalledTimes(1);
    expect(reg.showNotification.mock.calls[0][1]).toMatchObject({ data: { rota: expect.stringMatching(/^\/item\//) } });
    for (const id of ids) ja.add(id);
    vi.setSystemTime(new Date(2026, 11, 16, 6, 40, 50));
    expect(await verificarWeb(reg, ja)).toEqual([]);
  });

  it("com a janela do tick atrasado, pega o lembrete de minutos atrás", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 6, 44, 0)); // a manhã (06:40) venceu há 4 min
    const reg = registro();
    expect(await verificarWeb(reg, new Set())).toEqual([]);
    expect(await verificarWeb(reg, new Set(), 5 * 60_000)).toHaveLength(1);
  });

  it("sem permissão ou com o geral desligado, não dispara nada", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 6, 40, 20));
    const reg = registro();
    NotificacaoQueLanca.permission = "default";
    expect(await verificarWeb(reg, new Set())).toEqual([]);
    NotificacaoQueLanca.permission = "granted";
    await salvarConfigLembrete({ id: "geral", ligado: false });
    expect(await verificarWeb(reg, new Set())).toEqual([]);
    expect(reg.showNotification).not.toHaveBeenCalled();
  });

  it("sem a API de Notification (navegador velho), não lança", async () => {
    vi.stubGlobal("Notification", undefined);
    await expect(verificarWeb(registro(), new Set())).resolves.toEqual([]);
  });
});

describe("sw-lembretes.js", () => {
  const arquivo = path.resolve(__dirname, "../../publico-motor/sw-lembretes.js");
  const codigo = readFileSync(arquivo, "utf8");

  function sw(janelas: { url: string; focus: ReturnType<typeof vi.fn>; navigate?: ReturnType<typeof vi.fn> }[] = []) {
    const ouvintes: Record<string, (e: unknown) => void> = {};
    const self = {
      addEventListener: (tipo: string, f: (e: unknown) => void) => (ouvintes[tipo] = f),
      registration: { scope: "https://exemplo.test/base/novo/" },
      clients: { matchAll: vi.fn(async () => janelas), openWindow: vi.fn(async () => null) },
    };
    new Function("self", codigo)(self);
    const clicar = async (data: unknown) => {
      const promessas: Promise<unknown>[] = [];
      const fechar = vi.fn();
      ouvintes.notificationclick({ notification: { data, close: fechar }, waitUntil: (p: Promise<unknown>) => promessas.push(p) });
      await Promise.all(promessas);
      return fechar;
    };
    return { self, clicar };
  }

  it("sw-lembretes.js trata notificationclick abrindo/focando data.rota sob self.registration.scope (nunca base fixa; G36)", () => {
    expect(codigo).toContain('addEventListener("notificationclick"');
    expect(codigo).toContain("clients.openWindow");
    expect(codigo).toContain("registration.scope");
    expect(codigo).not.toContain("/Treino-TF/");
  });

  it("sem janela aberta, abre a rota sob o escopo e fecha a notificação", async () => {
    const { self, clicar } = sw();
    const fechar = await clicar({ rota: "/item/a" });
    expect(fechar).toHaveBeenCalled();
    expect(self.clients.openWindow).toHaveBeenCalledWith("https://exemplo.test/base/novo/item/a");
  });

  it("com o app aberto, foca a janela e navega pra rota, sem abrir outra", async () => {
    const janela = { url: "https://exemplo.test/base/novo/lista", focus: vi.fn(async () => janela), navigate: vi.fn(async () => janela) };
    const { self, clicar } = sw([janela]);
    await clicar({ rota: "/medir" });
    expect(janela.focus).toHaveBeenCalled();
    expect(janela.navigate).toHaveBeenCalledWith("https://exemplo.test/base/novo/medir");
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("rota ausente ou que tenta sair do escopo abre o início do app", async () => {
    const { self, clicar } = sw();
    await clicar(undefined);
    await clicar({ rota: "//outro.test/x" });
    await clicar({ rota: "https://outro.test/x" });
    for (const [url] of self.clients.openWindow.mock.calls as unknown as [string][]) expect(url.startsWith("https://exemplo.test/base/novo/")).toBe(true);
  });
});
