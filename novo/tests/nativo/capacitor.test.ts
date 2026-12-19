import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PERFIL } from "@perfil";

// E6, Task 23: o adaptador Capacitor (local-notifications 8.3.1, o do APK v2), com plugin falso. Review Focus 5
// (sem duplicar) e 6 (canal `lembretes` criado antes do primeiro schedule, e todo lembrete nele); G37 (o teste
// sobrevive a um reagendar); G45 (canal de importância alta, visibilidade privada).

const nativo = vi.hoisted(() => ({ ligado: false }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => nativo.ligado } }));
const plugin = vi.hoisted(() => ({
  createChannel: vi.fn(async () => {}),
  checkPermissions: vi.fn(async () => ({ display: "granted" })),
  requestPermissions: vi.fn(async () => ({ display: "granted" })),
  checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: "granted" })),
  changeExactNotificationSetting: vi.fn(async () => ({ exact_alarm: "granted" })),
  getPending: vi.fn(async () => ({ notifications: [] as { id: number }[] })),
  cancel: vi.fn(async () => {}),
  schedule: vi.fn(async () => ({})),
  addListener: vi.fn(async () => ({ remove: async () => {} })),
}));
vi.mock("@capacitor/local-notifications", () => ({ LocalNotifications: plugin }));

import { db } from "@/dados/banco";
import { salvarConfigLembrete } from "@/dados/lembretes";
import {
  CANAL_LEMBRETES, ID_TESTE, agendarNativo, ativarLembretes, estadoPermissao, prepararCanal, testarLembrete, type PluginNotificacoes,
} from "@/nativo/capacitor";
import { TEXTO_TESTE } from "@/nativo/textos";
import { reagendarLembretes } from "@/nativo/useLembretes";
import type { Lembrete } from "@/nativo/tipos";

type Agendada = { id: number; title: string; body: string; channelId?: string; smallIcon?: string; isExactNotification?: boolean; schedule: { at: Date; allowWhileIdle: boolean }; extra: { rota: string } };

function falso(o: { pendentes?: number[]; exato?: string; display?: string; canalFalha?: boolean } = {}) {
  const ordem: string[] = [];
  const p = {
    createChannel: vi.fn(async (_c: unknown) => {
      ordem.push("createChannel");
      if (o.canalFalha) throw new Error("sem canal");
    }),
    checkPermissions: vi.fn(async () => ({ display: o.display ?? "granted" })),
    requestPermissions: vi.fn(async () => ({ display: o.display ?? "granted" })),
    checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: o.exato ?? "granted" })),
    changeExactNotificationSetting: vi.fn(async () => ({ exact_alarm: "granted" })),
    getPending: vi.fn(async () => ({ notifications: (o.pendentes ?? []).map((id) => ({ id })) })),
    cancel: vi.fn(async (_x: { notifications: { id: number }[] }) => {
      ordem.push("cancel");
    }),
    schedule: vi.fn(async (_x: { notifications: Agendada[] }) => {
      ordem.push("schedule");
      return {};
    }),
  };
  return { p: p as typeof p & PluginNotificacoes, ordem };
}

const agendadas = (p: ReturnType<typeof falso>["p"]) => p.schedule.mock.calls.flatMap((c) => c[0].notifications);

const QUANDO = new Date(2026, 11, 16, 6, 40);
const L = (id: number, rota = "/item/x", quando = QUANDO): Lembrete => ({ id, quando, titulo: "Título", corpo: "Corpo", rota, dia: "2026-12-16" });

beforeEach(async () => {
  nativo.ligado = false;
  for (const f of Object.values(plugin)) f.mockClear();
  await db.lembretes.clear();
});
afterEach(() => vi.useRealTimers());

