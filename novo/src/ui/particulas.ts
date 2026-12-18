// Confete e ondas em <canvas>, sem dependência. Só a parte decorativa da comemoração de fase
// e da grande passa de 300 ms (exceção registrada no contrato). Quem chama não liga isto com
// movimento reduzido: aí entra o confete parado.
import { PERFIL } from "@perfil";

/** As cores da festa vêm da marca do perfil. */
export const CORES_FESTA: readonly string[] = PERFIL.marca.festa.cores;
// Rosa nunca: cor translúcida sobre o creme pode virar rosa. A cor da onda (sempre translúcida) é
// da marca, e as peças não ficam transparentes ao sumir: encolhem.
const COR_ONDA = PERFIL.marca.festa.onda;

export interface OpcoesParticulas {
  /** "rajada": um estouro curto do centro (fase). "continuo": confete caindo sem parar (grande). */
  modo: "rajada" | "continuo";
  /** Ondas concêntricas saindo do centro. */
  ondas?: boolean;
  cores?: readonly string[];
}

interface Peca {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  cor: string;
  nasceu: number;
  vida: number; // ms; Infinity no contínuo
  balanco: number;
}

const RAJADA_MS = 1200;
const ONDA_MS = 1400;
const ONDA_INTERVALO_MS = 1800;

function sorteio(semente: number) {
  let s = semente >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function contexto2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext("2d");
  } catch {
    return null; // happy-dom e aparelhos sem canvas: segue sem desenhar
  }
}

/**
 * Anima no canvas até a função devolvida ser chamada (desmontar). O requestAnimationFrame é
 * agendado e cancelado mesmo sem contexto 2D, pra o ciclo de vida ser o mesmo em todo lugar.
 */
export function animarParticulas(canvas: HTMLCanvasElement, opcoes: OpcoesParticulas): () => void {
  const ctx = contexto2d(canvas);
  const cores = opcoes.cores ?? CORES_FESTA;
  const rnd = sorteio(7);
  const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
  let largura = 0;
  let altura = 0;

  const medir = () => {
    largura = canvas.clientWidth || canvas.width || 0;
    altura = canvas.clientHeight || canvas.height || 0;
    if (ctx) {
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };
  medir();
  // Girou a tela (ou o teclado mudou a altura): remede, senão o confete fica esticado ou cortado.
  const aoRedimensionar = () => medir();
  if (typeof window !== "undefined") window.addEventListener("resize", aoRedimensionar);

  const pecas: Peca[] = [];
  const nova = (t: number, deCima: boolean): Peca => {
    const cor = cores[Math.floor(rnd() * cores.length)] ?? cores[0];
    if (deCima) {
      return {
        x: rnd() * largura, y: -20 - rnd() * altura * 0.3,
        vx: (rnd() - 0.5) * 0.04, vy: 0.08 + rnd() * 0.1,
        rot: rnd() * Math.PI, vrot: (rnd() - 0.5) * 0.012,
        w: 6 + rnd() * 6, h: 3 + rnd() * 4, cor, nasceu: t, vida: Infinity, balanco: rnd() * Math.PI * 2,
      };
    }
    const ang = rnd() * Math.PI * 2;
    const vel = 0.25 + rnd() * 0.45;
    return {
      x: largura / 2, y: altura / 2,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 0.25,
      rot: rnd() * Math.PI, vrot: (rnd() - 0.5) * 0.02,
      w: 5 + rnd() * 5, h: 3 + rnd() * 3, cor, nasceu: t, vida: RAJADA_MS * (0.7 + rnd() * 0.3), balanco: 0,
    };
  };

  let inicio: number | null = null;
  let anterior = 0;
  let id = 0;
  let parado = false;

  const quadro = (t: number) => {
    if (parado) return;
    if (inicio === null) {
      inicio = t;
      anterior = t;
      medir();
      const n = opcoes.modo === "rajada" ? 70 : 90;
      for (let i = 0; i < n; i++) pecas.push(nova(t, opcoes.modo === "continuo"));
    }
    const dt = Math.min(48, t - anterior);
    anterior = t;
    const decorrido = t - inicio;

    if (ctx) {
      ctx.clearRect(0, 0, largura, altura);
      // ondas atrás do confete
      if (opcoes.ondas) {
        const raioMax = Math.hypot(largura, altura) / 2;
        const ondas = opcoes.modo === "rajada" ? [0] : Array.from({ length: Math.ceil(decorrido / ONDA_INTERVALO_MS) }, (_, i) => i * ONDA_INTERVALO_MS);
        for (const nasce of ondas) {
          const p = (decorrido - nasce) / ONDA_MS;
          if (p < 0 || p > 1) continue;
          ctx.globalAlpha = 0.35 * (1 - p);
          ctx.strokeStyle = COR_ONDA;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(largura / 2, altura / 2, 40 + p * raioMax, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const p of pecas) {
        const idade = t - p.nasceu;
        const resta = Number.isFinite(p.vida) ? Math.max(0, 1 - idade / p.vida) : 1;
        if (resta <= 0) continue;
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.cor;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        // "vira" no ar: a largura oscila como papel girando
        const w = p.w * resta;
        const h = p.h * resta;
        ctx.fillRect(-w / 2, -h / 2, w * Math.abs(Math.cos(p.rot * 2)), h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    for (const p of pecas) {
      if (opcoes.modo === "continuo") {
        p.balanco += dt * 0.003;
        p.x += (p.vx + Math.sin(p.balanco) * 0.03) * dt;
        p.y += p.vy * dt;
        if (p.y > altura + 20) {
          p.y = -20;
          p.x = rnd() * largura;
        }
      } else {
        p.vy += 0.0012 * dt; // gravidade
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      p.rot += p.vrot * dt;
    }

    const acabou = opcoes.modo === "rajada" && decorrido > Math.max(RAJADA_MS, opcoes.ondas ? ONDA_MS : 0);
    if (acabou) {
      if (ctx) ctx.clearRect(0, 0, largura, altura);
      return;
    }
    id = requestAnimationFrame(quadro);
  };

  id = requestAnimationFrame(quadro);

  return () => {
    parado = true;
    if (typeof window !== "undefined") window.removeEventListener("resize", aoRedimensionar);
    cancelAnimationFrame(id);
    if (ctx) ctx.clearRect(0, 0, largura, altura);
  };
}

export interface PecaParada {
  x: number; // % da largura
  y: number; // % da altura
  rot: number; // graus
  w: number;
  h: number;
  cor: string;
}

/**
 * Confete parado pro movimento reduzido: pedaços espalhados em volta do centro (onde fica o
 * título), sempre no mesmo lugar.
 */
export function confeteParado(n = 28, cores: readonly string[] = CORES_FESTA): PecaParada[] {
  const rnd = sorteio(11);
  const pecas: PecaParada[] = [];
  for (let i = 0; i < n; i++) {
    const ang = i * 2.39996 + rnd() * 0.4; // ângulo áureo: espalha sem amontoar
    const raio = 30 + rnd() * 18; // anel em volta do título, fora do miolo
    pecas.push({
      x: 50 + Math.cos(ang) * raio,
      y: 50 + Math.sin(ang) * raio * 0.9,
      rot: Math.round(rnd() * 180),
      w: 1.4 + rnd() * 1.2,
      h: 0.7 + rnd() * 0.6,
      cor: cores[i % cores.length],
    });
  }
  return pecas;
}
