import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TipoSom } from "@/ui/som";

// AudioContext falso: conta contextos, osciladores e ganhos, e guarda cada valor de ganho programado.
class Param {
  value = 0;
  valores: number[] = [];
  setValueAtTime(v: number) {
    this.value = v;
    this.valores.push(v);
    return this;
  }
  linearRampToValueAtTime(v: number) {
    this.valores.push(v);
    return this;
  }
  exponentialRampToValueAtTime(v: number) {
    this.valores.push(v);
    return this;
  }
  cancelScheduledValues() {
    return this;
  }
}
class No {
  saidas: unknown[] = [];
  connect<T>(n: T): T {
    this.saidas.push(n);
    return n;
  }
  disconnect() {}
}
class Ganho extends No {
  gain = new Param();
}
class Oscilador extends No {
  type = "sine";
  frequency = new Param();
  inicio = -1;
  fim = -1;
  start(t = 0) {
    this.inicio = t;
  }
  stop(t = 0) {
    this.fim = t;
  }
}
class ContextoFalso {
  static criados: ContextoFalso[] = [];
  currentTime = 10;
  state = "running";
  destination = new No();
  osciladores: Oscilador[] = [];
  ganhos: Ganho[] = [];
  resume = vi.fn(() => {
    this.state = "running";
    return Promise.resolve();
  });
  constructor() {
    ContextoFalso.criados.push(this);
  }
  createOscillator() {
    const o = new Oscilador();
    this.osciladores.push(o);
    return o;
  }
  createGain() {
    const g = new Ganho();
    this.ganhos.push(g);
    return g;
  }
}

const TIPOS: TipoSom[] = ["check", "serie", "descanso-fim", "periodo", "nivel", "fase", "grande"];

async function carregar() {
  vi.resetModules();
  return import("@/ui/som");
}

function visibilidade(v: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
}

