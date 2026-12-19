import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { classificarTom, detectPitchHz, mediaTomHz } from "@/voz/pitch";

// Portado de tests/lib/pitch.test.ts do app antigo. A faixa é a do perfil de exemplo, nunca um número dela.
const FAIXA = PERFIL.metas.vozHz!;
const [GRAVE, AGUDO] = FAIXA;

function seno(freq: number, taxa: number, tamanho: number, amp = 0.8): Float32Array {
  const b = new Float32Array(tamanho);
  for (let i = 0; i < tamanho; i++) b[i] = amp * Math.sin((2 * Math.PI * freq * i) / taxa);
  return b;
}

describe("detectPitchHz", () => {
  it("detecta 200 Hz numa onda senoidal", () => {
    const hz = detectPitchHz(seno(200, 44100, 2048), 44100);
    expect(hz).not.toBeNull();
    expect(Math.abs((hz as number) - 200)).toBeLessThan(5);
  });

  it("detecta 150 Hz", () => {
    const hz = detectPitchHz(seno(150, 44100, 2048), 44100);
    expect(hz).not.toBeNull();
    expect(Math.abs((hz as number) - 150)).toBeLessThan(5);
  });

  it("detecta com a taxa de 48 kHz do celular", () => {
    const hz = detectPitchHz(seno(180, 48000, 2048), 48000);
    expect(Math.abs((hz as number) - 180)).toBeLessThan(5);
  });

  it("devolve null em silêncio", () => {
    expect(detectPitchHz(new Float32Array(2048), 44100)).toBeNull();
  });

  it("devolve null com ruído baixo demais (abaixo do limiar de volume)", () => {
    expect(detectPitchHz(seno(200, 44100, 2048, 0.005), 44100)).toBeNull();
  });
});

describe("classificarTom", () => {
  it("o exemplo tem faixa própria, com o limite de baixo menor que o de cima", () => {
    expect(GRAVE).toBeLessThan(AGUDO);
  });

  it("abaixo da faixa é 'grave', acima é 'agudo'", () => {
    expect(classificarTom(GRAVE - 1, FAIXA)).toBe("grave");
    expect(classificarTom(AGUDO + 1, FAIXA)).toBe("agudo");
  });

  it("os dois limites e o meio da faixa são 'alvo'", () => {
    expect(classificarTom(GRAVE, FAIXA)).toBe("alvo");
    expect(classificarTom((GRAVE + AGUDO) / 2, FAIXA)).toBe("alvo");
    expect(classificarTom(AGUDO, FAIXA)).toBe("alvo");
  });
});

describe("mediaTomHz", () => {
  it("ignora null e arredonda", () => {
    expect(mediaTomHz([180, null, 200, null, 190])).toBe(190);
    expect(mediaTomHz([180, 181])).toBe(181);
  });

  it("null quando não há leitura válida", () => {
    expect(mediaTomHz([null, null])).toBeNull();
    expect(mediaTomHz([])).toBeNull();
  });
});
