import { act, render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// E6, Task 23: o hook que mora no layout. No nativo, reagenda ao abrir, ao voltar pro app e quando o banco muda
// (debounce de 2 s), e o toque na notificação navega pra rota. G46: concluir /medir reagenda (fora do layout).

vi.mock("@/ui/som", () => ({ tocarSom: vi.fn() }));
const nativo = vi.hoisted(() => ({ ligado: true }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => nativo.ligado } }));
const ouvintes = vi.hoisted(() => ({ app: [] as ((e: { isActive: boolean }) => void)[], toque: [] as ((e: unknown) => void)[] }));
vi.mock("@capacitor/app", () => ({
  App: {
    addListener: vi.fn(async (_n: string, f: (e: { isActive: boolean }) => void) => {
      ouvintes.app.push(f);
      return { remove: async () => void ouvintes.app.splice(ouvintes.app.indexOf(f), 1) };
    }),
  },
}));
const plugin = vi.hoisted(() => ({
  createChannel: vi.fn(async () => {}),
  checkPermissions: vi.fn(async () => ({ display: "granted" })),
  checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: "granted" })),
  getPending: vi.fn(async () => ({ notifications: [] })),
  cancel: vi.fn(async () => {}),
  schedule: vi.fn(async () => ({})),
  addListener: vi.fn(async (_n: string, f: (e: unknown) => void) => {
    ouvintes.toque.push(f);
    return { remove: async () => void ouvintes.toque.splice(ouvintes.toque.indexOf(f), 1) };
  }),
}));
vi.mock("@capacitor/local-notifications", () => ({ LocalNotifications: plugin }));

import { db } from "@/dados/banco";
import { marcar } from "@/dados/marcacoes";
import { hojeISO } from "@/rotina/data";
import { reagendarLembretes, useLembretes } from "@/nativo/useLembretes";
import { Conclusao } from "@/telas/medir/Conclusao";

/** Deixa o banco falso (setImmediate), o liveQuery e o plugin andarem sem avançar o relógio do debounce. */
const esvaziar = async () => {
  for (let i = 0; i < 30; i++) {
    await act(async () => {
      await new Promise((r) => setImmediate(r));
      // Só o que já venceu (o Dexie agenda com setTimeout 0); o debounce de 2 s não anda.
      if (vi.isFakeTimers()) vi.advanceTimersByTime(0);
    });
  }
};

beforeEach(async () => {
  nativo.ligado = true;
  ouvintes.app.length = 0;
  ouvintes.toque.length = 0;
  for (const f of Object.values(plugin)) f.mockClear();
  await Promise.all([db.lembretes.clear(), db.marcacoes.clear(), db.estado.clear()]);
});
afterEach(() => vi.useRealTimers());

function Onde() {
  return <p data-testid="onde">{useLocation().pathname}</p>;
}

describe("useLembretes no nativo", () => {
  it("reagenda ao abrir (depois do debounce de 2 s), ao voltar pro app e quando uma marcação muda", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { unmount } = renderHook(() => useLembretes(), { wrapper: MemoryRouter });
    await esvaziar();
    expect(plugin.schedule).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(2000));
    await esvaziar();
    expect(plugin.schedule).toHaveBeenCalledTimes(1);

    act(() => ouvintes.app.forEach((f) => f({ isActive: true })));
    await act(async () => void vi.advanceTimersByTime(2000));
    await esvaziar();
    expect(plugin.schedule).toHaveBeenCalledTimes(2);

    await act(async () => void (await marcar("qualquer-item", hojeISO())));
    await esvaziar();
    await act(async () => void vi.advanceTimersByTime(2000));
    await esvaziar();
    expect(plugin.schedule).toHaveBeenCalledTimes(3);
    unmount();
    await esvaziar();
    expect(ouvintes.app).toHaveLength(0);
  });

  it("o toque na notificação navega pra extra.rota; rota fora do app é ignorada", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Gancho />
        <Onde />
      </MemoryRouter>,
    );
    await esvaziar();
    act(() => ouvintes.toque.forEach((f) => f({ actionId: "tap", notification: { extra: { rota: "/medir" } } })));
    expect(screen.getByTestId("onde")).toHaveTextContent("/medir");
    act(() => ouvintes.toque.forEach((f) => f({ actionId: "tap", notification: { extra: { rota: "https://outro.test" } } })));
    expect(screen.getByTestId("onde")).toHaveTextContent("/medir");
  });

  it("fora do nativo não ouve o app nem o plugin", async () => {
    nativo.ligado = false;
    renderHook(() => useLembretes(), { wrapper: MemoryRouter });
    await esvaziar();
    expect(ouvintes.app).toHaveLength(0);
    expect(plugin.addListener).not.toHaveBeenCalled();
  });
});