describe("som.ts", () => {
  beforeEach(() => {
    ContextoFalso.criados = [];
    localStorage.clear();
    visibilidade("visible");
    vi.stubGlobal("AudioContext", ContextoFalso);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    visibilidade("visible");
  });

  it("padrão ligado com volume 0,6", async () => {
    const som = await carregar();
    expect(som.SOM_PADRAO).toEqual({ ligado: true, volume: 0.6 });
    expect(som.preferenciaSom()).toEqual({ ligado: true, volume: 0.6 });
  });

  it("cada TipoSom programa ao menos um oscilador e termina em ≤ 400 ms (fase e grande ≤ 1,2 s)", async () => {
    for (const tipo of TIPOS) {
      const som = await carregar();
      ContextoFalso.criados = [];
      som.tocarSom(tipo);
      const ctx = ContextoFalso.criados[0];
      expect(ctx, tipo).toBeDefined();
      expect(ctx.osciladores.length, tipo).toBeGreaterThan(0);
      const limite = tipo === "fase" || tipo === "grande" ? 1.2 : 0.4;
      for (const o of ctx.osciladores) {
        expect(o.inicio, tipo).toBeGreaterThanOrEqual(ctx.currentTime);
        expect(o.fim - ctx.currentTime, tipo).toBeLessThanOrEqual(limite + 1e-9);
        expect(["sine", "triangle"], tipo).toContain(o.type);
      }
    }
  });

  it("um AudioContext só para vários sons", async () => {
    const som = await carregar();
    som.tocarSom("check");
    som.tocarSom("periodo");
    expect(ContextoFalso.criados).toHaveLength(1);
  });

  it("retoma o AudioContext suspenso", async () => {
    const som = await carregar();
    som.tocarSom("check");
    const ctx = ContextoFalso.criados[0];
    ctx.state = "suspended";
    som.tocarSom("check");
    expect(ctx.resume).toHaveBeenCalled();
  });

  it("desligado não cria AudioContext; volume 0 também não", async () => {
    const som = await carregar();
    som.definirPreferenciaSom({ ligado: false, volume: 0.6 });
    som.tocarSom("check");
    expect(ContextoFalso.criados).toHaveLength(0);
    som.definirPreferenciaSom({ ligado: true, volume: 0 });
    som.tocarSom("check");
    expect(ContextoFalso.criados).toHaveLength(0);
  });

  it("sem AudioContext (happy-dom puro) tocarSom não lança", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const som = await carregar();
    expect(() => som.tocarSom("grande")).not.toThrow();
  });

  it("AudioContext que lança não derruba tocarSom", async () => {
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          throw new Error("bloqueado");
        }
      },
    );
    const som = await carregar();
    expect(() => som.tocarSom("check")).not.toThrow();
  });

  it("com o documento em segundo plano não toca", async () => {
    const som = await carregar();
    visibilidade("hidden");
    som.tocarSom("check");
    expect(ContextoFalso.criados).toHaveLength(0);
  });

  it("o ganho máximo é proporcional ao volume e nunca passa de 0,25", async () => {
    for (const volume of [0.6, 1, 0.2, 7]) {
      const som = await carregar();
      ContextoFalso.criados = [];
      som.definirPreferenciaSom({ ligado: true, volume });
      for (const tipo of TIPOS) som.tocarSom(tipo);
      const ctx = ContextoFalso.criados[0];
      const barramentos = ctx.ganhos.filter((g) => g.saidas.includes(ctx.destination));
      expect(barramentos.length).toBe(TIPOS.length);
      const esperado = 0.25 * Math.min(1, volume);
      for (const b of barramentos) {
        expect(Math.max(...b.gain.valores)).toBeCloseTo(esperado, 6);
      }
      const notas = ctx.ganhos.filter((g) => !barramentos.includes(g));
      for (const n of notas) {
        expect(Math.max(...n.gain.valores)).toBeLessThanOrEqual(1);
        expect(Math.max(...n.gain.valores) * esperado).toBeLessThanOrEqual(0.25);
      }
    }
  });

  it("um som novo corta o anterior com fade", async () => {
    const som = await carregar();
    som.tocarSom("check");
    som.tocarSom("periodo");
    const ctx = ContextoFalso.criados[0];
    const [primeiro] = ctx.ganhos.filter((g) => g.saidas.includes(ctx.destination));
    expect(primeiro.gain.valores.at(-1)).toBeLessThan(0.001);
  });

  it("com prefers-reduced-motion o som toca igual (som não é movimento)", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })),
    );
    const som = await carregar();
    som.tocarSom("check");
    expect(ContextoFalso.criados[0].osciladores.length).toBeGreaterThan(0);
  });

  it("definirPreferenciaSom grava em 'trein-novo:som' e um módulo recarregado lê de volta", async () => {
    const som = await carregar();
    som.definirPreferenciaSom({ ligado: false, volume: 0.3 });
    expect(JSON.parse(localStorage.getItem("trein-novo:som")!)).toEqual({ ligado: false, volume: 0.3 });
    expect(som.preferenciaSom()).toEqual({ ligado: false, volume: 0.3 });
    const recarregado = await carregar();
    expect(recarregado.preferenciaSom()).toEqual({ ligado: false, volume: 0.3 });
  });

  it("registro estragado no localStorage cai no padrão", async () => {
    localStorage.setItem("trein-novo:som", "{nada");
    const som = await carregar();
    expect(som.preferenciaSom()).toEqual({ ligado: true, volume: 0.6 });
  });

  it("usarArmazenamentoSom troca onde grava: a próxima definirPreferenciaSom chama o armazenamento novo", async () => {
    const som = await carregar();
    const novo = { ler: vi.fn(() => null), gravar: vi.fn() };
    som.usarArmazenamentoSom(novo);
    som.definirPreferenciaSom({ ligado: true, volume: 0.9 });
    expect(novo.gravar).toHaveBeenCalledWith({ ligado: true, volume: 0.9 });
    expect(localStorage.getItem("trein-novo:som")).toBeNull();
    expect(som.preferenciaSom()).toEqual({ ligado: true, volume: 0.9 });
  });
});