describe("canal 'lembretes'", () => {
  it("prepararCanal cria o canal com importância alta, visibilidade privada (G45), vibração e sem som próprio", async () => {
    const { p } = falso();
    expect(await prepararCanal(p)).toBe(true);
    expect(p.createChannel).toHaveBeenCalledWith({
      id: "lembretes", name: "Lembretes", description: "Lembretes da rotina", importance: 4, visibility: 0, vibration: true,
    });
    expect(CANAL_LEMBRETES).toBe("lembretes");
  });

  it("agendarNativo cria o canal 'lembretes' (importance 4) antes do schedule, e todo lembrete leva channelId 'lembretes'", async () => {
    const { p, ordem } = falso();
    await agendarNativo([L(101), L(102), L(103)], p);
    expect(ordem.indexOf("createChannel")).toBeGreaterThanOrEqual(0);
    expect(ordem.indexOf("createChannel")).toBeLessThan(ordem.indexOf("schedule"));
    expect(agendadas(p).map((n) => n.channelId)).toEqual(["lembretes", "lembretes", "lembretes"]);
    expect(agendadas(p).every((n) => n.smallIcon === "ic_stat_treino")).toBe(true);
  });

  it("createChannel falhando não impede o agendamento (cai no canal padrão do plugin)", async () => {
    const { p } = falso({ canalFalha: true });
    await agendarNativo([L(101)], p);
    expect(p.schedule).toHaveBeenCalledTimes(1);
    expect(agendadas(p)[0]).not.toHaveProperty("channelId");
  });
});

describe("agendarNativo", () => {
  it("agendarNativo cancela pendentes antes de agendar e não usa exato sem permissão", async () => {
    const { p, ordem } = falso({ pendentes: [1, 2], exato: "denied" });
    await agendarNativo([L(101, "/medir")], p);
    expect(p.cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }, { id: 2 }] });
    expect(ordem.indexOf("cancel")).toBeLessThan(ordem.indexOf("schedule"));
    expect(agendadas(p)).toEqual([
      expect.objectContaining({
        id: 101, title: "Título", body: "Corpo", isExactNotification: false, schedule: { at: QUANDO, allowWhileIdle: true }, extra: { rota: "/medir" },
      }),
    ]);
  });

  it("com o alarme exato permitido, agenda exato", async () => {
    const { p } = falso();
    await agendarNativo([L(101)], p);
    expect(agendadas(p)[0].isExactNotification).toBe(true);
  });

  it("agendarNativo com lista vazia só cancela", async () => {
    const { p } = falso({ pendentes: [7] });
    await agendarNativo([], p);
    expect(p.cancel).toHaveBeenCalledWith({ notifications: [{ id: 7 }] });
    expect(p.schedule).not.toHaveBeenCalled();
  });

  it("sem pendentes não chama cancel", async () => {
    const { p } = falso();
    await agendarNativo([], p);
    expect(p.cancel).not.toHaveBeenCalled();
  });

  it("nenhum id duplicado: o mesmo id duas vezes vira uma notificação", async () => {
    const { p } = falso();
    await agendarNativo([L(101), L(102), L(101)], p);
    const ids = agendadas(p).map((n) => n.id);
    expect(ids).toEqual([101, 102]);
  });

  it("sem permissão de notificação, cancela os pendentes, nada agenda e nada lança", async () => {
    const { p, ordem } = falso({ display: "denied", pendentes: [5, ID_TESTE] });
    await expect(agendarNativo([L(101)], p)).resolves.toBeUndefined();
    expect(p.cancel).toHaveBeenCalledWith({ notifications: [{ id: 5 }] });
    expect(ordem).not.toContain("schedule");
    expect(p.schedule).not.toHaveBeenCalled();
  });

  it("o teste agendado (ID_TESTE) sobrevive a um agendarNativo logo depois (G37)", async () => {
    const { p } = falso({ pendentes: [ID_TESTE, 3] });
    await agendarNativo([L(101)], p);
    expect(p.cancel).toHaveBeenCalledWith({ notifications: [{ id: 3 }] });
    const { p: q } = falso({ pendentes: [ID_TESTE] });
    await agendarNativo([], q);
    expect(q.cancel).not.toHaveBeenCalled();
  });

  it("o id do teste fica fora do esquema tipo·aammdd·seq (todos < 9·10^8)", () => {
    expect(ID_TESTE).toBe(999999999);
    expect(ID_TESTE).toBeLessThan(2 ** 31);
  });
});

