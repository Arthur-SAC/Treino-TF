// Dono único do áudio de interface. Tudo sintetizado no Web Audio (sem arquivo, sem terceiros),
// pelo áudio de mídia. Som não olha o movimento reduzido. Nada aqui lança.

export type TipoSom = "check" | "serie" | "descanso-fim" | "periodo" | "nivel" | "fase" | "grande";
export interface PreferenciaSom {
  ligado: boolean;
  volume: number; // 0..1
}
export interface ArmazenamentoSom {
  ler(): PreferenciaSom | null;
  gravar(p: PreferenciaSom): void;
}

export const SOM_PADRAO: PreferenciaSom = { ligado: true, volume: 0.6 };

const CHAVE = "trein-novo:som";
const GANHO_MAX = 0.25;
const CORTE_S = 0.03; // fade do som anterior quando um novo começa
const ATAQUE_S = 0.005;
const PISO = 0.0001; // exponencial não chega a zero

function normalizar(p: unknown): PreferenciaSom | null {
  if (!p || typeof p !== "object") return null;
  const { ligado, volume } = p as Record<string, unknown>;
  if (typeof ligado !== "boolean" || typeof volume !== "number" || !Number.isFinite(volume)) return null;
  return { ligado, volume: Math.min(1, Math.max(0, volume)) };
}

const armazenamentoLocal: ArmazenamentoSom = {
  ler() {
    try {
      const t = localStorage.getItem(CHAVE);
      return t === null ? null : normalizar(JSON.parse(t));
    } catch {
      return null;
    }
  },
  gravar(p) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(p));
    } catch {
      // sem armazenamento, fica só na memória
    }
  },
};

let armazenamento: ArmazenamentoSom = armazenamentoLocal;
let preferencia: PreferenciaSom = armazenamento.ler() ?? { ...SOM_PADRAO };

export function preferenciaSom(): PreferenciaSom {
  return { ...preferencia };
}

export function definirPreferenciaSom(p: PreferenciaSom): void {
  const n = normalizar(p);
  if (!n) return;
  preferencia = n;
  try {
    armazenamento.gravar({ ...n });
  } catch {
    // armazenamento externo falhou; a memória vale
  }
}

export function usarArmazenamentoSom(a: ArmazenamentoSom): void {
  armazenamento = a;
}

// ---- receitas -------------------------------------------------------------

interface Nota {
  f: number; // Hz
  t: number; // início, s
  d: number; // duração até o silêncio, s
  onda: "sine" | "triangle";
  g: number; // pico relativo (0..1); soma das notas que se sobrepõem fica ≤ 1
}

const DO4 = 261.63, MI4 = 329.63, SOL4 = 392, DO5 = 523.25, MI5 = 659.25, SOL5 = 783.99, DO6 = 1046.5;

const RECEITAS: Record<TipoSom, Nota[]> = {
  // duas notas curtas subindo
  check: [
    { f: SOL5, t: 0, d: 0.1, onda: "sine", g: 0.7 },
    { f: DO6, t: 0.065, d: 0.16, onda: "sine", g: 0.6 },
  ],
  // "toc" mais grave
  serie: [
    { f: 220, t: 0, d: 0.14, onda: "triangle", g: 0.8 },
    { f: 440, t: 0, d: 0.05, onda: "sine", g: 0.2 },
  ],
  // três notas suaves
  "descanso-fim": [
    { f: MI5, t: 0, d: 0.15, onda: "sine", g: 0.6 },
    { f: SOL5, t: 0.11, d: 0.15, onda: "sine", g: 0.6 },
    { f: DO6, t: 0.22, d: 0.16, onda: "sine", g: 0.6 },
  ],
  // arpejo curto
  periodo: [
    { f: DO5, t: 0, d: 0.2, onda: "sine", g: 0.45 },
    { f: MI5, t: 0.06, d: 0.2, onda: "sine", g: 0.45 },
    { f: SOL5, t: 0.12, d: 0.2, onda: "sine", g: 0.45 },
    { f: DO6, t: 0.18, d: 0.2, onda: "sine", g: 0.45 },
  ],
  // quatro notas subindo
  nivel: [
    { f: SOL4, t: 0, d: 0.16, onda: "triangle", g: 0.5 },
    { f: DO5, t: 0.07, d: 0.16, onda: "triangle", g: 0.5 },
    { f: MI5, t: 0.14, d: 0.16, onda: "triangle", g: 0.5 },
    { f: SOL5, t: 0.21, d: 0.17, onda: "triangle", g: 0.5 },
  ],
  // acorde que abre
  fase: [
    { f: DO4, t: 0, d: 1.0, onda: "sine", g: 0.25 },
    { f: MI4, t: 0.05, d: 1.0, onda: "sine", g: 0.25 },
    { f: SOL4, t: 0.1, d: 1.0, onda: "sine", g: 0.25 },
    { f: DO5, t: 0.15, d: 1.0, onda: "sine", g: 0.25 },
  ],
  grande: [
    { f: DO4, t: 0, d: 0.95, onda: "triangle", g: 0.2 },
    { f: SOL4, t: 0.05, d: 0.95, onda: "sine", g: 0.2 },
    { f: DO5, t: 0.1, d: 0.95, onda: "sine", g: 0.2 },
    { f: MI5, t: 0.15, d: 0.95, onda: "sine", g: 0.2 },
    { f: SOL5, t: 0.2, d: 0.95, onda: "sine", g: 0.2 },
  ],
};

// ---- motor ----------------------------------------------------------------

type CtorAudio = new () => AudioContext;
let ctx: AudioContext | null = null;
let anterior: GainNode | null = null;

function contexto(): AudioContext | null {
  if (ctx) return ctx;
  const g = globalThis as unknown as { AudioContext?: CtorAudio; webkitAudioContext?: CtorAudio };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (typeof Ctor !== "function") return null;
  ctx = new Ctor();
  return ctx;
}

export function tocarSom(tipo: TipoSom): void {
  try {
    if (!preferencia.ligado || preferencia.volume <= 0) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    const c = contexto();
    if (!c) return;
    if (c.state === "suspended") {
      const r = c.resume() as Promise<void> | undefined;
      r?.catch?.(() => {});
    }
    const receita = RECEITAS[tipo];
    if (!receita) return;
    const agora = c.currentTime;

    if (anterior) {
      try {
        const g = anterior.gain;
        g.cancelScheduledValues(agora);
        g.setValueAtTime(g.value, agora);
        g.linearRampToValueAtTime(PISO, agora + CORTE_S);
      } catch {
        // segue com o som novo
      }
    }

    const barramento = c.createGain();
    barramento.gain.setValueAtTime(GANHO_MAX * preferencia.volume, agora);
    barramento.connect(c.destination);
    anterior = barramento;

    const t0 = agora + 0.01;
    for (const n of receita) {
      const inicio = t0 + n.t;
      const fim = inicio + n.d;
      const osc = c.createOscillator();
      osc.type = n.onda;
      osc.frequency.setValueAtTime(n.f, inicio);
      const env = c.createGain();
      env.gain.setValueAtTime(PISO, inicio);
      env.gain.linearRampToValueAtTime(n.g, inicio + ATAQUE_S);
      env.gain.exponentialRampToValueAtTime(PISO, fim);
      osc.connect(env);
      env.connect(barramento);
      osc.start(inicio);
      osc.stop(fim);
    }
  } catch {
    // som é enfeite: nunca derruba a tela
  }
}