describe("reagendarLembretes (M4)", () => {
  it("duas chamadas seguidas não se cruzam: a segunda só lê os pendentes depois de a primeira agendar", async () => {
    const ordem: string[] = [];
    let soltar!: () => void;
    const segura = new Promise<void>((r) => (soltar = r));
    let n = 0;
    plugin.getPending.mockImplementation(async () => {
      const k = ++n;
      ordem.push(`pendentes-${k}`);
      if (k === 1) await segura; // a primeira demora no aparelho
      return { notifications: [] };
    });
    plugin.schedule.mockImplementation(async () => {
      ordem.push(`agenda-${n}`);
      return {};
    });
    try {
      const primeira = reagendarLembretes();
      const segunda = reagendarLembretes();
      await new Promise((r) => setTimeout(r, 0));
      for (let i = 0; i < 20 && !ordem.length; i++) await new Promise((r) => setImmediate(r));
      expect(ordem).toEqual(["pendentes-1"]);
      soltar();
      await Promise.all([primeira, segunda]);
      expect(ordem).toEqual(["pendentes-1", "agenda-1", "pendentes-2", "agenda-2"]);
    } finally {
      plugin.getPending.mockImplementation(async () => ({ notifications: [] }));
      plugin.schedule.mockImplementation(async () => ({}));
    }
  });

  it("uma chamada que falha não trava as seguintes", async () => {
    plugin.getPending.mockImplementationOnce(async () => {
      throw new Error("aparelho");
    });
    await expect(reagendarLembretes()).rejects.toThrow("aparelho");
    plugin.schedule.mockClear();
    await reagendarLembretes();
    expect(plugin.schedule).toHaveBeenCalledTimes(1);
  });
});

describe("useLembretes na web", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("confere os lembretes logo ao abrir (sem esperar o primeiro tick de 60 s), pelo registro do SW", async () => {
    nativo.ligado = false;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 6, 40, 20)); // a manhã do exemplo toca 06:40
    vi.stubGlobal("Notification", { permission: "granted" });
    const reg = { showNotification: vi.fn(async () => {}) };
    const sw = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { ready: Promise.resolve(reg) } });
    try {
      const { unmount } = renderHook(() => useLembretes(), { wrapper: MemoryRouter });
      await esvaziar();
      expect(reg.showNotification).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      if (sw) Object.defineProperty(navigator, "serviceWorker", sw);
      else delete (navigator as { serviceWorker?: unknown }).serviceWorker;
    }
  });
});

describe("useLembretes na web: tick atrasado (M3)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("quando o navegador atrasa o intervalo, o tick seguinte olha até o tick anterior e não perde o lembrete", async () => {
    nativo.ligado = false;
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date(2026, 11, 16, 6, 38, 0)); // abre antes da manhã do exemplo (06:40)
    vi.stubGlobal("Notification", { permission: "granted" });
    const reg = { showNotification: vi.fn(async () => {}) };
    const sw = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { ready: Promise.resolve(reg) } });
    try {
      const { unmount } = renderHook(() => useLembretes(), { wrapper: MemoryRouter });
      await esvaziar();
      expect(reg.showNotification).not.toHaveBeenCalled();
      // Aba em segundo plano: o intervalo de 60 s só volta a rodar 6 min depois do tick da abertura.
      vi.setSystemTime(new Date(2026, 11, 16, 6, 43, 0));
      await act(async () => {
        vi.advanceTimersByTime(60_000);
      });
      await esvaziar();
      expect(reg.showNotification).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      if (sw) Object.defineProperty(navigator, "serviceWorker", sw);
      else delete (navigator as { serviceWorker?: unknown }).serviceWorker;
    }
  });
});

function Gancho() {
  useLembretes();
  return null;
}

describe("G46: concluir /medir reagenda", () => {
  it("a conclusão de /medir chama o reagendar (o lembrete de medir some no dia)", async () => {
    render(
      <MemoryRouter initialEntries={["/medir"]}>
        <Conclusao ciclo="2026-12-23" inicio="2026-12-23" />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Medição concluída" });
    await esvaziar();
    expect(plugin.schedule).toHaveBeenCalled();
  });
});
