import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Bundle × precache do service worker (pre-flight G44, Task 26). Confere o build que estiver em dist/novo (o
// `npm run build:novo` antes da suíte): cada .js e .css do app está no manifesto de precache do sw.js, nenhum passa
// do limite de trabalho (acima de 2 MiB o workbox não precacheia e o app quebra offline), as bibliotecas da abertura
// estão no pedaço próprio e a revisão em markdown (só dos testes) não entrou. Sem build, não há o que conferir — a não
// ser com EXIGIR_BUILD=1 (o passo do CI depois do `build:novo`): aí a falta do sw.js é falha, não pulo.

const DIST = path.resolve(__dirname, "../../dist/novo");
const SW = path.join(DIST, "sw.js");
const LIMITE = 1.8 * 1024 * 1024; // limite de trabalho do plano: folga abaixo dos 2 MiB do workbox
const LIMITE_TOTAL = 2 * 1024 * 1024; // o precache inteiro: é o que o celular baixa pra abrir sem rede
const EXIGIR = process.env.EXIGIR_BUILD === "1";

describe.runIf(existsSync(SW) || EXIGIR)("build do app novo", () => {
  const temBuild = existsSync(SW);
  const assets = temBuild ? readdirSync(path.join(DIST, "assets")) : [];
  const sw = temBuild ? readFileSync(SW, "utf-8") : "";

  it("o build existe (dist/novo/sw.js)", () => {
    expect(temBuild, "rode `npm run build:novo` antes").toBe(true);
  });

  it("o precache inteiro, somado a partir do manifesto do sw.js, fica abaixo de 2 MiB", () => {
    const urls = [...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(5);
    const total = urls.reduce((soma, u) => soma + statSync(path.join(DIST, u)).size, 0);
    expect(total).toBeLessThan(LIMITE_TOTAL);
  });

  it("todo .js e .css do app está no precache do service worker (o offline não quebra)", () => {
    const doApp = assets.filter((a) => /\.(js|css)$/.test(a));
    expect(doApp.length).toBeGreaterThan(1);
    for (const a of doApp) expect(sw, a).toContain(`"assets/${a}"`);
  });

  it("nenhum pedaço passa do limite de trabalho de 1,8 MiB", () => {
    for (const a of assets) expect(statSync(path.join(DIST, "assets", a)).size, a).toBeLessThan(LIMITE);
  });

  it("as bibliotecas da abertura vêm num pedaço próprio, pré-carregado pelo index.html", () => {
    const bibliotecas = assets.find((a) => /^bibliotecas-.*\.js$/.test(a));
    expect(bibliotecas).toBeDefined();
    expect(readFileSync(path.join(DIST, "index.html"), "utf-8")).toContain(`assets/${bibliotecas}`);
  });

  it("a revisão em markdown (catalogo/revisao.ts, só dos testes) não entrou no bundle", () => {
    for (const a of assets.filter((x) => x.endsWith(".js"))) expect(readFileSync(path.join(DIST, "assets", a), "utf-8"), a).not.toContain("# Revisão: ");
  });
});