describe("testarLembrete", () => {
  it("testarLembrete agenda uma notificação em 10 s no canal 'lembretes' com texto que passa no EXPOE", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 9, 0, 0));
    const { p, ordem } = falso();
    await testarLembrete(p);
    expect(ordem.indexOf("createChannel")).toBeLessThan(ordem.indexOf("schedule"));
    const [n] = agendadas(p);
    expect(n).toMatchObject({ id: ID_TESTE, title: "Teste do Treino", body: "Se tocou, está certo.", channelId: "lembretes" });
    expect(n.schedule.at.getTime()).toBe(new Date(2026, 11, 16, 9, 0, 10).getTime());
    expect(p.cancel).not.toHaveBeenCalled();
    expect([TEXTO_TESTE.titulo, TEXTO_TESTE.corpo].filter((t) => PERFIL.expoe(t))).toEqual([]);
  });

  it("sem permissão, o teste não agenda e não lança", async () => {
    const { p } = falso({ display: "denied" });
    await expect(testarLembrete(p)).resolves.toBeUndefined();
    expect(p.schedule).not.toHaveBeenCalled();
  });
});

describe("permissão", () => {
  it("estadoPermissao: sem notificação, sem alarme exato, ok", async () => {
    expect(await estadoPermissao(falso({ display: "denied" }).p)).toBe("sem-notificacao");
    expect(await estadoPermissao(falso({ exato: "denied" }).p)).toBe("sem-alarme-exato");
    expect(await estadoPermissao(falso().p)).toBe("ok");
  });

  it("ativarLembretes: pedido recusado não liga nada; aceito liga o geral", async () => {
    expect(await ativarLembretes(falso({ display: "denied" }).p)).toBe("sem-notificacao");
    expect(await db.lembretes.get("geral")).toBeUndefined();
    expect(await ativarLembretes(falso().p)).toBe("ok");
    expect(await db.lembretes.get("geral")).toEqual({ id: "geral", ligado: true });
  });

  it("plugin que lança (web, sem o nativo) vira 'sem-notificacao', sem derrubar", async () => {
    const { p } = falso();
    p.checkPermissions.mockRejectedValueOnce(new Error("not implemented"));
    expect(await estadoPermissao(p)).toBe("sem-notificacao");
  });
});

describe("reagendarLembretes", () => {
  it("reagendarLembretes fora do nativo não chama o plugin", async () => {
    nativo.ligado = false;
    await reagendarLembretes();
    for (const f of Object.values(plugin)) expect(f).not.toHaveBeenCalled();
  });

  it("no nativo, planeja com a config do banco e agenda tudo no canal 'lembretes'", async () => {
    nativo.ligado = true;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 16, 5, 0));
    await reagendarLembretes();
    expect(plugin.createChannel).toHaveBeenCalled();
    const ns = (plugin.schedule.mock.calls as unknown as [{ notifications: Agendada[] }][]).flatMap((c) => c[0].notifications);
    expect(ns.length).toBeGreaterThan(10);
    expect(ns.every((n) => n.channelId === "lembretes")).toBe(true);
    expect(new Set(ns.map((n) => n.id)).size).toBe(ns.length);
  });

  it("no nativo, com o geral desligado no banco, só cancela", async () => {
    nativo.ligado = true;
    plugin.getPending.mockResolvedValueOnce({ notifications: [{ id: 101 }] });
    await salvarConfigLembrete({ id: "geral", ligado: false });
    await reagendarLembretes();
    expect(plugin.cancel).toHaveBeenCalledWith({ notifications: [{ id: 101 }] });
    expect(plugin.schedule).not.toHaveBeenCalled();
  });
});
