import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, vi } from "vitest";

/** Liga/desliga o prefers-reduced-motion pro teste (restaure com vi.restoreAllMocks). */
export function movimentoReduzido(ligado: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (q: string) =>
      ({
        matches: ligado && q.includes("prefers-reduced-motion: reduce"),
        media: q,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

/** Troca o navigator.vibrate por um espião; devolve o espião. */
export function espiarVibracao() {
  const vibrar = vi.fn(() => true);
  Object.defineProperty(navigator, "vibrate", { value: vibrar, configurable: true, writable: true });
  return vibrar;
}

/** Confere a forma de um ícone: 24×24, traço 2 redondo, `currentColor`, sem cor fixa nem traço próprio nos filhos. */
export function conferirDesenhoIcone(id: string, svg: string): void {
  const raiz = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  expect(raiz.tagName.toLowerCase(), id).toBe("svg");
  expect(raiz.getAttribute("viewBox"), id).toBe("0 0 24 24");
  expect(raiz.getAttribute("stroke-width"), id).toBe("2");
  expect(raiz.getAttribute("stroke"), id).toBe("currentColor");
  expect(raiz.getAttribute("stroke-linecap"), id).toBe("round");
  expect(raiz.getAttribute("stroke-linejoin"), id).toBe("round");
  expect(raiz.getAttribute("fill"), id).toBe("none");
  expect(raiz.querySelectorAll("*").length, id).toBeGreaterThan(0);
  for (const el of Array.from(raiz.querySelectorAll("*"))) {
    const fill = el.getAttribute("fill");
    if (fill !== null) expect(["none", "currentColor"], id).toContain(fill);
    const stroke = el.getAttribute("stroke");
    if (stroke !== null) expect(["none", "currentColor"], id).toContain(stroke);
    expect(el.getAttribute("stroke-width"), id).toBeNull();
  }
}

/** A escada de camadas do contrato (barra 40 · descanso e rodapé da Compras 45 · curta 55 · folha 60 · toast 65 · grande 70). */
export const ESCADA = new Set([40, 45, 55, 60, 65, 70]);
const SRC = path.resolve(__dirname, "../../src");

/** Os arquivos (relativos a `novo/src`) de cada caminho: arquivo vai como está, pasta vira o que tem dentro. */
export function arquivosDe(caminhos: string[]): string[] {
  return caminhos.flatMap((c) =>
    statSync(path.join(SRC, c)).isDirectory() ? readdirSync(path.join(SRC, c)).map((f) => `${c}/${f}`) : [c],
  );
}

/**
 * Todo `z-` dos arquivos está na escada e nenhum usa `:has`. Devolve quantos `z-` viu, pra quem chama afirmar
 * que a varredura achou alguma coisa (nunca um teste que passa por não olhar nada).
 */
export function conferirEscadaESemHas(arquivos: string[]): number {
  expect(arquivos.length).toBeGreaterThan(0);
  let vistos = 0;
  for (const arq of arquivos) {
    const texto = readFileSync(path.join(SRC, arq), "utf-8");
    for (const m of texto.matchAll(/\bz-\[?(\d+)/g)) {
      vistos += 1;
      expect(ESCADA.has(Number(m[1])), `${arq}: ${m[0]}`).toBe(true);
    }
    expect(texto, arq).not.toMatch(/:has\(|\[&:has/);
  }
  return vistos;
}

/**
 * O que as varreduras de discrição leem: o texto visível e os `aria-label` da página, sem o texto das instruções
 * (`[data-texto-instrucao]`), que só aparece com a tela aberta e não passa pelo `expoe` (contrato da E6).
 */
export function textosParaDiscricao(): string[] {
  const corpo = document.body.cloneNode(true) as HTMLElement;
  for (const n of Array.from(corpo.querySelectorAll("[data-texto-instrucao]"))) n.remove();
  return [corpo.textContent ?? "", ...Array.from(corpo.querySelectorAll("[aria-label]")).map((e) => e.getAttribute("aria-label") ?? "")];
}
